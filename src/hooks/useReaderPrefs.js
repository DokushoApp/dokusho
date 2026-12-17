import {useAtom, useAtomValue, useSetAtom} from 'jotai';
import {readerFitAtom, readerPageLayoutAtom, readerZoomAtom, readingModeAtom, saveSettingsAtom, seriesReaderAtom, settingsAtom} from '@/store/settings.js';
import {seriesKey} from '@/store/reads.js';
export {seriesKey};

// Field names are the global settings' names, so a series entry reads like settings.json.
const FIELDS = {mode: 'reading_mode', layout: 'reading_page_layout', fit: 'reader_fit', zoom: 'reader_zoom'};

const useSave = () => {
  const saveSettings = useSetAtom(saveSettingsAtom);
  return () => setTimeout(() => saveSettings(), 0);
};

/** The reader defaults from Settings → Reader: {mode, layout, fit, zoom, set(field, value)}. */
export function useGlobalReaderPrefs() {
  const save = useSave();
  const atoms = {mode: useAtom(readingModeAtom), layout: useAtom(readerPageLayoutAtom), fit: useAtom(readerFitAtom), zoom: useAtom(readerZoomAtom)};
  return {
    mode: atoms.mode[0], layout: atoms.layout[0], fit: atoms.fit[0], zoom: atoms.zoom[0],
    set: (field, value) => { atoms[field][1](value); save(); },
  };
}


/**
 * One series' reader prefs: its own choices, else the detected mode, else the defaults.
 * `set` writes to this series only; `reset` drops its choices (the detected mode stays).
 */
export function useSeriesReaderPrefs(manga) {
  const defaults = useGlobalReaderPrefs();
  const [all, setAll] = useAtom(seriesReaderAtom);
  const autoDetect = useAtomValue(settingsAtom).reader_auto_detect !== false; // Settings → Advanced
  const save = useSave();
  const key = seriesKey(manga);
  const entry = all?.[key] ?? {};
  const write = (next) => { setAll({...all, [key]: next}); save(); };
  const detected = autoDetect && entry.detected_mode && entry.detected_mode !== 'default' ? entry.detected_mode : null;

  return {
    mode: entry[FIELDS.mode] ?? detected ?? defaults.mode,
    layout: entry[FIELDS.layout] ?? defaults.layout,
    fit: entry[FIELDS.fit] ?? defaults.fit,
    zoom: entry[FIELDS.zoom] ?? defaults.zoom,
    set: (field, value) => write({...entry, [FIELDS[field]]: value}),
    custom: Object.values(FIELDS).some(f => entry[f] !== undefined),
    reset: () => write(entry.detected_mode ? {detected_mode: entry.detected_mode, detected_by: entry.detected_by} : {}),
    /** True once this series has a mode of its own or a finished detection ("default" = no signal found). */
    known: !autoDetect || entry[FIELDS.mode] !== undefined || entry.detected_mode !== undefined,
    detected, detectedBy: entry.detected_by,
    setDetected: ({mode, reason} = {}) => write({...entry, detected_mode: mode ?? 'default', detected_by: reason ?? null}),
  };
}
