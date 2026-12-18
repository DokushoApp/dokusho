// src-tauri/src/open_data.rs
// Explore's only network traffic: the open manga databases (AniList, MangaUpdates, Kitsu, Jikan/MyAnimeList),
// plus the tracker accounts on Kitsu and MangaUpdates. Only these hosts can be reached, each paced to its rate
// limit; no redirects. Tracker tokens live in the system keychain and never reach the webview, JSON, db or logs.
use std::collections::HashMap;
use std::sync::{LazyLock, Mutex};
use std::time::{Duration, Instant};

use reqwest::{Method, Url};
use serde_json::{json, Value};

/// API hosts and the gap between two requests to each (ms): AniList allows 30/min while degraded,
/// Jikan 3/s and 60/min, MangaUpdates and Kitsu publish no limit (kept polite).
const HOSTS: &[(&str, u64)] = &[
    ("graphql.anilist.co", 2100),
    ("api.mangaupdates.com", 500),
    ("kitsu.io", 400),
    ("kitsu.app", 400),
    ("api.jikan.moe", 1100),
];

/// Where the databases keep their cover images (fetched by the image proxy for `db:*` series).
const IMAGE_HOSTS: &[&str] = &["s4.anilist.co", "cdn.mangaupdates.com", "media.kitsu.app", "media.kitsu.io", "cdn.myanimelist.net"];

/// Trackers that can log in now, and the one API host each token may be sent to.
const TRACKERS: &[(&str, &str)] = &[("kitsu", "kitsu.io"), ("mangaupdates", "api.mangaupdates.com")];
const KEYCHAIN_SERVICE: &str = "com.dokusho.app.trackers";

