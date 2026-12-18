import {useCallback} from 'react';
import {useStore} from 'jotai';
import {chapterRows, pickToDownload} from '@/lib/chapters.js';
import {cachedSource} from '@/lib/queryClient.js';
import {readsAtom, readsOf} from '@/store/reads.js';
import {downloadChapters, downloadKey, downloadsAtom} from '@/store/downloads.js';

/**
 * (manga, which, chapters?) → queues "next" | "unread" | "all" chapters (lib/chapters.js pickToDownload) and resolves
 * to how many. Without `chapters` the list comes from the answer cache. Reads the stores at call time, so a card
 * using it doesn't re-render on every read mark or finished download.
 */
export default function useSeriesDownload() {
  const store = useStore();
  return useCallback(async (manga, which, chapters) => {
    const list = chapters ?? await cachedSource(manga.source_id, 'getChapters', manga.id);
    const marks = readsOf(store.get(readsAtom), manga);
    const {done} = store.get(downloadsAtom);
    const downloaded = (c) => done.has(downloadKey(manga.source_id, manga.id, c.id));
    const pick = pickToDownload(chapterRows(list ?? [], marks?.group, downloaded), new Set(marks?.read ?? []), which, downloaded);
    await downloadChapters(manga, pick);
    return pick.length;
  }, [store]);
}
