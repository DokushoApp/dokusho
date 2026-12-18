import {useMemo} from "react";
import {atom, useAtomValue} from "jotai";
import {invoke} from "@tauri-apps/api/core";
import {listen} from "@tauri-apps/api/event";

// Downloaded chapters and the queue (src-tauri/src/downloads.rs does the work; this mirrors it from its events).
// {done: Map<key, {pages, bytes, manga, chapter, at}>,
//  active: Map<key, {status: "queued"|"running"|"waiting"|"failed", done, total, error, manga, chapter}>, paused}
// manga = {id, source_id, title, cover}, chapter = {id, number, volume, title}; at = seconds.
export const downloadKey = (sourceId, mangaId, chapterId) => [sourceId, mangaId, chapterId].map(String).join("\u0000");
const keyOf = (e) => downloadKey(e.source_id, e.manga_id, e.chapter_id);

export const downloadsAtom = atom({done: new Map(), active: new Map(), paused: false});

let listening = false;
export const initializeDownloadsAtom = atom(null, async (get, set) => {
  const {done, queue, paused} = await invoke("downloads_list");
  set(downloadsAtom, {
    done: new Map(done.map(d => [keyOf(d), {pages: d.pages, bytes: d.bytes, manga: d.manga, chapter: d.chapter, at: d.at}])),
    active: new Map(queue.map(j => [downloadKey(j.manga.source_id, j.manga.id, j.chapter.id), {status: "queued", done: 0, total: 0, manga: j.manga, chapter: j.chapter}])),
    paused,
  });
  if (listening) return;
  listening = true;
  listen("download", ({payload: e}) => set(downloadsAtom, s => {
    const key = keyOf(e);
    // done changes only when a chapter finishes, so what depends on it doesn't rerun on every progress event
    const done = e.status === "done" ? new Map(s.done) : s.done;
    const active = new Map(s.active);
    if (e.status === "done") {
      active.delete(key);
      done.set(key, {pages: e.total, bytes: e.bytes ?? 0, manga: e.manga, chapter: e.chapter, at: Date.now() / 1000});
    } else if (e.status === "cancelled") active.delete(key);
    else active.set(key, {status: e.status, done: e.done, total: e.total, error: e.error, manga: e.manga, chapter: e.chapter});
    return {...s, done, active};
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

/** Drop a failed chapter from the list (it's no longer in Rust's queue). */
export const forgetDownloadAtom = atom(null, (get, set, {manga, chapter}) =>
  set(downloadsAtom, s => { const active = new Map(s.active); active.delete(downloadKey(manga.source_id, manga.id, chapter.id)); return {...s, active}; }));

/** A failed chapter: forget the failure and queue it again. */
export const retryDownloadAtom = atom(null, (get, set, item) => {
  set(forgetDownloadAtom, item);
  return downloadChapters(item.manga, [item.chapter]);
});

/** Pause or resume the whole queue. */
export const pauseDownloadsAtom = atom(null, async (get, set, paused) => {
  await invoke("download_pause", {paused});
  set(downloadsAtom, s => ({...s, paused}));
});

/** Delete downloaded chapters (the store forgets them at once). */
export const removeDownloadsAtom = atom(null, async (get, set, {manga, chapters}) => {
  for (const c of chapters) await invoke("download_remove", ids(manga, c));
  set(downloadsAtom, s => {
    const done = new Map(s.done);
    chapters.forEach(c => done.delete(downloadKey(manga.source_id, manga.id, c.id)));
    return {...s, done};
  });
});

/** Delete every downloaded chapter; the queue stays. */
export const removeAllDownloadsAtom = atom(null, async (get, set) => {
  await invoke("download_remove_all");
  set(downloadsAtom, s => ({...s, done: new Map()}));
});

/** Downloaded chapters grouped by series, most recent first: [{key, manga, chapters: [{chapter, bytes, at}], bytes, at}]. */
export function downloadedSeries(done) {
  const groups = new Map();
  for (const d of done.values()) {
    if (!d.manga) continue;
    const key = `${d.manga.source_id}:${d.manga.id}`;
    const g = groups.get(key) ?? {key, manga: d.manga, chapters: [], bytes: 0, at: 0};
    g.chapters.push(d);
    g.bytes += d.bytes ?? 0;
    g.at = Math.max(g.at, d.at ?? 0);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.at - a.at);
}

/** This series' download state per chapter: (chapter) → null | {status: "done"} | {status, done, total, error}. */
export function useDownloadState(manga) {
  const {done, active} = useAtomValue(downloadsAtom);
  return (chapter) => {
    const key = downloadKey(manga?.source_id, manga?.id, chapter.id);
    return done.has(key) ? {status: "done"} : active.get(key) ?? null;
  };
}

/** (chapter) → true when this series' chapter is downloaded; stable until a download finishes or is deleted. */
export function useIsDownloaded(manga) {
  const {done} = useAtomValue(downloadsAtom);
  return useMemo(() => (c) => done.has(downloadKey(manga?.source_id, manga?.id, c.id)), [done, manga?.source_id, manga?.id]);
}

/** Page files of a downloaded chapter, or null (asked of Rust: the store may not be loaded yet). */
export const downloadedPages = (manga, chapter) => invoke("download_pages", ids(manga, chapter));
