import React, {useEffect, useMemo, useRef} from "react";
import {useNavigate} from "react-router";
import {Archive, FolderOpen, Plus, Search} from "lucide-react";
import {open} from '@tauri-apps/plugin-dialog';
import {invoke} from '@tauri-apps/api/core';
import {atom, useAtom, useAtomValue} from "jotai";
import {focusAtom} from "jotai-optics";

import {categoriesAtom, settingsAtom} from "@/store/settings";
import {activeShelfAtom, libraryAtom, libraryShelfAtom, loadLibraryAtom} from "@/store/library.js";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import MangaCard from "@/components/base/MangaCard.jsx";
import ScreenHeader, {gridClass, Screen} from "@/components/base/ScreenHeader.jsx";
import UnderlineTabs from "@/components/base/UnderlineTabs.jsx";

const defaultCategoryAtom = focusAtom(settingsAtom, optic => optic.prop("default_category"));
const mangaAtom = focusAtom(libraryAtom, optic => optic.prop("manga"));
const CONTINUE = "continue";
const queryAtom = atom(""); // survives leaving the screen, so Back finds the same search

function Library() {
  const navigate = useNavigate();
  const mangaList = useAtomValue(mangaAtom);
  const categories = useAtomValue(categoriesAtom);
  const defaultCategory = useAtomValue(defaultCategoryAtom);
  const [, loadLibrary] = useAtom(loadLibraryAtom);
  const [, setTab] = useAtom(libraryShelfAtom);
  const activeTab = useAtomValue(activeShelfAtom);
  const [query, setQuery] = useAtom(queryAtom);
  const searchRef = useRef(null);

  const importCategory = activeTab === CONTINUE ? defaultCategory : activeTab;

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

  const tabs = [
    {id: CONTINUE, label: "Continue", count: inProgress.length},
    ...categories.map(c => ({id: c.id, label: c.name, count: mangaList.filter(m => m.category === c.id).length})),
  ];

  const shown = (activeTab === CONTINUE ? inProgress : mangaList.filter(m => m.category === activeTab))
    .filter(m => !query || m.title.toLowerCase().includes(query.toLowerCase()));

  const importManga = async (kind) => {
    try {
      const selected = await open(kind === "cbz"
        ? {multiple: false, title: "Import a CBZ file", filters: [{name: "Comic Book Archive", extensions: ["cbz"]}]}
        : {directory: true, multiple: false, title: "Import a manga folder"});
      if (!selected) return;
      const path = selected.toString();
      const name = path.split(/[\\/]/).pop();
      const mangaInput = {title: kind === "cbz" ? name.replace(/\.cbz$/i, "") : name, path, category: importCategory};
      await invoke(kind === "cbz" ? "import_manga_cbz" : "import_manga_folder", {mangaInput});
      await loadLibrary();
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
        <div className="relative w-56 max-sm:w-40">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim"/>
          <Input
            ref={searchRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search library"
            aria-label="Search library"
            className="pr-12 pl-9"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border px-1.5 py-0.5 text-[11px] text-dim max-sm:hidden">⌘K</kbd>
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

      <UnderlineTabs label="Shelves" items={tabs} value={activeTab} onChange={setTab}/>

      {shown.length > 0 ? (
        <div className={gridClass}>
          {shown.map(manga => <MangaCard key={`${manga.source_id}:${manga.id}`} manga={manga} isLibrary/>)}
        </div>
      ) : (
        <EmptyShelf
          query={query}
          libraryEmpty={mangaList.length === 0}
          continueTab={activeTab === CONTINUE}
          onBrowse={() => navigate("/browse")}
          onImport={() => importManga("folder")}
        />
      )}
    </Screen>
  );
}

function EmptyShelf({query, libraryEmpty, continueTab, onBrowse, onImport}) {
  const [title, body] = query
    ? [`Nothing matches “${query}”`, "Try another title, or check the other shelves."]
    : libraryEmpty
      ? ["Your library is empty", "Find series in your sources, or import a folder or CBZ file from your computer."]
      : continueTab
        ? ["Nothing in progress", "Series you start reading show up here, most recent first."]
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
