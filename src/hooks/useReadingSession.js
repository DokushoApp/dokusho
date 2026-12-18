import {useEffect} from 'react';
import {useSetAtom, useStore} from 'jotai';
import {invoke} from '@tauri-apps/api/core';
import {recording, sessionsAtom, showSessionAtom} from '@/store/sessions.js';
import {sameManga} from '@/lib/sameManga.js';
import {BREAK_MS, finish, newSession, reach, spend} from '@/lib/sessions.js';

// recording.current, the session being recorded, outlives the reader: reading the same series again goes on with it,
// opening another series in the reader starts a new one. {session, events (not saved yet), since (last turn or
// scroll), chapterId, saving}. Removing it in History sets it to null; the reader then starts a new one.
let live = null;

const log = (kind, value = null, at = Date.now()) => live.events.push({at, kind, value});

/** Turns and scrolls: the time since the last one is reading, or a break when over 2 min. */
function act(now = Date.now()) {
  if (now - live.since < 1000) return; // scroll fires every frame; the time adds up at the next one
  if (now - live.since > BREAK_MS) { log('break_start', null, live.since); log('break_end', null, now); }
  live.session = spend(live.session, live.chapterId, live.since, now);
  live.since = now;
}

/**
 * Records History's session for the reader (lib/sessions.js, events in dokusho.db `reading_events`, local only):
 * reader open/close, chapter start/finish, page reached, breaks. Returns position(chapter, page) and finished(chapter)
 * for MangaReader's onPosition and onFinish.
 */
export default function useReadingSession(manga) {
  const store = useStore();
  const show = useSetAtom(showSessionAtom);

  // One save at a time, so a new session gets its id before anything else is saved for it.
  const save = () => {
    const rec = live, events = rec.events.splice(0);
    rec.saving = rec.saving.catch(err => console.error('session', err)).then(async () => {
      rec.session = {...rec.session, id: await invoke('session_put', {session: rec.session})};
      if (events.length) await invoke('session_events_add', {sessionId: rec.session.id, events});
      show(rec.session);
    });
  };

  useEffect(() => {
    if (!manga) return;
    const now = Date.now();
    live = recording.current;
    if (!live || !sameManga(live.session.manga, manga)) {
      const newest = store.get(sessionsAtom)[0];
      live = recording.current = {session: newest && sameManga(newest.manga, manga) ? newest : newSession(manga, now), events: [], chapterId: null, saving: Promise.resolve()};
    }
    live.since = now;
    log('reader_open');
    const onActivity = () => act();
    const kinds = ['scroll', 'wheel', 'keydown', 'pointerdown'];
    kinds.forEach(k => window.addEventListener(k, onActivity, {capture: true, passive: true}));
    return () => {
      kinds.forEach(k => window.removeEventListener(k, onActivity, {capture: true}));
      const end = Date.now();
      // The time since the last turn counts if it's short; a longer one is the reader left open, not a break.
      if (end - live.since <= BREAK_MS) live.session = spend(live.session, live.chapterId, live.since, end);
      log('reader_close');
      save();
    };
  }, [manga?.source_id, manga?.id]);

  return {
    position: (chapter, page) => {
      act();
      if (chapter.id !== live.chapterId) {
        live.chapterId = chapter.id;
        log('chapter_start', {id: chapter.id, number: chapter.number ?? null});
      }
      live.session = reach(live.session, chapter, page);
      log('page', {id: chapter.id, number: chapter.number ?? null, page});
      save();
    },
    finished: (chapter) => {
      live.session = finish(live.session, chapter);
      log('chapter_finish', {id: chapter.id, number: chapter.number ?? null});
    },
  };
}
