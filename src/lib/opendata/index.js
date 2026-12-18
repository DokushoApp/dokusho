// Explore's databases (open data on the internet, not installed sources). Every adapter answers like a source
// plugin: getPopular(page), getLatest(page), search(text, page) → {manga, hasNextPage}; getDetails(id) → series.
// Series carry source_id "db:<id>" so the series cache, filters and taste treat them like any other series.
import anilist from "./anilist.js";
import mangaupdates from "./mangaupdates.js";
import kitsu from "./kitsu.js";
import mal from "./mal.js";
import {remember} from "@/lib/seriesCache.js";

export const DATABASES = [anilist, mangaupdates, kitsu, mal];
// List answers already hold tags and year (MangaUpdates' lack authors/status: its details fill them in).
const COMPLETE_LISTS = new Set(["anilist", "kitsu", "mal"]);

export const isDb = (sourceId) => String(sourceId ?? "").startsWith("db:");
export const dbOf = (sourceId) => DATABASES.find(d => `db:${d.id}` === sourceId || d.id === sourceId);
export const dbName = (sourceId) => dbOf(sourceId)?.name ?? sourceId;

/** Call a database like a source: callDb("anilist", "getPopular", 1). Answers feed the series cache. */
export function callDb(id, method, ...args) {
  const db = dbOf(id);
  if (!db) return Promise.reject(new Error(`Unknown database ${id}`));
  return db[method](...args).then(res => {
    if (method === "getDetails") remember(`db:${db.id}`, [res], {details: true});
    else remember(`db:${db.id}`, res.manga, {details: COMPLETE_LISTS.has(db.id)});
    return res;
  });
}
