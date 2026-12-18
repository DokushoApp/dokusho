import {atom} from "jotai";
import {readJson, writeJson} from "@/lib/jsonFile.js";

// Explore's own choices (explore.json in dokusho.db): saved lenses, tag boosts/mutes, hidden series, which
// databases to ask, and "Read with…" picks (a database entry → the source series it opens).
// {lenses: [{id, label, query}], tags: {"<tag>": "boost" | "mute"}, hidden: ["<source_id>:<id>"],
//  database: "all" | "anilist" | …, links: {"db:anilist:<id>": {source_id, id, title, cover}}}
const empty = {lenses: [], tags: {}, hidden: [], database: "all", links: {}};

/** Keys an Explore series is known by: every database entry merged into it ("db:anilist:1"), else its own. */
export const dbKeys = (m) => m.dbs?.length ? m.dbs.map(d => `db:${d.db}:${d.id}`) : [`${m.source_id}:${m.id}`];
/** The source series picked for it with "Read with…", or null. */
export const linkOf = (links, m) => dbKeys(m).map(k => links?.[k]).find(Boolean) ?? null;

/** Built-in lenses: "For you" is just a query, so its rules can be read and changed like any other. */
export const BUILT_IN_LENSES = [
  {id: "for-you", label: "For you", query: "sort:match -is:read -is:library"},
  {id: "popular", label: "Popular", query: "sort:popular"},
  {id: "latest", label: "Latest", query: "sort:latest"},
];

export const exploreAtom = atom(empty);

export const initializeExploreAtom = atom(null, async (get, set) => {
  set(exploreAtom, {...empty, ...(await readJson("explore.json", empty))});
});

/** Change and save: `change(old) → new`. */
export const updateExploreAtom = atom(null, (get, set, change) => {
  const next = change(get(exploreAtom));
  set(exploreAtom, next);
  return writeJson("explore.json", next);
});
