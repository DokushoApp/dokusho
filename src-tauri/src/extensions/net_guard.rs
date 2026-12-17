// src-tauri/src/extensions/net_guard.rs
// Sources are third-party code. Their HTTP clients may reach the internet but never this computer or the
// local network: names that resolve to private addresses are dropped at DNS time, and IP-literal URLs
// (which skip DNS) are refused before the request and on every redirect.
use std::net::{IpAddr, SocketAddr, ToSocketAddrs};

use reqwest::dns::{Addrs, Name, Resolve, Resolving};
use reqwest::{redirect, Url};

/// False for loopback, private, link-local, CGNAT, unspecified, broadcast, multicast and IPv6 local ranges.
pub fn public_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => {
            let [a, b, ..] = v4.octets();
            !(v4.is_loopback() || v4.is_private() || v4.is_link_local() || v4.is_unspecified()
                || v4.is_broadcast() || v4.is_multicast() || a == 0 || (a == 100 && (64..128).contains(&b)))
        }
        IpAddr::V6(v6) => match v6.to_ipv4_mapped() {
            Some(v4) => public_ip(IpAddr::V4(v4)),
            None => {
                let first = v6.segments()[0];
                !(v6.is_loopback() || v6.is_unspecified() || v6.is_multicast()
                    || (first & 0xfe00) == 0xfc00 // unique local fc00::/7
                    || (first & 0xffc0) == 0xfe80) // link-local fe80::/10
            }
        },
    }
}

/// http(s), and not an IP literal or name for this computer or the local network.
pub fn public_url(url: &Url) -> bool {
    if !matches!(url.scheme(), "http" | "https") {
        return false;
    }
    match url.host() {
        Some(url::Host::Ipv4(ip)) => public_ip(ip.into()),
        Some(url::Host::Ipv6(ip)) => public_ip(ip.into()),
        Some(url::Host::Domain(d)) => {
            let d = d.trim_end_matches('.').to_ascii_lowercase();
            d != "localhost" && !d.ends_with(".localhost")
        }
        None => false,
    }
}

/// System DNS, minus private addresses.
pub struct PublicDns;

impl Resolve for PublicDns {
    fn resolve(&self, name: Name) -> Resolving {
        let host = name.as_str().to_string();
        Box::pin(async move {
            let addrs: Vec<SocketAddr> = tauri::async_runtime::spawn_blocking(move || (host.as_str(), 0).to_socket_addrs().map(Iterator::collect))
                .await
                .map_err(|e| e.to_string())??;
            let public: Vec<SocketAddr> = addrs.into_iter().filter(|a| public_ip(a.ip())).collect();
            if public.is_empty() {
                return Err("refused: the name points to this computer or the local network".into());
            }
            Ok(Box::new(public.into_iter()) as Addrs)
        })
    }
}

/// Follow up to 10 redirects, never to a non-public URL.
pub fn redirects() -> redirect::Policy {
    redirect::Policy::custom(|attempt| {
        if !public_url(attempt.url()) {
            attempt.error("refused: redirect to this computer or the local network")
        } else if attempt.previous().len() >= 10 {
            attempt.error("too many redirects")
        } else {
            attempt.follow()
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn private_targets_are_refused() {
        for bad in ["http://127.0.0.1/", "http://localhost:8080/", "http://192.168.1.1/admin", "http://10.0.0.5/", "http://169.254.169.254/",
                    "http://100.64.0.1/", "http://[::1]/", "http://[fd00::1]/", "http://[::ffff:192.168.0.1]/", "http://0.0.0.0/", "file:///etc/passwd"] {
            assert!(!public_url(&Url::parse(bad).unwrap()), "{bad} should be refused");
        }
        for good in ["https://mangadex.org/", "http://8.8.8.8/", "https://[2606:4700::1111]/"] {
            assert!(public_url(&Url::parse(good).unwrap()), "{good} should pass");
        }
    }

    #[test]
    fn dns_drops_private_answers() {
        let r = tauri::async_runtime::block_on(PublicDns.resolve("localhost".parse().unwrap()));
        assert!(r.is_err());
    }
}
