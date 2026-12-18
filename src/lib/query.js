// Explore's query language: plain words go to the databases' search; filters run here, over results and the series cache.
//   tag:romance -tag:harem tag:"slice of life"   in:mangadex,comick   status:ongoing   year:>2019   chapters:>50
//   lang:en   author:oda   is:read|unread|library|favourite|new   like:"Frieren"   sort:match|popular|latest|year|title
// A comma means "any of". A leading "-" negates a filter.

export const KEYS = ["tag", "in", "status", "year", "chapters", "lang", "author", "is", "like", "sort"];
export const SORTS = ["match", "popular", "latest", "year", "title"];
const TOKEN = /(-?)([a-z]+):(>=|<=|>|<|=)?(?:"([^"]*)"|(\S+))|"([^"]*)"|(\S+)/gi;

/** Split a query into raw terms, keeping quoted values together. */
export const terms = (text) => [...(text || "").matchAll(TOKEN)].map(m => m[0]);

/** Parse one raw term into a filter, or null when it's a plain word. */
export function parseTerm(raw) {
  const m = [...raw.matchAll(TOKEN)][0];
  if (!m || m[0] !== raw || !m[2] || !KEYS.includes(m[2].toLowerCase())) return null;
  const key = m[2].toLowerCase();
  const value = (m[4] ?? m[5] ?? "").trim();
  if (!value) return null;
  return {raw, key, neg: m[1] === "-", op: m[3] || "=", values: value.split(",").map(v => v.trim().toLowerCase()).filter(Boolean)};
}

/** {words, filters, sort, like}: words joined back into one search string. */
export function parseQuery(text) {
  const filters = [];
  const words = [];
  for (const raw of terms(text)) {
    const f = parseTerm(raw);
    if (f) filters.push(f);
    else words.push(raw.replace(/^"|"$/g, ""));
  }
  const sort = filters.findLast(f => f.key === "sort" && SORTS.includes(f.values[0]))?.values[0] ?? null;
  const like = filters.findLast(f => f.key === "like" && !f.neg)?.values[0] ?? null;
  return {words: words.join(" "), filters: filters.filter(f => f.key !== "sort"), sort, like};
}

const lower = (xs) => (xs ?? []).map(x => String(x).toLowerCase());
const compare = (n, op, v) => op === ">" ? n > v : op === "<" ? n < v : op === ">=" ? n >= v : op === "<=" ? n <= v : n === v;

/** Sources a query keeps (`in:` by id or name; none or `in:all` = every source). */
export function sourcesOf(filters, extensions) {
  const pick = filters.filter(f => f.key === "in" && !f.neg).flatMap(f => f.values);
  const drop = filters.filter(f => f.key === "in" && f.neg).flatMap(f => f.values);
  const hit = (e, vs) => vs.some(v => e.id.toLowerCase() === v || e.name.toLowerCase() === v || e.name.toLowerCase().replace(/\s+/g, "") === v);
  return extensions.filter(e => (!pick.length || pick.includes("all") || hit(e, pick)) && !hit(e, drop));
}

/**
 * Does series `m` pass every filter? `ctx`: {state(m) → {read, library, favourite}, lang(sourceId), now}.
 * A fact Dokusho hasn't seen yet (no tags, no year) fails a positive filter and passes a negative one.
 */
export function matches(m, filters, ctx) {
  return filters.every(f => {
    let hit;
    switch (f.key) {
      case "tag": hit = f.values.some(v => lower(m.tags).includes(v)); break;
      case "status": hit = f.values.includes(String(m.status ?? "").toLowerCase()); break;
      case "author": hit = f.values.some(v => lower([...(m.authors ?? []), ...(m.artists ?? [])]).some(a => a.includes(v))); break;
      case "lang": hit = f.values.some(v => String(ctx.lang?.(m.source_id) ?? "").toLowerCase().startsWith(v)); break;
      case "year": case "chapters": {
        const n = Number(m[f.key]);
        hit = m[f.key] != null && Number.isFinite(n) && compare(n, f.op, Number(f.values[0]));
        break;
      }
      case "is": {
        const s = ctx.state(m);
        const fresh = m.first_seen != null && (ctx.now ?? Date.now()) - m.first_seen < 7 * 86400e3;
        hit = f.values.some(v => ({read: s.read, unread: !s.read, library: s.library, favourite: s.favourite, favorite: s.favourite, new: fresh})[v]);
        break;
      }
      case "like": hit = String(m.title ?? "").toLowerCase() === f.values[0]; return f.neg ? hit : !hit; // never the series itself
      default: return true; // in: picks sources before fetching
    }
    return f.neg ? !hit : hit;
  });
}

const SORT_NAMES = {match: "Best match", popular: "Popular", latest: "Latest", year: "Newest first", title: "A–Z"};
const IS_NAMES = {read: ["Read", "Not read"], unread: ["Unread", "Read"], library: ["In library", "Not in library"],
  favourite: ["Favourites", "Not favourites"], favorite: ["Favourites", "Not favourites"], new: ["New this week", "Not new"]};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const or = (xs) => xs.join(" or ");

/** A filter in plain words, for its chip ("-is:read" → "Not read"); `nameOf(sourceId)` names sources. Raw text if unknown. */
export function describe(raw, nameOf = (id) => id) {
  if (/^sort:/i.test(raw)) return SORT_NAMES[raw.slice(5).toLowerCase()] ?? raw;
  const f = parseTerm(raw);
  if (!f) return raw;
  const v = f.values;
  const not = f.neg ? "Not " : "";
  switch (f.key) {
    case "tag": return (f.neg ? "No " : "") + or(v.map(cap));
    case "in": return (f.neg ? "Not in " : "") + or(v.map(x => x === "all" ? "All databases" : nameOf(x)));
    case "status": return not + or(v.map(cap));
    case "author": return `${f.neg ? "Not by" : "By"} ${or(v.map(cap))}`;
    case "lang": return `${not}Language ${or(v)}`;
    case "like": return `${f.neg ? "Unlike" : "Like"} ${cap(v[0])}`;
    case "is": return or(v.map(x => IS_NAMES[x]?.[f.neg ? 1 : 0] ?? x));
    case "year": case "chapters": {
      const n = v[0];
      const word = {">": "After", ">=": "From", "<": "Before", "<=": "Up to", "=": "In"}[f.op];
      const text = f.key === "year" ? `${word} ${n}` : `${{">": "Over", ">=": "At least", "<": "Under", "<=": "At most", "=": "Exactly"}[f.op]} ${n} chapters`;
      return not + (f.neg ? text.charAt(0).toLowerCase() + text.slice(1) : text);
    }
    default: return raw;
  }
}
