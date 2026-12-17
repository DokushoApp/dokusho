import {useCallback, useEffect, useState} from 'react';
import {invoke} from '@tauri-apps/api/core';

// Session caches, so switching between the Sources and Repos tabs doesn't refetch.
let repoCache = {key: null, results: []};
const siteCache = new Map(); // site URL → {ok, status}

/** The page a source's site check fetches: its base URL (WASM sources) or its first domain. */
export const siteOf = (s) => s.referer || (s.domains?.[0] ? `https://${s.domains[0]}/` : null);

/**
 * Sources listed by the user's repos, and whether each source's site answers.
 * results: [{url, name, sources, error}] in repo order; sources carry .repo and .repoName.
 * sites: site URL → {ok, status}; a site not in the map hasn't been checked yet.
 */
export default function useRepoSources(repos) {
  const key = JSON.stringify(repos);
  const [results, setResults] = useState(repoCache.key === key ? repoCache.results : []);
  const [loading, setLoading] = useState(repoCache.key !== key);
  const [sites, setSites] = useState(() => new Map(siteCache));
  const [checking, setChecking] = useState(false);

  const checkSites = useCallback(async (sources) => {
    const urls = [...new Set(sources.map(siteOf).filter(u => u && !siteCache.has(u)))];
    if (!urls.length) return;
    setChecking(true);
    try {
      for (const r of await invoke('check_sites', {urls})) siteCache.set(r.url, {ok: r.ok, status: r.status});
    } catch { /* unchecked sites stay listed */ }
    setSites(new Map(siteCache));
    setChecking(false);
  }, []);

  const refresh = useCallback(async ({recheck = false} = {}) => {
    setLoading(true);
    if (recheck) siteCache.clear();
    const settled = await Promise.allSettled(repos.map(url => invoke('fetch_repo', {url})));
    const next = settled.map((r, i) => r.status === 'fulfilled'
      ? {url: repos[i], name: r.value.name, sources: r.value.sources.map(s => ({...s, repo: repos[i], repoName: r.value.name})), error: null}
      : {url: repos[i], name: null, sources: [], error: String(r.reason)});
    repoCache = {key, results: next};
    setResults(next);
    setLoading(false);
    checkSites(next.flatMap(r => r.sources));
  }, [key, checkSites]);

  useEffect(() => {
    if (repoCache.key !== key) refresh();
    else checkSites(repoCache.results.flatMap(r => r.sources));
  }, [key, refresh, checkSites]);

  return {results, available: results.flatMap(r => r.sources), loading, refresh, sites, checking, checkSites};
}
