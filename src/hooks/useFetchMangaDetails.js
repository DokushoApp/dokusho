import {useEffect, useState} from 'react';
import {callSource} from '@/lib/sources';

// Last details per series, so a revisit renders at once (and Back restores scroll); refreshed on every visit.
// shortcut: grows for the whole session, cap it if memory ever shows up.
const cache = new Map();

const useFetchMangaDetails = (manga) => {
  const key = `${manga?.source_id}:${manga?.id}`;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(() => cache.get(key) || {});

  useEffect(() => {
    if (!manga?.source_id || manga.source_id === 'local') return;
    let cancelled = false;
    setData(cache.get(key) || {});
    setLoading(!cache.has(key));
    setError(null);
    callSource(manga.source_id, 'getDetails', manga.id)
      .then(res => {
        if (cancelled) return;
        cache.set(key, res || {});
        setData(res || {});
      })
      .catch(err => !cancelled && setError(String(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [key]);

  return {data, loading, error};
};

export default useFetchMangaDetails;
