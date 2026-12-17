import React, {useEffect, useMemo, useRef} from "react";
import {useNavigate} from "react-router";
import {Archive, FolderOpen, Plus, Search} from "lucide-react";
import {open} from '@tauri-apps/plugin-dialog';
import {invoke} from '@tauri-apps/api/core';
import {atom, useAtom, useAtomValue, useSetAtom} from "jotai";
import {moveTab, orderTabs} from "@/lib/tabOrder.js";
import {focusAtom} from "jotai-optics";

import {categoriesAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {activeShelfAtom, libraryAtom, libraryShelfAtom} from "@/store/library.js";
import {useMangaLibrary} from "@/hooks/useMangaLibrary.js";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import MangaCard from "@/components/base/MangaCard.jsx";
import ScreenHeader, {gridClass, Screen} from "@/components/base/ScreenHeader.jsx";
import ShelfChips from "@/components/base/ShelfChips.jsx";

const defaultCategoryAtom = focusAtom(settingsAtom, optic => optic.prop("default_category"));
const mangaAtom = focusAtom(libraryAtom, optic => optic.prop("manga"));
const CONTINUE = "continue";
const FAVOURITES = "favourites";
const queryAtom = atom(""); // survives leaving the screen, so Back finds the same search

function Library() {
  const navigate = useNavigate();
  const mangaList = useAtomValue(mangaAtom);
  const categories = useAtomValue(categoriesAtom);
  const [{library_tab_order: tabOrder = [], show_continue, show_favourites}, setSettings] = useAtom(settingsAtom);
  const saveSettings = useSetAtom(saveSettingsAtom);
  const defaultCategory = useAtomValue(defaultCategoryAtom);
  const {addMangaToLibrary} = useMangaLibrary();
  const [, setTab] = useAtom(libraryShelfAtom);
  const activeTab = useAtomValue(activeShelfAtom);
  const [query, setQuery] = useAtom(queryAtom);
  const searchRef = useRef(null);

  const importCategory = activeTab === CONTINUE || activeTab === FAVOURITES ? defaultCategory : activeTab;

  // ⌘K / Ctrl+K jumps to search
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const inProgress = useMemo(
    () => mangaList.filter(m => m.last_read).sort((a, b) => b.last_read.at.localeCompare(a.last_read.at)),
    [mangaList]
  );

  // Every chip can be dragged into place (ShelfChips). Continue and Favourites keep the places saved in
  // library_tab_order; shelves fill the rest in their own order, the one Settings → General shows (lib/tabOrder.js).
  const shelfIds = categories.map(c => c.id);
  const order = orderTabs([CONTINUE, FAVOURITES], shelfIds, tabOrder);
  const moveTab_ = (from, to) => {
    const next = moveTab(order, from, to, shelfIds);
    setSettings(s => ({...s, library_tab_order: next.order, categories: next.shelves.map(id => categories.find(c => c.id === id))}));
    setTimeout(() => saveSettings(), 0);
  };

  const byId = {
    [CONTINUE]: {id: CONTINUE, label: "Continue", count: inProgress.length},
    [FAVOURITES]: {id: FAVOURITES, label: "Favourites", count: mangaList.filter(m => m.favourite).length},
    ...Object.fromEntries(categories.map(c => [c.id, {id: c.id, label: c.name, count: mangaList.filter(m => m.category === c.id).length}])),
  };
  // Hidden tabs stay in `order`, so they keep their place when shown again.
  const tabs = order.filter(id => (id !== CONTINUE || show_continue) && (id !== FAVOURITES || show_favourites)).map(id => byId[id]);

  const shown = (activeTab === CONTINUE ? inProgress
    : activeTab === FAVOURITES ? mangaList.filter(m => m.favourite)
    : mangaList.filter(m => m.category === activeTab))
    .filter(m => !query || m.title.toLowerCase().includes(query.toLowerCase()));

  const importManga = async (kind) => {
    try {
      const selected = await open(kind === "cbz"
        ? {multiple: false, title: "Import a CBZ file", filters: [{name: "Comic Book Archive", extensions: ["cbz"]}]}
        : {directory: true, multiple: false, title: "Import a manga folder"});
      if (!selected) return;
      const path = selected.toString();
      const name = path.split(/[\\/]/).pop();
      const imported = await invoke(kind === "cbz" ? "import_manga_cbz" : "import_manga_folder", {path});
      const title = kind === "cbz" ? name.replace(/\.cbz$/i, "") : name;
      await addMangaToLibrary({...imported, title, source_id: "local"}, importCategory);
    } catch (err) {
      console.error("Import failed:", err);
    }
  };

  return (
    <Screen>
      <ScreenHeader
        title="Library"
        meta={`${mangaList.length} series${inProgress.length ? ` · ${inProgress.length} in progress` : ""}`}
      >
        <div className="relative w-56 @max-3xl:w-40">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim"/>
          <Input
            ref={searchRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search library"
            aria-label="Search library"
            className="pr-12 pl-9"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border px-1.5 py-0.5 text-[11px] text-dim @max-3xl:hidden">⌘K</kbd>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline"><Plus/>Import</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => importManga("folder")}><FolderOpen/>Folder of images</DropdownMenuItem>
            <DropdownMenuItem onClick={() => importManga("cbz")}><Archive/>CBZ file</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ScreenHeader>

      <ShelfChips label="Shelves" items={tabs} value={activeTab} onChange={setTab} onReorder={moveTab_}/>

      {shown.length > 0 ? (
        <div className={gridClass}>
          {shown.map(manga => <MangaCard key={`${manga.source_id}:${manga.id}`} manga={manga} isLibrary/>)}
        </div>
      ) : (
        <EmptyShelf
          query={query}
          libraryEmpty={mangaList.length === 0}
          continueTab={activeTab === CONTINUE}
          favouritesTab={activeTab === FAVOURITES}
          onBrowse={() => navigate("/browse")}
          onImport={() => importManga("folder")}
        />
      )}
    </Screen>
  );
}

function EmptyShelf({query, libraryEmpty, continueTab, favouritesTab, onBrowse, onImport}) {
  const [title, body] = query
    ? [`Nothing matches “${query}”`, "Try another title, or check the other shelves."]
    : libraryEmpty
      ? ["Your library is empty", "Find series in your sources, or import a folder or CBZ file from your computer."]
      : continueTab
        ? ["Nothing in progress", "Series you start reading show up here, most recent first."]
        : favouritesTab
          ? ["No favourites yet", "Open a series and press the heart to keep it here, whatever shelf it's on."]
          : ["This shelf is empty", "Right-click any cover to move it here."];
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{body}</p>
      {libraryEmpty && !query && (
        <div className="mt-2 flex gap-2">
          <Button onClick={onBrowse}>Browse sources</Button>
          <Button variant="outline" onClick={onImport}>Import a folder</Button>
        </div>
      )}
    </div>
  );
}

export default Library;
