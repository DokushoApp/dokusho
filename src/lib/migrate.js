// Moving a library series to another source. Pure: `node --test src/lib/migrate.test.js` runs it.
import {sameManga} from './sameManga.js';
import {readKey} from './chapters.js';

/**
 * The library after moving `from` to `to` (a series in another source; `chapters` = its chapters). The entry keeps
 * its place, shelf, favourite and dates, and takes the new source's id, title and cover. Its last read chapter is
 * matched by number in the new source (from page 1: page counts differ between scans), else dropped.
 * If `to` is already in the library, the two merge into one entry where `from` was.
 */
export function migrateList(list, from, to, chapters, now = new Date().toISOString()) {
  const entry = list.find(m => sameManga(m, from));
  if (!entry) return list;
  const existing = list.find(m => sameManga(m, to));
  const last = entry.last_read && chapters.find(c => readKey(c) === readKey(entry.last_read));
  const moved = {
    ...entry,
    id: to.id, source_id: to.source_id, title: to.title || entry.title, cover: to.cover || entry.cover,
    url: to.url, description: to.description || entry.description,
    favourite: Boolean(entry.favourite || existing?.favourite),
    last_read: last ? {id: last.id, number: last.number ?? null, volume: last.volume ?? null, title: last.title || '', page: 0, at: entry.last_read.at} : null,
    chapters_total: new Set(chapters.filter(c => !c.externalUrl).map(readKey)).size,
    chapters_read: undefined, // read marks move with the series (store/reads.js)
    updated_at: now,
  };
  return list.flatMap(m => sameManga(m, from) ? [moved] : m === existing ? [] : [m]);
}
