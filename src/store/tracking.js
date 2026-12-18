import {atom} from "jotai";
import {readJson, writeJson} from "@/lib/jsonFile.js";

// Tracker accounts (tracking.json in dokusho.db). Nothing secret here: tokens stay in the system keychain (Rust).
// {accounts: {kitsu: {name, user_id}}, links: {"<source_id>:<id>": {kitsu: {id, title, auto?}}},
//  last: {"<source_id>:<id>": {kitsu: {at, chapter} | {at, error}}}}
const empty = {accounts: {}, links: {}, last: {}};

export const trackingAtom = atom(empty);

export const initializeTrackingAtom = atom(null, async (get, set) => {
  set(trackingAtom, {...empty, ...(await readJson("tracking.json", empty))});
});

/** Change and save: `change(old) → new`. */
export const updateTrackingAtom = atom(null, (get, set, change) => {
  const next = change(get(trackingAtom));
  set(trackingAtom, next);
  return writeJson("tracking.json", next);
});

/** Link a source series to tracker entries: `entries` = {kitsu: {id, title}, …}; null removes that tracker's link. */
export const linkTrackersAtom = atom(null, (get, set, {key, entries}) => set(updateTrackingAtom, t => {
  const own = {...t.links[key], ...entries};
  for (const k of Object.keys(own)) if (own[k] == null) delete own[k];
  return {...t, links: {...t.links, [key]: own}};
}));
