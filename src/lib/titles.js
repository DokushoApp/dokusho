// Matching a series by title across databases and sources. Pure: `node --test src/lib/titles.test.js` runs it.

/** Lower case, Latin accents and punctuation gone (kana keep their marks), × → x: "SPY×FAMILY" and "Spy x Family" compare equal. */
export const normal = (t) => String(t ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
  .replace(/×/g, ' x ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** A title as a site search likes it: × → x, apostrophes dropped, other punctuation (not dots) → spaces. */
const clean = (t) => String(t).replace(/×/g, ' x ').replace(/['’]/g, '').replace(/[^\p{L}\p{N}.]+/gu, ' ').replace(/\s+/g, ' ').trim();

/**
 * What to type into a source's search, best first: each title as written, then cleaned (site searches often find
 * nothing for "SPY×FAMILY" or a colon), then a long title cut at its subtitle. At most `max`, no repeats.
 */
export function titleQueries(titles, max = 6) {
  const out = [];
  const add = (q) => { q = String(q).trim(); if (q.length > 1 && !out.some(o => o.toLowerCase() === q.toLowerCase())) out.push(q); };
  for (const t of titles.filter(Boolean)) { add(t); add(clean(t)); }
  for (const t of titles.filter(Boolean)) {
    const head = clean(String(t).split(/[:\-–—(]/)[0]);
    if (normal(head).length >= 4 && normal(head) !== normal(t)) add(head);
  }
  return out.slice(0, max);
}

/**
 * How `candidate` (a source's title) matches any of `titles`: 'exact', 'close' (one contains the other, at least
 * 4 characters, whole words), or null.
 */
export function titleMatch(candidate, titles) {
  const c = normal(candidate);
  if (!c) return null;
  let close = false;
  for (const t of titles.map(normal).filter(Boolean)) {
    if (t === c) return 'exact';
    const [short, long] = t.length < c.length ? [t, c] : [c, t];
    if (short.length >= 4 && ` ${long} `.includes(` ${short} `)) close = true;
  }
  return close ? 'close' : null;
}
