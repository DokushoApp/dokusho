import {useEffect, useState} from 'react';
import {readDir} from "@tauri-apps/plugin-fs";
import {imageUrl} from '@/lib/sources';
import {cachedSource} from '@/lib/queryClient.js';
import {downloadedPages} from '@/store/downloads.js';

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif']; // the same list as the importer (library/service.rs)

async function localPages(path) {
  const entries = await readDir(path);
  return entries
    .filter(e => !e.isDirectory && IMAGE_EXTENSIONS.some(ext => e.name?.toLowerCase().endsWith(ext)))
    .map(e => e.name)
    .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}))
    .map(name => imageUrl('local', `${path}/${name}`));
}

/** Image URLs for one chapter, ready for <img src>. A downloaded chapter reads from disk, with no network at all. */
export const fetchPages = (manga, chapter) => manga.source_id === 'local'
  ? localPages(manga.path)
  : downloadedPages(manga, chapter).catch(() => null).then(files => files
    ? files.map(f => imageUrl('local', f))
    : cachedSource(manga.source_id, 'getPages', chapter.id, manga.id).then(urls => urls.map(u => imageUrl(manga.source_id, u))));

/** `pages.pages` is a list of image URLs ready for <img src>. */
const useFetchMangaPages = (manga, chapter) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pages, setPages] = useState({pages: []});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!manga || !chapter) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchPages(manga, chapter)
      .then(urls => !cancelled && setPages({pages: urls}))
      .catch(err => !cancelled && setError(String(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [manga?.id, manga?.source_id, manga?.path, chapter?.id, attempt]);

  return {pages, error, loading, retry: () => setAttempt(a => a + 1)};
};

export default useFetchMangaPages;
