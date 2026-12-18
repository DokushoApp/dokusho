// Tracker sync: Kitsu and MangaUpdates accounts. Requests go through Rust (open_data), which adds the keychain token;
// AniList and MyAnimeList stay read-only until Dokusho has registered apps (OAuth client ids) for them.
import {request} from "@/lib/opendata/common.js";
import {exactMatch} from "@/lib/opendata/merge.js";

const KITSU = "https://kitsu.io/api/edge";
const MU = "https://api.mangaupdates.com/v1";

export const TRACKERS = [
  {
    id: "kitsu", name: "Kitsu", login: "Email",
    search: (title) => request(`${KITSU}/manga?filter%5Btext%5D=${encodeURIComponent(title)}&page%5Blimit%5D=8`).then(d => d.data.map(m => ({
      id: String(m.id), title: m.attributes.titles?.en || m.attributes.canonicalTitle, year: Number(String(m.attributes.startDate ?? "").slice(0, 4)) || null,
      titles: [m.attributes.canonicalTitle, ...Object.values(m.attributes.titles ?? {})],
    }))),
    /** Progress only grows: an entry already further along is left alone. */
    async push(id, chapter, account) {
      const tracker = "kitsu";
      const found = await request(`${KITSU}/library-entries?filter%5BuserId%5D=${account.user_id}&filter%5BmangaId%5D=${id}`, {tracker});
      const entry = found.data?.[0];
      if (entry && entry.attributes.progress >= chapter) return;
      const attributes = {progress: chapter, status: entry?.attributes.status === "completed" ? "completed" : "current"};
      if (entry) return request(`${KITSU}/library-entries/${entry.id}`, {method: "PATCH", tracker, body: {data: {type: "libraryEntries", id: entry.id, attributes}}});
      return request(`${KITSU}/library-entries`, {method: "POST", tracker, body: {data: {type: "libraryEntries", attributes, relationships: {
        user: {data: {type: "users", id: String(account.user_id)}}, media: {data: {type: "manga", id: String(id)}},
      }}}});
    },
  },
  {
    id: "mangaupdates", name: "MangaUpdates", login: "Username",
    search: (title) => request(`${MU}/series/search`, {method: "POST", body: {search: title, perpage: 8}}).then(d => (d.results ?? []).map(r => ({
      id: String(r.record.series_id), title: r.record.title, year: Number(r.record.year) || null, titles: [r.record.title, r.hit_title],
    }))),
    /** Not on a list yet → added to Reading (list 0); else the chapter moves forward on whichever list it's on. */
    async push(id, chapter) {
      const tracker = "mangaupdates";
      let entry = null;
      try { entry = await request(`${MU}/lists/series/${id}`, {tracker}); } catch (e) { if (!String(e).startsWith("404")) throw e; }
      if (!entry) return request(`${MU}/lists/series`, {method: "POST", tracker, body: [{series: {id: Number(id)}, list_id: 0, status: {chapter}}]});
      if ((entry.status?.chapter ?? 0) >= chapter) return;
      return request(`${MU}/lists/series/update`, {method: "POST", tracker, body: [{series: {id: Number(id)}, list_id: entry.list_id, status: {chapter}}]});
    },
  },
];
export const trackerOf = (id) => TRACKERS.find(t => t.id === id);

const WAIT = 5000; // a run of chapters read back to back sends once
const RETRIES = [10e3, 60e3];
const timers = new Map();

/**
 * Send "read up to chapter n" for a library series to every logged-in tracker, WAIT after the last call for it.
 * `tracking` = the tracking.json state; an unlinked series is linked when exactly one search result has its title
 * (`link(tracker, entry)`), else it's reported as not linked. `report(tracker, {chapter} | {error})` stores the outcome.
 * Failures retry twice, then stay quiet (shown in Settings → Tracking).
 */
export function queueProgress({key, title, chapter, tracking, link, report}) {
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => {
    timers.delete(key);
    for (const [id, account] of Object.entries(tracking.accounts)) {
      const tracker = trackerOf(id);
      if (!tracker) continue;
      const attempt = async (n) => {
        try {
          let entry = tracking.links[key]?.[id];
          if (!entry) {
            const found = exactMatch(await tracker.search(title), title);
            if (!found) return report(id, {error: "Not linked: pick its entry in Settings → Tracking"});
            entry = {id: found.id, title: found.title, auto: true};
            link(id, entry);
          }
          await tracker.push(entry.id, chapter, account);
          report(id, {chapter});
        } catch (e) {
          if (n < RETRIES.length) setTimeout(() => attempt(n + 1), RETRIES[n]);
          else report(id, {error: String(e)});
        }
      };
      attempt(0);
    }
  }, WAIT));
}
