// What the user opens, searches and adds, saved in dokusho.db (`events`): Explore learns taste from it. Stays local.
import {invoke} from "@tauri-apps/api/core";

/** kind: "opened" (series page), "screen", "searched", "added", "removed". Fire and forget. */
export function logEvent(kind, {source_id, id, value} = {}) {
  invoke("event_add", {kind, sourceId: source_id ?? null, seriesId: id != null ? String(id) : null, value: value ?? null})
    .catch(err => console.error("event", err));
}
