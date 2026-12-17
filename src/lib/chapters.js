// Chapter rows for the series page and the reader. Pure: `node --test src/lib/chapters.test.js` runs it.

/**
 * What "read" is recorded against: the chapter number when there is one, so every version of a chapter
 * (scan groups) shares it; otherwise the chapter's own id.
 */
export const readKey = (c) => c.number != null ? `n:${c.number}` : `id:${c.id}`;

const groupOf = (c) => c.scanlator || '';

/**
 * One row per chapter: chapters sharing a number are versions of one row. `chapter` is the version shown and
 * read: the preferred group's when it has one, else the first the source listed. Rows keep the source's order.
 */
export function chapterRows(chapters, preferredGroup) {
  const rows = new Map();
  chapters.forEach((c, order) => {
    const key = readKey(c);
    const row = rows.get(key);
    if (row) row.versions.push(c);
    else rows.set(key, {key, order, chapter: c, versions: [c]});
  });
  for (const row of rows.values()) {
    row.chapter = (preferredGroup && row.versions.find(v => groupOf(v) === preferredGroup)) || row.versions[0];
  }
  return [...rows.values()];
}

/** Every scan group named in `chapters`, most chapters first. */
export function groups(chapters) {
  const counts = new Map();
  for (const c of chapters) if (groupOf(c)) counts.set(groupOf(c), (counts.get(groupOf(c)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

const time = (c) => (c.date ? Date.parse(c.date) : NaN);

/**
 * Sort rows. by: "number" | "date" | "source" (the source's own order, newest first); dir: "desc" | "asc".
 * Rows without the sort value keep their source order, after the others.
 */
export function sortRows(rows, by, dir) {
  const sign = dir === 'asc' ? 1 : -1;
  const value = by === 'number' ? (r) => r.chapter.number : by === 'date' ? (r) => time(r.chapter) : null;
  return [...rows].sort((a, b) => {
    if (!value) return (a.order - b.order) * -sign;
    const [x, y] = [value(a), value(b)];
    const [hasX, hasY] = [x != null && !Number.isNaN(x), y != null && !Number.isNaN(y)];
    if (hasX && hasY && x !== y) return (x - y) * sign;
    if (hasX !== hasY) return hasX ? -1 : 1;
    return a.order - b.order;
  });
}

/** Rows matching `query`: the chapter number ("12", "ch 12"), or any version's title or group. */
export function filterRows(rows, query = '') {
  const q = query.trim().toLowerCase().replace(/^(ch(apter)?\.?\s*)/, '');
  if (!q) return rows;
  return rows.filter(row => (row.chapter.number != null && String(row.chapter.number).startsWith(q)) || row.versions.some(v =>
    (v.title || '').toLowerCase().includes(q) || groupOf(v).toLowerCase().includes(q)));
}

/** Keys of rows before `row` in reading order: lower numbers; for an unnumbered row, older in source order. */
export function previousKeys(rows, row) {
  const n = row.chapter.number;
  return rows.filter(r => r !== row && (n != null ? r.chapter.number != null && r.chapter.number < n : r.order > row.order)).map(r => r.key);
}
