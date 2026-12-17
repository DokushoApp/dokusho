import {readJson, writeJson} from "@/lib/jsonFile.js";
import {atom} from "jotai";
import {focusAtom} from "jotai-optics";
import {libraryLandingAtom, settingsAtom} from "@/store/settings.js";

const defaultLibrary = {
  manga: [],
  createdAt: Date.now(),
  updatedAt: Date.now()
}
const libraryAtom = atom(defaultLibrary);
const mangaListAtom = focusAtom(libraryAtom, optic=> optic.prop("manga"));
// Shelf shown in Library (a category id or "continue"); null follows the landing setting. Set by the sidebar too.
const libraryShelfAtom = atom(null);
const defaultCategoryAtom = focusAtom(settingsAtom, optic => optic.prop("default_category"));
/** The shelf Library shows right now: the chosen one, else the landing setting. */
const activeShelfAtom = atom(get => {
  const {show_continue, show_favourites} = get(settingsAtom);
  const shelf = get(libraryShelfAtom) ?? (get(libraryLandingAtom) === "continue" ? "continue" : null);
  const hidden = (shelf === "continue" && !show_continue) || (shelf === "favourites" && !show_favourites);
  return shelf && !hidden ? shelf : get(defaultCategoryAtom);
});

const initializeLibraryAtom = atom(null, async (get, set) => {
  const library = await readJson("library.json", defaultLibrary);
  // Imports made before the webview owned library.json were saved with `source`, not `source_id`.
  set(libraryAtom, {...library, manga: (library.manga ?? []).map(m => m.source_id ? m : {...m, source_id: m.source ?? "local"})});
});

const saveLibraryAtom = atom(null, (get) => writeJson("library.json", get(libraryAtom)));

export {libraryAtom, mangaListAtom, libraryShelfAtom, activeShelfAtom, initializeLibraryAtom, saveLibraryAtom};