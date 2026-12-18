// Every series a source has shown, with the facts Explore filters and scores on (tags, authors, status, year,
// chapter count). Kept in memory, saved in dokusho.db (`series` table). Fed by lib/sources.js on every answer.
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/core";

const FIELDS = ["title", "cover", "tags", "authors", "artists", "status", "year", "nsfw", "chapters"];
const WEEK = 7 * 86400e3;

const cache = new Map(); // "source:id" → series
const listeners = new Set();
let loaded;

export const cacheKey = (m) => `${m.source_id}:${m.id}`;

/** Load the saved cache once; resolves to the Map. */
export function loadSeries() {
  loaded ??= invoke("series_all")
    .then(rows => rows.forEach(r => cache.set(cacheKey(r), {...r, ...cache.get(cacheKey(r))})))
    .catch(err => console.error("series cache", err))
    .then(() => cache);
  return loaded;
}

let saveTimer;
const dirty = new Map();
/** Merge what a source said about some series (fields it left out keep their old value) and save. */
export function remember(sourceId, items, {details = false} = {}) {
  if (!sourceId || sourceId === "local" || !items?.length) return;
  const now = Date.now();
  for (const item of items) {
    if (!item?.id) continue;
    const key = `${sourceId}:${item.id}`;
    const old = cache.get(key);
    const next = {...old, id: String(item.id), source_id: sourceId, first_seen: old?.first_seen ?? now};
    for (const f of FIELDS) if (item[f] != null) next[f] = item[f];
    if (details) next.details_at = now;
    cache.set(key, next);
    dirty.set(key, next);
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const items = [...dirty.values()];
    dirty.clear();
    invoke("series_put", {items}).catch(err => console.error("series cache", err));
    listeners.forEach(fn => fn());
  }, 300);
}

/** {cache, version}: the cache, re-rendering when it changes (`version` counts changes, for memos). */
export function useSeriesCache() {
  const [version, bump] = useState(0);
  useEffect(() => {
    const fn = () => bump(n => n + 1);
    listeners.add(fn);
    loadSeries().then(fn);
    return () => listeners.delete(fn);
  }, []);
  return {cache, version};
}

/** True when the series page facts are missing or a week old. */
export const needsDetails = (m, now = Date.now()) => !m?.details_at || now - m.details_at > WEEK;

// Background details: a few calls at a time per source, so a source isn't flooded.
const PER_SOURCE = 2;
const queues = new Map(); // source → {busy, items: []}
const queued = new Set();

/** Fetch series pages quietly for these series when their facts are missing or stale. */
export function wantDetails(items, fetchDetails) {
  for (const m of items) {
    if (!m?.source_id || m.source_id === "local" || queued.has(cacheKey(m)) || !needsDetails(cache.get(cacheKey(m)))) continue;
    queued.add(cacheKey(m));
    const q = queues.get(m.source_id) ?? {busy: 0, items: []};
    queues.set(m.source_id, q);
    q.items.push(m);
  }
  for (const [, q] of queues) {
    const next = () => {
      const m = q.items.shift();
      if (!m) return;
      q.busy++;
      fetchDetails(m).catch(() => {}).finally(() => { q.busy--; next(); });
    };
    while (q.busy < PER_SOURCE && q.items.length) next();
  }
}
