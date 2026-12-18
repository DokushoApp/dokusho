// Explore's taste: a weight per tag and author, learned from what the user read, kept, favourited and opened, plus
// their own boosts and mutes, which always win. Scores candidates and says why each was picked.
//   series weight = √chapters × ½^(days since read ÷ 60) + 2·library + 3·favourite − 2·dropped + ½·opens (max 4)
//   dropped = 1–2 chapters, untouched 30 days, not in the library

const DAY = 86400e3;
const keyOf = (m) => `${m.source_id ?? "local"}:${m.id}`;
const norm = (t) => String(t).trim().toLowerCase();

/**
 * {series: Map key→facts, reads: {key: {read: []}}, history: [{manga, at}], library: [entry], events: [{kind,
 * source_id, series_id, count, last}], edits: {tags: {name: "boost"|"mute"}}, now} → taste.
 */
export function buildTaste({series = new Map(), reads = {}, history = [], library = [], events = [], edits = {}, now = Date.now()}) {
  const touched = new Map(); // key → {facts, chapters, last, library, favourite, opens}
  const touch = (key, facts) => {
    const t = touched.get(key) ?? {facts: {}, chapters: 0, last: 0, library: false, favourite: false, opens: 0};
    t.facts = {...facts, ...t.facts, ...series.get(key)};
    touched.set(key, t);
    return t;
  };
  for (const e of history) {
    const t = touch(keyOf(e.manga), e.manga);
    t.chapters++;
    t.last = Math.max(t.last, Date.parse(e.at) || 0);
  }
  for (const [key, r] of Object.entries(reads)) {
    const [source_id, ...id] = key.split(":");
    const t = touch(key, {source_id, id: id.join(":")});
    t.chapters = Math.max(t.chapters, r.read?.length ?? 0);
  }
  for (const m of library) {
    const t = touch(keyOf(m), m);
    t.library = true;
    t.favourite = Boolean(m.favourite);
    t.last = Math.max(t.last, Date.parse(m.updated_at ?? m.added_at) || 0);
  }
  for (const e of events) {
    if (e.kind !== "opened" || !e.series_id) continue;
    const t = touch(`${e.source_id}:${e.series_id}`, {source_id: e.source_id, id: e.series_id});
    t.opens += e.count;
    t.last = Math.max(t.last, e.last * 1000);
  }

  const tags = new Map(); // norm → {name, weight}
  const authors = new Map();
  const add = (map, name, w) => {
    const k = norm(name);
    const cur = map.get(k) ?? {name, weight: 0};
    cur.weight += w;
    map.set(k, cur);
  };
  const sources = [];
  for (const [key, t] of touched) {
    const days = t.last ? (now - t.last) / DAY : 365;
    const dropped = t.chapters > 0 && t.chapters < 3 && days > 30 && !t.library;
    const w = Math.sqrt(t.chapters) * 0.5 ** (days / 60) + 2 * t.library + 3 * t.favourite - 2 * dropped + 0.5 * Math.min(t.opens, 4);
    if (!w) continue;
    for (const tag of t.facts.tags ?? []) add(tags, tag, w);
    for (const a of t.facts.authors ?? []) add(authors, a, w);
    sources.push({key, title: t.facts.title, tags: new Set((t.facts.tags ?? []).map(norm)), authors: new Set((t.facts.authors ?? []).map(norm)), w});
  }

  // The user's edits win: a boost lifts a tag to the top weight (even one never read), a mute takes it out.
  const top = Math.max(1, ...[...tags.values()].map(t => t.weight));
  const muted = new Set();
  for (const [name, edit] of Object.entries(edits.tags ?? {})) {
    if (edit === "mute") muted.add(norm(name));
    if (edit === "boost") tags.set(norm(name), {name: tags.get(norm(name))?.name ?? name, weight: top});
  }
  for (const k of muted) tags.delete(k);
  return {tags, authors, muted, sources, count: touched.size};
}

/** A taste from one series' tags, for like:"…". */
export function likeTaste(m) {
  const tags = new Map((m.tags ?? []).map(t => [norm(t), {name: t, weight: 1}]));
  const authors = new Map((m.authors ?? []).map(a => [norm(a), {name: a, weight: 1}]));
  return {tags, authors, muted: new Set(), sources: [{key: keyOf(m), title: m.title, tags: new Set(tags.keys()), authors: new Set(authors.keys()), w: 1}], count: 1};
}

const topSum = (weights, n = 3) => weights.sort((a, b) => b - a).slice(0, n).reduce((s, w) => s + w, 0);

/**
 * Score a candidate 0–1: how much of the taste's top tags it carries (0.8), a shared author (0.15), its rank in
 * its source (`rank` 0–1, 1 = first; 0.05). Muted tags score null (left out). `why` names the reason in a few words.
 */
export function score(m, taste, rank = 0) {
  const mine = (m.tags ?? []).map(norm);
  if (mine.some(t => taste.muted.has(t))) return null;
  const weights = mine.map(t => taste.tags.get(t)?.weight ?? 0);
  // Compared with the taste's best tags, as many as the candidate has (up to 3), so a sparsely tagged series can match.
  const n = Math.min(3, Math.max(1, mine.length));
  const best = topSum([...taste.tags.values()].map(t => t.weight), n);
  const tagPart = best > 0 ? Math.max(0, Math.min(1, topSum(weights, n) / best)) : 0;
  const sharedAuthor = (m.authors ?? []).map(norm).find(a => taste.authors.has(a));
  const value = 0.8 * tagPart + (sharedAuthor ? 0.15 : 0) + 0.05 * rank;

  let why = null;
  const self = keyOf(m);
  if (sharedAuthor) {
    const from = taste.sources.filter(s => s.authors.has(sharedAuthor) && s.key !== self).sort((a, b) => b.w - a.w)[0];
    why = from?.title ? `Same author as ${from.title}` : `By ${taste.authors.get(sharedAuthor).name}`;
  }
  if (!why) {
    const near = taste.sources
      .filter(s => s.key !== self && s.title)
      .map(s => ({s, shared: mine.filter(t => s.tags.has(t)).length}))
      .filter(x => x.shared >= 2)
      .sort((a, b) => b.shared - a.shared || b.s.w - a.s.w)[0];
    if (near) why = `Because you read ${near.s.title}`;
  }
  if (!why) {
    const named = mine.filter(t => taste.tags.has(t)).sort((a, b) => taste.tags.get(b).weight - taste.tags.get(a).weight).slice(0, 2);
    if (named.length) why = named.map(t => taste.tags.get(t).name).join(" · ");
  }
  return {value, pct: Math.round(Math.min(1, value) * 100), why};
}

/** Reorder so no more than `max` in a row come from one source (keeps order otherwise). */
export function mixSources(items, max = 3) {
  const rest = [...items];
  const out = [];
  while (rest.length) {
    const run = out.slice(-max);
    const blocked = run.length === max && run.every(x => x.source_id === run[0].source_id) ? run[0].source_id : null;
    const i = blocked ? rest.findIndex(x => x.source_id !== blocked) : 0;
    out.push(...rest.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

/** One from each list in turn: a source's own order (popular, latest) shared fairly between sources. */
export function roundRobin(lists) {
  const out = [];
  for (let i = 0; lists.some(l => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}
