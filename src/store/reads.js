import {atom} from "jotai";
import {readJson, writeJson} from "@/lib/jsonFile.js";
import {readKey} from "@/lib/chapters.js";
import {settingsAtom} from "@/store/settings.js";
import {downloadsAtom, removeDownloadsAtom} from "@/store/downloads.js";

// Which chapters are read, per series, for any series (library or not), plus the preferred scan group.
// reads.json: {"<source_id>:<id>": {read: [readKey...], group?: string}}. Read keys come from lib/chapters.js.
export const readsAtom = atom({});

export const seriesKey = (manga) => `${manga.source_id ?? 'local'}:${manga.id}`;

export const initializeReadsAtom = atom(null, async (get, set) => {
  set(readsAtom, await readJson("reads.json", {}));
});

const update = (get, set, manga, change) => {
  const key = seriesKey(manga);
  const all = get(readsAtom);
  const next = {...all, [key]: change(all[key] ?? {read: []})};
  set(readsAtom, next);
  return writeJson("reads.json", next);
};

/** Mark `keys` read (read = true) or unread for `manga`. With "Delete chapters after reading" on (Settings → Storage),
 *  their downloads go too. */
export const markReadAtom = atom(null, (get, set, {manga, keys, read}) => {
  if (read && get(settingsAtom).download_delete_read) {
    const wanted = new Set(keys);
    const chapters = [...get(downloadsAtom).done.values()]
      .filter(d => d.manga?.source_id === manga.source_id && String(d.manga?.id) === String(manga.id) && wanted.has(readKey(d.chapter)))
      .map(d => d.chapter);
    if (chapters.length) set(removeDownloadsAtom, {manga, chapters}).catch(err => console.error('downloads', err));
  }
  return update(get, set, manga, (entry) => {
    const marks = new Set(entry.read);
    for (const k of keys) read ? marks.add(k) : marks.delete(k);
    return {...entry, read: [...marks]};
  });
});

/** Prefer a scan group's version of each chapter for `manga` ('' = the source's first). */
export const preferGroupAtom = atom(null, (get, set, {manga, group}) => update(get, set, manga, (entry) => ({...entry, group: group || undefined})));

/** Migration: `from`'s read marks join `to`'s (keys are chapter numbers, so they carry across sources). The group
 *  preference stays behind: groups differ between sources. */
export const moveReadsAtom = atom(null, (get, set, {from, to}) => {
  const all = {...get(readsAtom)};
  const old = all[seriesKey(from)];
  if (!old) return;
  delete all[seriesKey(from)];
  const target = all[seriesKey(to)] ?? {read: []};
  all[seriesKey(to)] = {...target, read: [...new Set([...target.read, ...old.read])]};
  set(readsAtom, all);
  return writeJson("reads.json", all);
});

/** The record for a series, or undefined before anything was marked. */
export const readsOf = (reads, manga) => manga && reads[seriesKey(manga)];
