import {useCallback, useEffect, useMemo, useState} from 'react';
import {atom, useAtom, useAtomValue} from 'jotai';
import {useDebounce} from '@uidotdev/usehooks';
import {invoke} from '@tauri-apps/api/core';
import {extensionsAtom} from '@/store/extensions';
import {historyAtom} from '@/store/history.js';
import {readsAtom, seriesKey} from '@/store/reads.js';
import {mangaListAtom} from '@/store/library.js';
import {exploreAtom} from '@/store/explore.js';
import {showNsfwAtom} from '@/store/settings.js';
import {fetchDetailsLater} from '@/lib/sources';
import {useSeriesCache, wantDetails} from '@/lib/seriesCache.js';
import {DATABASES} from '@/lib/opendata/index.js';
import {cachedDb} from '@/lib/queryClient.js';
import {mergeSeries} from '@/lib/opendata/merge.js';
import {matches, parseQuery, sourcesOf} from '@/lib/query.js';
import {buildTaste, likeTaste, mixSources, roundRobin, score} from '@/lib/taste.js';

// What each sort asks every database for. "match" scores both lists (and the cache) against your taste.
const METHODS = {popular: ['getPopular'], latest: ['getLatest'], match: ['getPopular', 'getLatest'], year: ['getPopular'], title: ['getPopular']};
// Filters on facts only series pages carry: they also search the cache and fetch missing pages in the background.
const FACTS = new Set(['tag', 'status', 'year', 'chapters', 'author', 'like']);
const DETAILS_AHEAD = 48;

// Fetched pages, per "database|method", so Back shows the same list at once (each page is also in the answer
// cache, lib/queryClient.js, so a lens switched back to or a relaunch shows its first page at once): {key, lists: {id: {items, page, hasNext, loading, error}}}.
const pagesAtom = atom({key: '', lists: {}});

/**
 * Explore's results for a query (lib/query.js), from the open manga databases (lib/opendata), never the installed
 * sources. Every database in scope (`in:`, else the Explore setting: one or all) is asked; with several, their lists
 * merge into one (same series = one card, `dbs` says which databases have it). Answers are filtered here, then
 * ordered by the sort; sort:match scores by taste and gives each card a % and a reason.
 */
