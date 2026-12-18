// How chapters follow one another in the reader. Pure: `node --test src/lib/chapterFlow.test.js` runs it.
import {chapterRows, readKey} from './chapters.js';

/** One row per chapter, oldest first (sources list newest first): {chapter, external}. `chapter` is the version
 *  to read; external = no version can be read here (official site only). */
export function readingOrder(chapters, preferredGroup, downloaded) {
  return chapterRows(chapters, preferredGroup, downloaded).map(row => {
    const readable = row.versions.filter(v => !v.externalUrl);
    return {chapter: readable.includes(row.chapter) ? row.chapter : readable[0] ?? row.chapter, external: readable.length === 0};
  }).reverse();
}

/** The next (dir 1) or previous (dir -1) readable chapter, or null, and the site-only chapters stepped over. */
export function neighbour(order, chapter, dir) {
  const skipped = [];
  let i = order.findIndex(r => readKey(r.chapter) === readKey(chapter));
  if (i === -1) return {chapter: null, skipped};
  for (i += dir; order[i]?.external; i += dir) skipped.push(order[i].chapter);
  return {chapter: order[i]?.chapter ?? null, skipped};
}

/** Whole chapter numbers between `a` and `b` that no listed chapter carries, as [first, last], or null. */
function missing(a, b, skipped) {
  if (a.number == null || b.number == null) return null;
  const listed = new Set(skipped.map(c => Math.floor(Number(c.number))));
  let first = Math.floor(Number(a.number)) + 1, last = Math.ceil(Number(b.number)) - 1;
  while (first <= last && listed.has(first)) first++;
  while (last >= first && listed.has(last)) last--;
  return first <= last ? [first, last] : null;
}

/**
 * The reader's flow over the loaded chapters (`chain`, oldest first: {chapter, pages, status, error}). Items:
 * page {chapter, page, total, src} · divider {from, to, skipped, missing}, left out when `divider` is false and
 * nothing was skipped · loading / error {chapter, error} · end {from, skipped} after the newest chapter.
 * `key` stays the same as chapters load around an item; `ck` is the read key of the chapter it belongs to.
 */
export function flowItems(chain, order, divider) {
  const items = [];
  chain.forEach((entry, i) => {
    const ck = readKey(entry.chapter);
    if (entry.status !== 'ready') {
      // A chapter still loading above shows nothing: its pages appear when they're in.
      if (entry.status === 'loading' && i === 0 && chain.length > 1) return;
      items.push({kind: entry.status, key: `${entry.status}:${ck}`, ck, chapter: entry.chapter, error: entry.error});
      return;
    }
    const from = chain[i - 1]?.status === 'ready' ? chain[i - 1].chapter : null;
    if (from) {
      const {skipped} = neighbour(order, from, 1);
      const gap = missing(from, entry.chapter, skipped);
      if (divider || skipped.length || gap) items.push({kind: 'divider', key: `divider:${ck}`, ck, from, to: entry.chapter, skipped, missing: gap});
    }
    entry.pages.forEach((src, page) => items.push({kind: 'page', key: `${ck}#${page}`, ck, chapter: entry.chapter, page, total: entry.pages.length, src}));
  });
  const last = chain.at(-1);
  if (last?.status === 'ready') {
    const next = neighbour(order, last.chapter, 1);
    if (!next.chapter) items.push({kind: 'end', key: 'end', ck: readKey(last.chapter), from: last.chapter, skipped: next.skipped});
  }
  return items;
}

const pairs = (a, b) => a?.kind === 'page' && (b?.kind === 'page' || b?.kind === 'divider');

/**
 * Two-page screens. Pages pair up; a divider takes the free pane beside a chapter's last page, else stands alone,
 * and the chapter after it starts a fresh pair; other items stand alone. Pages that run on from one chapter into
 * the next pair counting from `anchor` (the opened chapter's first page), so a chapter loading above never moves
 * the pairs on screen.
 */
export function spreads(items, anchor) {
  const forward = (from, to) => {
    const out = [];
    for (let i = from; i < to;) {
      const n = i + 1 < to && pairs(items[i], items[i + 1]) ? 2 : 1;
      out.push(items.slice(i, i + n));
      i += n;
    }
    return out;
  };
  anchor = Math.max(0, anchor);
  let start = anchor;
  while (start > 0 && items[start - 1].kind === 'page') start--;
  const back = [];
  for (let i = anchor; i - 2 >= start; i -= 2) back.unshift(items.slice(i - 2, i));
  if ((anchor - start) % 2) back.unshift([items[start]]);
  return [...forward(0, start), ...back, ...forward(anchor, items.length)];
}
