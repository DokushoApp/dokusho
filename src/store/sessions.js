import {invoke} from "@tauri-apps/api/core";
import {atom} from "jotai";

// History's reading sessions (lib/sessions.js), the last one first. Saved in dokusho.db by hooks/useReadingSession.js.
export const sessionsAtom = atom([]);

/** The session being recorded (hooks/useReadingSession.js). Here so removing it also stops recording into it. */
export const recording = {current: null};

export const initializeSessionsAtom = atom(null, async (get, set) => {
  set(sessionsAtom, await invoke("sessions_all"));
});

/** A session just saved goes on top (it's the one that ended last). */
export const showSessionAtom = atom(null, (get, set, session) => {
  set(sessionsAtom, list => [session, ...list.filter(s => s.id !== session.id)]);
});

/** Removes sessions and their reading events. */
export const removeSessionsAtom = atom(null, async (get, set, ids) => {
  if (ids.includes(recording.current?.session.id)) recording.current = null;
  await invoke("sessions_remove", {ids});
  set(sessionsAtom, list => list.filter(s => !ids.includes(s.id)));
});
