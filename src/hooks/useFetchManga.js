import {useCallback, useEffect, useState} from 'react';
import {atom, useAtom, useAtomValue} from 'jotai';
import {selectedExtensionAtom} from '@/store/extensions';
import {callSource} from '@/lib/sources';

// The last list shown, so coming Back to Browse renders it at once instead of refetching.
const browseCacheAtom = atom({key: '', data: [], page: 0, hasNextPage: false});

/**
 * Browse the selected source: `query` searches, otherwise `mode` is "popular" or "latest".
 * Pages accumulate; call loadMore() for the next one.
 */
const useFetchManga = (query = '', mode = 'popular') => {
  const sourceId = useAtomValue(selectedExtensionAtom);
  const key = [sourceId, query, query ? '' : mode].join('|');
  const [cache, setCache] = useAtom(browseCacheAtom);
  const [request, setRequest] = useState(null); // {key, page} to fetch
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fresh = cache.key === key;

  // New source/query/mode starts over from page 1, unless the cache already holds that list.
  useEffect(() => {
    if (!fresh) setRequest({key, page: 1});
  }, [key]);

  useEffect(() => {
    if (!request || !sourceId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    const {page} = request;
    const call = query
      ? callSource(sourceId, 'search', query, page)
      : callSource(sourceId, mode === 'latest' ? 'getLatest' : 'getPopular', page);
    call
      .then(res => {
        if (cancelled) return;
        const items = (res?.manga || []).map(m => ({...m, source_id: sourceId}));
        setCache(prev => {
          const kept = page === 1 || prev.key !== request.key ? [] : prev.data;
          const seen = new Set(kept.map(m => m.id));
          return {key: request.key, data: [...kept, ...items.filter(m => !seen.has(m.id))], page, hasNextPage: Boolean(res?.hasNextPage)};
        });
      })
      .catch(err => !cancelled && setError(String(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [request]);

  const loadMore = useCallback(() => {
    if (!loading && fresh && cache.hasNextPage) setRequest({key, page: cache.page + 1});
  }, [loading, fresh, cache, key]);
  // A new object re-runs the same request.
  const retry = useCallback(() => setRequest(r => ({...(r ?? {key, page: 1})})), [key]);

  // Between a key change and its request starting there is no data yet: count that as loading, not empty.
  const pending = !fresh && !error && Boolean(sourceId);
  return {data: fresh ? cache.data : [], loading: loading || pending, error, retry, loadMore, hasNextPage: fresh && cache.hasNextPage};
};

export default useFetchManga;
