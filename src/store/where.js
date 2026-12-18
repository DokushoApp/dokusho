import {atom} from "jotai";
import {extensionsAtom} from "@/store/extensions.js";
import {dbKeys} from "@/store/explore.js";
import {findInSources} from "@/lib/otherSources.js";
import {titleMatch} from "@/lib/titles.js";

// Where an Explore series can be read, per installed source (session only: sources change, sites move).
// {"db:anilist:1": {sources: {"<source id>": "checking" | "none" | "failed" | [matches]}, done}}
export const whereAtom = atom({});

export const titlesOf = (m) => [...new Set([m.title, ...(m.altTitles ?? [])].filter(Boolean))];
export const whereKey = (m) => dbKeys(m)[0];

/** Library entries that are this series: same title (any of its titles) in any source; local folders also by close title. */
export const libraryMatches = (list, m) => {
  const titles = titlesOf(m);
  return list.filter(e => { const hit = titleMatch(e.title, titles); return hit === 'exact' || (hit && e.source_id === 'local'); });
};

/** The source copies found, best first (exact titles, then the order sources answered). */
export const foundIn = (state) => Object.values(state?.sources ?? {}).filter(Array.isArray).flat().sort((a, b) => b.exact - a.exact);

// Two series checked at a time, so a page of Explore cards never floods the sources; the open page goes first.
const queue = [];
let running = 0;
const next = () => {
  while (running < 2 && queue.length) {
    running++;
    queue.shift()().finally(() => { running--; next(); });
  }
};

/** Search the installed sources for `item` once per session. `first`: ahead of queued checks (the open page). */
export const checkWhereAtom = atom(null, (get, set, {item, first = false}) => {
  const key = whereKey(item);
  const sources = get(extensionsAtom);
  if (get(whereAtom)[key] || sources.length === 0) return;
  set(whereAtom, w => ({...w, [key]: {sources: Object.fromEntries(sources.map(s => [s.id, 'checking'])), done: false}}));
  const put = (change) => set(whereAtom, w => ({...w, [key]: change(w[key])}));
  const job = () => findInSources(sources, titlesOf(item), (s, found) =>
    put(x => ({...x, sources: {...x.sources, [s.id]: found === null ? 'failed' : found.length ? found : 'none'}})))
    .finally(() => put(x => ({...x, done: true})));
  first ? queue.unshift(job) : queue.push(job);
  next();
});

/** Forget a series' answer (Search again). */
export const forgetWhereAtom = atom(null, (get, set, item) => set(whereAtom, ({[whereKey(item)]: _, ...rest}) => rest));
