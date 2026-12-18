// All mode: one grid from every database. Pure: `node --test src/lib/opendata/merge.test.js`.

export const normalTitle = (t) => String(t ?? "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const sameYear = (a, b) => a == null || b == null || Math.abs(a - b) <= 1;

/**
 * Lists (one per database, best first) → one list. Items are taken in turns (1st of each, then 2nd…); an item
 * whose title or an alt title matches one already taken (normalised, same year ± 1) joins it: tags unite,
 * missing facts fill in, and `dbs` lists every database entry [{db, id, url}]. The first entry keeps its key.
 */
export function mergeSeries(lists) {
  const out = [];
  const byTitle = new Map(); // normal title → merged items with it
  const longest = Math.max(0, ...lists.map(l => l.length));
  for (let i = 0; i < longest; i++) {
    for (const list of lists) {
      const m = list[i];
      if (!m) continue;
      const names = [...new Set([m.title, ...(m.altTitles ?? [])].map(normalTitle).filter(Boolean))];
      const entry = {db: m.source_id.slice(3), id: m.id, url: m.url};
      const hit = names.flatMap(n => byTitle.get(n) ?? []).find(x => sameYear(x.year, m.year) && !x.dbs.some(d => d.db === entry.db));
      if (!hit) {
        const item = {...m, dbs: [entry]};
        out.push(item);
        names.forEach(n => byTitle.set(n, [...(byTitle.get(n) ?? []), item]));
        continue;
      }
      hit.dbs.push(entry);
      const seen = new Set(hit.tags?.map(t => t.toLowerCase()));
      hit.tags = [...(hit.tags ?? []), ...(m.tags ?? []).filter(t => !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()))];
      hit.altTitles = [...new Set([...(hit.altTitles ?? []), ...(m.altTitles ?? [])])];
      for (const f of ["cover", "description", "year", "status"]) hit[f] ||= m[f];
      if (!hit.authors?.length) hit.authors = m.authors;
      hit.popularity = Math.max(hit.popularity ?? 0, m.popularity ?? 0);
      hit.stats = {...m.stats, ...hit.stats}; // the first database's figures win, others fill gaps
      hit.nsfw = hit.nsfw || m.nsfw;
      names.forEach(n => { if (!byTitle.get(n)?.includes(hit)) byTitle.set(n, [...(byTitle.get(n) ?? []), hit]); });
    }
  }
  return out;
}

/** The one result whose titles (`titles` array) include `title` exactly (normalised), or null: none or several. */
export function exactMatch(results, title) {
  const want = normalTitle(title);
  const hits = results.filter(r => r.titles.filter(Boolean).some(t => normalTitle(t) === want));
  return hits.length === 1 ? hits[0] : null;
}
