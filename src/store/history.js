import {readJson, writeJson} from "@/lib/jsonFile.js";
import {sameManga} from "@/lib/sameManga.js";
import {atom} from "jotai";

// Reading history: one entry per chapter read (newest first), for any series, library or not. Lives in history.json.
// Entry: {manga: {id, source_id, title, cover, path}, chapter: {id, number, volume, title, page}, at}
const MAX_ENTRIES = 1000;

export const historyAtom = atom([]);

const save = (entries) => writeJson("history.json", entries);

export const initializeHistoryAtom = atom(null, async (get, set) => {
  set(historyAtom, await readJson("history.json", []));
});

/** Record the chapter and page being read; the chapter's older entry moves to the top. */
export const recordReadAtom = atom(null, async (get, set, {manga, chapter, page}) => {
  const entry = {
    manga: {id: manga.id, source_id: manga.source_id, title: manga.title, cover: manga.cover ?? null, path: manga.path ?? ''},
    chapter: {id: chapter.id, number: chapter.number ?? null, volume: chapter.volume ?? null, title: chapter.title || '', page},
    at: new Date().toISOString(),
  };
  const rest = get(historyAtom).filter(e => !(sameManga(e.manga, manga) && e.chapter.id === chapter.id));
  const next = [entry, ...rest].slice(0, MAX_ENTRIES);
  set(historyAtom, next);
  await save(next);
});

/** Remove one entry, or every entry when `entry` is omitted. */
export const removeHistoryAtom = atom(null, async (get, set, entry) => {
  const next = entry ? get(historyAtom).filter(e => e !== entry) : [];
  set(historyAtom, next);
  await save(next);
});

/** The newest entry for a series, or undefined. */
export const lastReadOf = (entries, manga) => manga && entries.find(e => sameManga(e.manga, manga));
