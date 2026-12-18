import { atom } from 'jotai';
import {readJson, writeJson} from "@/lib/jsonFile.js";
import {focusAtom} from "jotai-optics";
import {DEFAULT_REPO} from "@/lib/sources";
import {migrateThemes} from "@/lib/themes.js";


// Default settings values
export const defaultSettings = {
  theme: 'system', // mode: "system" | "dark" | "light"
  theme_id: 'lacquer', // an id from lib/themes.js BUILT_IN or custom_themes; each has a dark and a light version
  custom_themes: [],
  sidebar_collapsed: false,
  frosted_glass: true, // macOS: the desktop shows through the window, blurred (tauri.conf windowEffects)
  default_category: "HjFCo9Zlih",
  selected_category_tab: "reading",
  manga_card_size: "default", // "small" | "default" | "large" (older versions saved "medium")
  library_landing: "shelf", // "shelf" | "continue"
  show_continue: true, // Library's Continue tab
  show_favourites: true, // Library's Favourites tab
  library_tab_order: [], // Library tab ids in the order the user placed them (lib/tabOrder.js); shelves follow `categories`
  categories:[
    {id: "HjFCo9Zlih", name: "Picked Up"},
    {id: "M6wEcKUjJO", name: "Reading"},
    {id: "NOQI3t7Xuo", name: "On Hold"},
    {id: "LmGttS3i8c", name: "Completed"},
    {id: "ut8dw483Cj", name: "Dropped"}
  ],
  reading_mode:"left-to-right",
  reading_page_layout:"one-page",
  reader_zoom:1.0,
  reader_fit:"height", // "height" = whole page in view | "width" = page fills the width
  reader_strip_divider: "half", // between chapters in webtoon and vertical: "label" | "half" | "full" | "none"
  reader_paged_divider: "page", // between chapters in the paged modes: "label" | "page" | "none"
  // Per series ("<source_id>:<id>"): reader choices made in the reader, plus the detected mode.
  series_reader: {},
  extension_repos: [DEFAULT_REPO],
  show_nsfw: false,
  // Repos other than the official one are used only while this is on (Settings → Repos).
  community_sources: false,
  // Reader options (Settings → Reader and Advanced), the same for every series.
  reader_auto_detect: true,
  reader_background: "theme", // "theme" | "black" | "white"
  reader_dim: 0, // 0–0.6, how much darker pages are drawn
  reader_click_turn: true, // false: clicks only show or hide the controls
  reader_preload: 2, // pages loaded ahead in paged modes
  reader_padding: 0, // px of space around pages in paged modes (key from older versions)
  reader_chrome_delay: 2000, // ms the reader's bars stay after the pointer stops
  webtoon_width: "720", // "600" | "720" | "960" | "full"
  webtoon_gap: false,
  // What each History row shows (Settings → History)
  history_show_chapters: true, // "Ch 18 → 25 · 8 chapters"
  history_show_time: true, // "42 min read", breaks not counted
  history_show_when: true, // the time it ended
  history_show_stopped: true, // "Stopped at ch 25, p 12"
  // Downloads may take this many GB; past it new chapters wait (0 = no limit). Sent to downloads.rs by Base.
  download_limit_gb: 0,
  download_delete_read: false, // a downloaded chapter is deleted when it's marked read
};


export const settingsAtom = atom(defaultSettings);
export const showNsfwAtom = focusAtom(settingsAtom, optic => optic.prop("show_nsfw"));
export const categoriesAtom = focusAtom(settingsAtom, optic => optic.prop("categories"));
export const readingModeAtom = focusAtom(settingsAtom, optic => optic.prop("reading_mode"));
export const readerPageLayoutAtom = focusAtom(settingsAtom, optic => optic.prop("reading_page_layout"));
export const readerZoomAtom = focusAtom(settingsAtom, optic => optic.prop("reader_zoom"));
export const readerFitAtom = focusAtom(settingsAtom, optic => optic.prop("reader_fit"));
export const readerStripDividerAtom = focusAtom(settingsAtom, optic => optic.prop("reader_strip_divider"));
export const readerPagedDividerAtom = focusAtom(settingsAtom, optic => optic.prop("reader_paged_divider"));
export const seriesReaderAtom = focusAtom(settingsAtom, optic => optic.prop("series_reader"));
export const communitySourcesAtom = focusAtom(settingsAtom, optic => optic.prop("community_sources"));
/** Repos in use: all of them with community sources on, else only the official one. */
export const activeReposAtom = atom(get => {
  const s = get(settingsAtom);
  return s.community_sources ? s.extension_repos : s.extension_repos.filter(r => r === DEFAULT_REPO);
});
export const libraryLandingAtom = focusAtom(settingsAtom, optic => optic.prop("library_landing"));
export const extensionReposAtom = focusAtom(settingsAtom, optic => optic.prop("extension_repos"));



/** Fill in missing settings. Before the community switch existed, a custom repo meant it was in use. */
const withDefaults = (settings) => ({
  ...defaultSettings,
  ...settings,
  ...migrateThemes(settings),
  community_sources: settings.community_sources ?? (settings.extension_repos ?? []).some(r => r !== DEFAULT_REPO),
});

export const initializeSettingsAtom = atom(null, async (get, set) => {
  set(settingsAtom, withDefaults(await readJson("settings.json", defaultSettings)));
});

export const saveSettingsAtom = atom(null, async (get) => {
  try {
    await writeJson("settings.json", get(settingsAtom));
    return true;
  } catch (error) {
    console.error('Failed to save settings:', error);
    return false;
  }
});
