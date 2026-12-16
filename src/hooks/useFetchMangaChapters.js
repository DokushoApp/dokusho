import {useEffect, useState} from 'react';
import {callSource} from '@/lib/sources';

// Last chapter list per series, so a revisit (Back from the reader) renders at once; refreshed on every visit.
// shortcut: grows for the whole session, cap it if memory ever shows up.
const cache = new Map();
const LOCAL = [{id: 'local', number: 1, title: '', volume: 'Local'}];

/** All chapters of `manga`, newest first, as the source returns them. */
const useFetchMangaChapters = (manga) => {
  const key = `${manga?.source_id}:${manga?.id}`;
  const [chapters, setChapters] = useState(() => manga?.source_id === 'local' ? LOCAL : cache.get(key) || []);
  const [loading, setLoading] = useState(() => Boolean(manga?.source_id) && manga.source_id !== 'local' && !cache.has(key));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!manga?.source_id) return;
    if (manga.source_id === 'local') {
      setChapters(LOCAL);
      return;
    }
    let cancelled = false;
    setChapters(cache.get(key) || []);
    setLoading(!cache.has(key));
    setError(null);
    callSource(manga.source_id, 'getChapters', manga.id)
      .then(res => {
        if (cancelled) return;
        cache.set(key, res || []);
        setChapters(res || []);
      })
      .catch(err => !cancelled && setError(String(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [key]);

  return {chapters, loading, error};
};

export default useFetchMangaChapters;