export default function useExplore(query) {
  const extensions = useAtomValue(extensionsAtom);
  // Settle typing first: a half-typed in: or search would otherwise ask the sources on every key.
  const settled = useDebounce(query, 350);
  const parsed = useMemo(() => parseQuery(settled), [settled]);
  const words = parsed.words.trim();
  const sort = parsed.sort ?? (parsed.like ? 'match' : words ? null : 'popular');
  const edits = useAtomValue(exploreAtom);
  const chosen = parsed.filters.some(f => f.key === 'in') ? parsed.filters : [...parsed.filters, {key: 'in', values: [edits.database ?? 'all']}];
  const sources = useMemo(() => sourcesOf(chosen, DATABASES), [parsed.filters, edits.database]);
  const factual = parsed.filters.some(f => FACTS.has(f.key));
  const methods = words ? ['search'] : METHODS[sort];
  const key = [sources.map(e => e.id).join(','), words, methods.join(',')].join('|');

  const [state, setState] = useAtom(pagesAtom);
  const fetchList = useCallback((k, id, page, text) => {
    const [src, method] = id.split('|');
    const put = (change) => setState(s => s.key === k ? {...s, lists: {...s.lists, [id]: change(s.lists[id])}} : s);
    put(l => ({...l, loading: true, error: null}));
    cachedDb(src, method, ...(method === 'search' ? [text, page] : [page]))
      .then(res => {
        const items = res?.manga ?? [];
        put(l => {
          const seen = new Set(l.items.map(m => m.id));
          return {...l, items: [...l.items, ...items.filter(m => !seen.has(m.id))], page, hasNext: Boolean(res?.hasNextPage) && items.length > 0, loading: false};
        });
      })
      .catch(err => put(l => ({...l, loading: false, error: String(err)})));
  }, [setState]);

  useEffect(() => {
    if (!sources.length || state.key === key) return;
    const ids = sources.flatMap(e => methods.map(m => `${e.id}|${m}`));
    setState({key, lists: Object.fromEntries(ids.map(id => [id, {items: [], page: 0, hasNext: true, loading: true}]))});
    ids.forEach(id => fetchList(key, id, 1, words));
  }, [key]);

  const lists = state.key === key ? state.lists : {};
  const entries = Object.entries(lists);
  const loadMore = useCallback(() => entries.forEach(([id, l]) => l.hasNext && !l.loading && !l.error && fetchList(key, id, l.page + 1, words)),
    [entries, key, words]);
  const retry = useCallback(() => entries.forEach(([id, l]) => l.error && fetchList(key, id, l.page + 1, words)), [entries, key, words]);

  // Taste inputs.
  const {cache, version} = useSeriesCache();
  const history = useAtomValue(historyAtom);
  const reads = useAtomValue(readsAtom);
  const library = useAtomValue(mangaListAtom);
  const showNsfw = useAtomValue(showNsfwAtom);
  const [events, setEvents] = useState([]);
  useEffect(() => { invoke('events_by_series').then(setEvents).catch(() => {}); }, []);
  const taste = useMemo(() => buildTaste({series: cache, reads, history, library, events, edits}),
    [version, reads, history, library, events, edits.tags]);

  const result = useMemo(() => {
    const inScope = new Set(sources.map(e => `db:${e.id}`));
    const lang = () => null; // databases have no language: lang: matches nothing here
    const readKeys = new Set([...history.map(e => seriesKey(e.manga)), ...Object.keys(reads).filter(k => reads[k].read?.length)]);
    const libKeys = new Map(library.map(m => [seriesKey(m), m]));
    const hidden = new Set(edits.hidden);
    const ctx = {state: (m) => ({read: readKeys.has(seriesKey(m)), library: libKeys.has(seriesKey(m)), favourite: Boolean(libKeys.get(seriesKey(m))?.favourite)}), lang};
    const keep = (m) => !hidden.has(seriesKey(m)) && (showNsfw || !m.nsfw) && matches(m, parsed.filters, ctx);

    // One list per database (its methods' answers in order), with cached facts and rank (1 = its first);
    // with several databases, one merged list.
    const seen = new Set();
    const lists1 = sources.map(e => {
      const items = methods.flatMap(m => lists[`${e.id}|${m}`]?.items ?? []).filter(m => !seen.has(seriesKey(m)) && seen.add(seriesKey(m)));
      return items.map((m, i) => ({...cache.get(seriesKey(m)), ...m, rank: 1 - i / items.length}));
    });
    const perSource = lists1.length > 1 ? [mergeSeries(lists1)] : lists1;
    const fromCache = !words && (sort === 'match' || sort === 'year' || sort === 'title' || factual)
      ? [...cache.values()].filter(m => inScope.has(m.source_id) && !seen.has(seriesKey(m))).map(m => ({...m, rank: 0}))
      : [];
    const candidates = [...perSource.flat(), ...fromCache];
    const done = (items) => ({items, candidates});

    if (sort === 'match') {
      const liked = parsed.like && [...cache.values(), ...library].find(m => String(m.title ?? '').toLowerCase() === parsed.like)
        || parsed.like && [...cache.values(), ...library].find(m => String(m.title ?? '').toLowerCase().includes(parsed.like));
      const by = parsed.like ? likeTaste(liked ?? {}) : taste;
      const scored = candidates.filter(keep).map(m => ({m, s: score(m, by, m.rank)})).filter(x => x.s);
      scored.sort((a, b) => b.s.value - a.s.value);
      return done(mixSources(scored.map(({m, s}) => ({...m, pct: s.pct, why: s.why || (parsed.like && liked ? `Like ${liked.title}` : null)}))));
    }
    if (sort === 'year') return done(candidates.filter(keep).sort((a, b) => (b.year ?? -1) - (a.year ?? -1)));
    if (sort === 'title') return done(candidates.filter(keep).sort((a, b) => String(a.title).localeCompare(String(b.title))));
    return done([...roundRobin(perSource.map(l => l.filter(keep))), ...fromCache.filter(keep)]);
  }, [lists, version, taste, parsed, sort, words, sources, history, reads, library, edits.hidden, showNsfw]);

  // Candidates' series pages (tags, authors, year) load quietly, a few at a time, when a filter or the score needs them.
  useEffect(() => {
    if (sort === 'match' || factual) wantDetails(result.candidates.slice(0, DETAILS_AHEAD), m => cachedDb(m.source_id, 'getDetails', m.id));
  }, [result.candidates.length, sort, factual]);

  // Series you read whose tags Dokusho hasn't seen yet: fetch their pages so they count.
  useEffect(() => {
    const installed = new Set(extensions.map(e => e.id));
    fetchDetailsLater(taste.sources.filter(s => !s.tags.size).map(s => {
      const [source_id, ...id] = s.key.split(':');
      return {source_id, id: id.join(':')};
    }).filter(m => installed.has(m.source_id)));
  }, [taste.count, extensions]);

  const all = entries.map(([, l]) => l);
  return {
    items: result.items,
    sort, words, sources, taste,
    loading: all.some(l => l.loading) || (sources.length > 0 && state.key !== key),
    error: all.length > 0 && all.every(l => l.error) ? all[0].error : null,
    failed: [...new Set(entries.filter(([, l]) => l.error).map(([id]) => id.split('|')[0]))],
    hasNext: all.some(l => l.hasNext && !l.error),
    loadMore, retry,
  };
}
