// Reading sessions, the rows of History: one per run of reading a series, ended by opening another series.
// Pure: `node --test src/lib/sessions.test.js` runs it. Saved in dokusho.db `sessions` (src-tauri/src/db.rs), times in ms.
// Session: {id, source_id, series_id, manga, started, ended, active_ms, break_ms, chapters: [{id, number, volume,
// title, page, finished, active_ms, breaks}], last: {id, page}}. Sessions grouped from the old history have
// active_ms null (time unknown).

/** Two minutes without a turn or scroll is a break: that time isn't counted as reading. */
export const BREAK_MS = 2 * 60 * 1000;

export const newSession = (manga, now) => ({
  source_id: manga.source_id ?? 'local', series_id: String(manga.id),
  manga: {id: manga.id, source_id: manga.source_id, title: manga.title, cover: manga.cover ?? null, path: manga.path ?? ''},
  started: now, ended: now, active_ms: 0, break_ms: 0, chapters: [], last: null,
});

/** The time since the last turn or scroll (`since`): reading for the chapter in view, or a break when over 2 min. */
export function spend(session, chapterId, since, now) {
  const gap = Math.max(0, now - since), pause = gap > BREAK_MS;
  return {
    ...session, ended: now,
    active_ms: (session.active_ms ?? 0) + (pause ? 0 : gap),
    break_ms: (session.break_ms ?? 0) + (pause ? gap : 0),
    chapters: session.chapters.map(c => c.id !== chapterId ? c
      : pause ? {...c, breaks: (c.breaks ?? 0) + 1} : {...c, active_ms: (c.active_ms ?? 0) + gap}),
  };
}

/** The page in view: its chapter joins the session on the first visit and keeps the last page seen. */
export function reach(session, chapter, page) {
  const seen = session.chapters.some(c => c.id === chapter.id);
  return {
    ...session,
    chapters: seen ? session.chapters.map(c => c.id === chapter.id ? {...c, page} : c)
      : [...session.chapters, {id: chapter.id, number: chapter.number ?? null, volume: chapter.volume ?? null, title: chapter.title || '', page, active_ms: 0}],
    last: {id: chapter.id, page},
  };
}

/** Its last page was read; a chapter crossed before its position was saved joins here. */
export function finish(session, chapter) {
  const s = session.chapters.some(c => c.id === chapter.id) ? session : {...reach(session, chapter, 0), last: session.last};
  return {...s, chapters: s.chapters.map(c => c.id === chapter.id ? {...c, finished: true} : c)};
}

const name = (c) => c.number != null ? `ch ${c.number}` : (c.title || 'a chapter');
const minutes = (ms) => {
  const m = Math.max(1, Math.round(ms / 60000));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

export const lastChapter = (s) => s.chapters.find(c => c.id === s.last?.id) ?? s.chapters.at(-1);

/** "Ch 18 → 25", "Ch 88", or the one chapter's title. */
export function chapterRange(s) {
  const numbers = s.chapters.map(c => c.number).filter(n => n != null).map(Number);
  if (!numbers.length) return s.chapters.length === 1 ? (s.chapters[0].title || 'Chapter') : 'Chapters';
  const [lo, hi] = [Math.min(...numbers), Math.max(...numbers)];
  return lo === hi ? `Ch ${lo}` : `Ch ${lo} → ${hi}`;
}

export const chapterCount = (s) => `${s.chapters.length} chapter${s.chapters.length === 1 ? '' : 's'}`;
export const timeRead = (s) => s.active_ms ? `${minutes(s.active_ms)} read` : null;
export const resumeAt = (s) => { const c = lastChapter(s); return c && `${name(c)}, p ${(c.page ?? 0) + 1}`; };

export function stoppedAt(s) {
  const c = lastChapter(s);
  if (!c) return null;
  return c.finished ? `Finished ${name(c)}` : `Stopped at ${resumeAt(s)}`;
}

/** One line per chapter for "Show the chapters": "Ch 25 to page 12 · 7 min · 1 break". */
export function chapterLine(c) {
  const label = c.number != null ? `Ch ${c.number}` : (c.title || 'Chapter');
  return [
    c.finished ? `${label} finished` : `${label} to page ${(c.page ?? 0) + 1}`,
    c.active_ms ? minutes(c.active_ms) : null,
    c.breaks ? `${c.breaks} break${c.breaks === 1 ? '' : 's'}` : null,
  ].filter(Boolean).join(' · ');
}