static HTTP: LazyLock<reqwest::Client> = LazyLock::new(|| {
    reqwest::Client::builder()
        .use_rustls_tls()
        .user_agent(concat!("Dokusho/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(20))
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .expect("http client")
});

static NEXT: LazyLock<Mutex<HashMap<&'static str, Instant>>> = LazyLock::new(Default::default);

/// Database answers (not tracker calls) for a while, so Back, lens switches and repeat searches cost no request.
const FRESH: Duration = Duration::from_secs(600);
const KEPT: usize = 300;
static ANSWERS: LazyLock<Mutex<HashMap<String, (Instant, Value)>>> = LazyLock::new(Default::default);

fn remembered(key: &str) -> Option<Value> {
    let answers = ANSWERS.lock().unwrap_or_else(|e| e.into_inner());
    answers.get(key).filter(|(at, _)| at.elapsed() < FRESH).map(|(_, v)| v.clone())
}

fn remember(key: String, value: &Value) {
    let mut answers = ANSWERS.lock().unwrap_or_else(|e| e.into_inner());
    if answers.len() >= KEPT {
        answers.retain(|_, (at, _)| at.elapsed() < FRESH);
        if answers.len() >= KEPT {
            answers.clear();
        }
    }
    answers.insert(key, (Instant::now(), value.clone()));
}

/// The allowlisted host of `url` and its gap, or an error. https only.
fn api_host(url: &Url) -> Result<(&'static str, u64), String> {
    let host = url.host_str().unwrap_or_default();
    HOSTS.iter()
        .find(|(h, _)| *h == host && url.scheme() == "https")
        .copied()
        .ok_or_else(|| format!("{host} is not an open manga database"))
}

/// True for a database cover image URL.
pub fn image_allowed(url: &Url) -> bool {
    url.scheme() == "https" && IMAGE_HOSTS.contains(&url.host_str().unwrap_or_default())
}

/// Wait for this host's next free slot, then take it.
async fn wait_turn(host: &'static str, gap: u64) {
    let wait = {
        let mut next = NEXT.lock().unwrap_or_else(|e| e.into_inner());
        let now = Instant::now();
        let slot = next.get(host).copied().filter(|t| *t > now).unwrap_or(now);
        next.insert(host, slot + Duration::from_millis(gap));
        slot - now
    };
    tokio::time::sleep(wait).await;
}

/// One request; the answer as JSON (empty body = null). HTTP errors come back as "<status> <message>".
async fn send(method: Method, url: Url, body: Option<Value>, form: Option<&[(&str, &str)]>, token: Option<&str>) -> Result<Value, String> {
    let (host, gap) = api_host(&url)?;
    wait_turn(host, gap).await;
    let kitsu = host.starts_with("kitsu.");
    let mut req = HTTP.request(method.clone(), url).header("Accept", if kitsu { "application/vnd.api+json" } else { "application/json" });
    if let Some(token) = token {
        req = req.bearer_auth(token);
    }
    if let Some(form) = form {
        req = req.form(form);
    } else if let Some(body) = body {
        // Kitsu's JSON:API wants its own content type for writes.
        req = req.header("Content-Type", if kitsu { "application/vnd.api+json" } else { "application/json" }).body(body.to_string());
    }
    let res = req.send().await.map_err(|e| format!("{host} didn’t answer ({})", e.without_url()))?;
    let status = res.status();
    let text = res.text().await.map_err(|e| e.without_url().to_string())?;
    let value: Value = if text.trim().is_empty() { Value::Null } else { serde_json::from_str(&text).unwrap_or(Value::String(text)) };
    if !status.is_success() {
        let reason = ["reason", "error_description", "message", "error"].iter()
            .find_map(|k| value.get(k).and_then(Value::as_str))
            .or_else(|| value.pointer("/errors/0/detail").and_then(Value::as_str))
            .or_else(|| value.pointer("/errors/0/message").and_then(Value::as_str))
            .unwrap_or_else(|| status.canonical_reason().unwrap_or(""));
        return Err(format!("{} {}", status.as_u16(), reason.chars().take(200).collect::<String>()));
    }
    Ok(value)
}

fn keychain(tracker: &str) -> Result<keyring::Entry, String> {
    keyring::Entry::new(KEYCHAIN_SERVICE, tracker).map_err(|e| e.to_string())
}

fn tracker_host(tracker: &str) -> Result<&'static str, String> {
    TRACKERS.iter().find(|(t, _)| *t == tracker).map(|(_, h)| *h).ok_or_else(|| format!("{tracker} can’t log in yet"))
}

/// The saved login: Kitsu `{access_token, refresh_token}`, MangaUpdates `{access_token}`.
fn saved(tracker: &str) -> Result<Value, String> {
    let raw = keychain(tracker)?.get_password().map_err(|_| format!("Not logged in to {tracker}"))?;
    serde_json::from_str(&raw).map_err(|_| format!("Not logged in to {tracker}"))
}

fn save(tracker: &str, login: &Value) -> Result<(), String> {
    keychain(tracker)?.set_password(&login.to_string()).map_err(|e| e.to_string())
}

fn kitsu_token(answer: &Value) -> Result<Value, String> {
    let access = answer.get("access_token").and_then(Value::as_str).ok_or("Kitsu sent no token")?;
    Ok(json!({"access_token": access, "refresh_token": answer.get("refresh_token")}))
}

/// GET or send to a database. `tracker`: send with that account's token (only to its own API host);
/// a Kitsu token that expired is refreshed once.
#[tauri::command]
pub async fn open_data(url: String, method: Option<String>, body: Option<Value>, tracker: Option<String>) -> Result<Value, String> {
    let url = Url::parse(&url).map_err(|e| e.to_string())?;
    let method = Method::from_bytes(method.as_deref().unwrap_or("GET").as_bytes()).map_err(|e| e.to_string())?;
    let Some(tracker) = tracker else {
        let key = format!("{method} {url} {}", body.as_ref().map(Value::to_string).unwrap_or_default());
        if let Some(v) = remembered(&key) {
            return Ok(v);
        }
        let v = send(method, url, body, None, None).await?;
        remember(key, &v);
        return Ok(v);
    };
    if url.host_str() != Some(tracker_host(&tracker)?) {
        return Err(format!("{tracker}’s token only goes to {}", tracker_host(&tracker)?));
    }
    let login = saved(&tracker)?;
    let token = login["access_token"].as_str().unwrap_or_default().to_string();
    match send(method.clone(), url.clone(), body.clone(), None, Some(&token)).await {
        Err(e) if e.starts_with("401") && tracker == "kitsu" => {
            let refresh = login["refresh_token"].as_str().ok_or("Kitsu login expired: log in again")?;
            let answer = send(Method::POST, Url::parse("https://kitsu.io/api/oauth/token").unwrap(), None,
                              Some(&[("grant_type", "refresh_token"), ("refresh_token", refresh)]), None).await
                .map_err(|_| "Kitsu login expired: log in again".to_string())?;
            let login = kitsu_token(&answer)?;
            save("kitsu", &login)?;
            send(method, url, body, None, login["access_token"].as_str()).await
        }
        other => other,
    }
}

/// Log in and keep the token in the keychain. Returns `{name, user_id}` (nothing secret).
#[tauri::command]
pub async fn tracker_login(tracker: String, username: String, password: String) -> Result<Value, String> {
    match tracker.as_str() {
        "kitsu" => {
            // kitsu.app's token endpoint sits behind a browser challenge; kitsu.io's answers apps.
            let answer = send(Method::POST, Url::parse("https://kitsu.io/api/oauth/token").unwrap(), None,
                              Some(&[("grant_type", "password"), ("username", &username), ("password", &password)]), None).await
                .map_err(|e| if e.starts_with("400") || e.starts_with("401") { "Wrong email or password".into() } else { e })?;
            let login = kitsu_token(&answer)?;
            let me = send(Method::GET, Url::parse("https://kitsu.io/api/edge/users?filter%5Bself%5D=true").unwrap(), None, None,
                          login["access_token"].as_str()).await?;
            save("kitsu", &login)?;
            Ok(json!({"name": me.pointer("/data/0/attributes/name"), "user_id": me.pointer("/data/0/id")}))
        }
        "mangaupdates" => {
            let answer = send(Method::PUT, Url::parse("https://api.mangaupdates.com/v1/account/login").unwrap(),
                              Some(json!({"username": username, "password": password})), None, None).await
                .map_err(|e| if e.starts_with("401") { "Wrong username or password".into() } else { e })?;
            let token = answer.pointer("/context/session_token").and_then(Value::as_str).ok_or("MangaUpdates sent no token")?;
            save("mangaupdates", &json!({"access_token": token}))?;
            Ok(json!({"name": username, "user_id": answer.pointer("/context/uid")}))
        }
        other => Err(format!("{other} can’t log in yet")),
    }
}

/// Forget the token (MangaUpdates also ends the session on its side, best effort).
#[tauri::command]
pub async fn tracker_logout(tracker: String) -> Result<(), String> {
    tracker_host(&tracker)?;
    if tracker == "mangaupdates" {
        if let Ok(login) = saved(&tracker) {
            let _ = send(Method::DELETE, Url::parse("https://api.mangaupdates.com/v1/account/logout").unwrap(), None, None,
                         login["access_token"].as_str()).await;
        }
    }
    match keychain(&tracker)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

/// A database cover image: (content type, bytes).
pub async fn image(url: Url) -> Result<(String, Vec<u8>), String> {
    if !image_allowed(&url) {
        return Err(format!("{url} is not a database image"));
    }
    let res = HTTP.get(url).send().await.map_err(|e| e.without_url().to_string())?;
    if !res.status().is_success() {
        return Err(format!("HTTP {}", res.status().as_u16()));
    }
    let content_type = res.headers().get("content-type").and_then(|v| v.to_str().ok()).unwrap_or("image/jpeg").to_string();
    Ok((content_type, res.bytes().await.map_err(|e| e.to_string())?.to_vec()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_database_hosts_over_https() {
        let ok = |u: &str| api_host(&Url::parse(u).unwrap()).is_ok();
        assert!(ok("https://graphql.anilist.co"));
        assert!(ok("https://api.jikan.moe/v4/manga?q=x"));
        assert!(ok("https://kitsu.io/api/edge/manga"));
        assert!(!ok("http://graphql.anilist.co"));
        assert!(!ok("https://evil.example/graphql.anilist.co"));
        assert!(!ok("https://graphql.anilist.co.evil.example"));
        assert!(!ok("https://127.0.0.1"));
        assert!(!ok("https://localhost"));
    }

    #[test]
    fn images_only_from_database_cdns() {
        let ok = |u: &str| image_allowed(&Url::parse(u).unwrap());
        assert!(ok("https://s4.anilist.co/file/x.jpg"));
        assert!(ok("https://cdn.myanimelist.net/images/manga/1.jpg"));
        assert!(!ok("http://s4.anilist.co/x.jpg"));
        assert!(!ok("https://example.com/x.jpg"));
    }

    #[test]
    fn tokens_only_for_trackers_that_log_in() {
        assert_eq!(tracker_host("kitsu"), Ok("kitsu.io"));
        assert_eq!(tracker_host("mangaupdates"), Ok("api.mangaupdates.com"));
        assert!(tracker_host("anilist").is_err());
    }

    #[test]
    fn answers_are_remembered() {
        remember("GET https://kitsu.io/x ".into(), &json!({"a": 1}));
        assert_eq!(remembered("GET https://kitsu.io/x "), Some(json!({"a": 1})));
        assert_eq!(remembered("GET https://kitsu.io/y "), None);
    }

    #[test]
    fn requests_to_one_host_are_spaced() {
        let rt = tokio::runtime::Builder::new_current_thread().enable_time().build().unwrap();
        rt.block_on(async {
            let start = Instant::now();
            for _ in 0..3 {
                wait_turn("api.jikan.moe", 50).await;
            }
            assert!(start.elapsed() >= Duration::from_millis(100));
        });
    }
}
