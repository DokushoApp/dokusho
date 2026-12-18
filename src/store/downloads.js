import {atom, useAtomValue} from "jotai";
import {invoke} from "@tauri-apps/api/core";
import {listen} from "@tauri-apps/api/event";

// Downloaded chapters and the queue (src-tauri/src/downloads.rs does the work; this mirrors it from its events).
// {done: Map<key, {pages, bytes}>, active: Map<key, {status: "queued"|"running"|"failed", done, total, error}>}
export const downloadKey = (sourceId, mangaId, chapterId) => [sourceId, mangaId, chapterId].map(String).join("\u0000");
const keyOf = (e) => downloadKey(e.source_id, e.manga_id, e.chapter_id);

export const downloadsAtom = atom({done: new Map(), active: new Map()});

let listening = false;
export const initializeDownloadsAtom = atom(null, async (get, set) => {
  const {done, queue} = await invoke("downloads_list");
  set(downloadsAtom, {
    done: new Map(done.map(d => [keyOf(d), {pages: d.pages, bytes: d.bytes}])),
    active: new Map(queue.map(j => [downloadKey(j.manga.source_id, j.manga.id, j.chapter.id), {status: "queued", done: 0, total: 0}])),
  });
  if (listening) return;
  listening = true;
  listen("download", ({payload: e}) => set(downloadsAtom, s => {
    const key = keyOf(e);
    const done = new Map(s.done);
    const active = new Map(s.active);
    if (e.status === "done") { active.delete(key); done.set(key, {pages: e.total, bytes: 0}); }
    else if (e.status === "cancelled") active.delete(key);
    else active.set(key, {status: e.status, done: e.done, total: e.total, error: e.error});
    return {done, active};
  }));
});

const job = (manga, chapter) => ({
  manga: {id: String(manga.id), source_id: manga.source_id, title: manga.title, cover: manga.cover},
  chapter: {id: String(chapter.id), number: chapter.number ?? null, volume: chapter.volume ?? null, title: chapter.title ?? ""},
});

/** Queue chapters of a series (local series and official-site chapters can't be downloaded). */
export const downloadChapters = (manga, chapters) => manga.source_id === "local" ? Promise.resolve()
  : invoke("download_add", {jobs: chapters.filter(c => !c.externalUrl).map(c => job(manga, c))});
const ids = (manga, chapter) => ({sourceId: manga.source_id, mangaId: String(manga.id), chapterId: String(chapter.id)});
export const cancelDownload = (manga, chapter) => invoke("download_cancel", ids(manga, chapter));

/** Delete downloaded chapters (the store forgets them at once). */
export const removeDownloadsAtom = atom(null, async (get, set, {manga, chapters}) => {
  for (const c of chapters) await invoke("download_remove", ids(manga, c));
  set(downloadsAtom, s => {
    const done = new Map(s.done);
    chapters.forEach(c => done.delete(downloadKey(manga.source_id, manga.id, c.id)));
    return {...s, done};
  });
});

/** This series' download state per chapter: (chapter) → null | {status: "done"} | {status, done, total, error}. */
export function useDownloadState(manga) {
  const {done, active} = useAtomValue(downloadsAtom);
  return (chapter) => {
    const key = downloadKey(manga?.source_id, manga?.id, chapter.id);
    return done.has(key) ? {status: "done"} : active.get(key) ?? null;
  };
}

/** Page files of a downloaded chapter, or null (asked of Rust: the store may not be loaded yet). */
export const downloadedPages = (manga, chapter) => invoke("download_pages", ids(manga, chapter));
