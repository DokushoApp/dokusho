import {exists, readTextFile, writeTextFile} from "@tauri-apps/plugin-fs";
import {BaseDirectory} from "@tauri-apps/api/path";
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
const activeShelfAtom = atom(get => get(libraryShelfAtom) ?? (get(libraryLandingAtom) === "continue" ? "continue" : get(defaultCategoryAtom)));

const initializeLibraryAtom = atom(null, async (get, set) => {
  const fileExists = await exists("library.json", {
    baseDir: BaseDirectory.AppData,
  });

  if (!fileExists) {
    await writeTextFile("library.json", JSON.stringify(defaultLibrary), {
      baseDir: BaseDirectory.AppData,
    });
    set(libraryAtom, defaultLibrary);
  } else {
    const libraryFile = await readTextFile("library.json", {
      baseDir: BaseDirectory.AppData,
    })
    const library = JSON.parse(libraryFile);
    set(libraryAtom, library);
  }
})

const loadLibraryAtom = atom(null, async (get, set) => {
  const libraryData = await readTextFile("library.json", {
    baseDir: BaseDirectory.AppData,
  })
  set(libraryAtom, JSON.parse(libraryData))
})

const saveLibraryAtom = atom(null, async (get, set) => {
  await writeTextFile("library.json", JSON.stringify(get(libraryAtom)), {
    baseDir: BaseDirectory.AppData,
  });
})

export {libraryAtom, mangaListAtom, libraryShelfAtom, activeShelfAtom, initializeLibraryAtom,loadLibraryAtom, saveLibraryAtom};