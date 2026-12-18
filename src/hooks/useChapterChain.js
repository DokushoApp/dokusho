import {useEffect, useRef, useState} from 'react';
import {fetchPages} from '@/hooks/useFetchMangaPages.js';
import {neighbour} from '@/lib/chapterFlow.js';
import {readKey} from '@/lib/chapters.js';

/**
 * The chapters loaded around the opened one, oldest first: {chapter, pages, status: 'loading'|'ready'|'error', error}.
 * When the current chapter (`currentKey`, a read key) is the first or last one loaded, the readable chapter beyond it
 * loads. Only page lists are kept here (strings); the strip decides how many chapters to draw.
 */
export default function useChapterChain(manga, opened, pages, order, currentKey) {
  const [chain, setChain] = useState(() => [{chapter: opened, pages, status: 'ready'}]);
  const asked = useRef(new Set([readKey(opened)])); // StrictMode runs effects twice: ask for each chapter once

  const load = (chapter) => {
    const key = readKey(chapter);
    const patch = (change) => setChain(list => list.map(e => readKey(e.chapter) === key ? {...e, ...change} : e));
    patch({status: 'loading', error: null});
    fetchPages(manga, chapter).then(p => patch({pages: p, status: 'ready'}), err => patch({status: 'error', error: String(err)}));
  };

  useEffect(() => {
    const i = chain.findIndex(e => readKey(e.chapter) === currentKey);
    if (i === -1) return;
    const first = chain[0], last = chain.at(-1);
    const add = (chapter, above) => {
      if (!chapter || asked.current.has(readKey(chapter))) return;
      asked.current.add(readKey(chapter));
      const entry = {chapter, pages: [], status: 'loading'};
      setChain(list => above ? [entry, ...list] : [...list, entry]);
      load(chapter);
    };
    if (i === chain.length - 1 && last.status === 'ready') add(neighbour(order, last.chapter, 1).chapter, false);
    if (i === 0 && first.status === 'ready') add(neighbour(order, first.chapter, -1).chapter, true);
  }, [currentKey, chain, order]);

  return {chain, retry: load};
}
