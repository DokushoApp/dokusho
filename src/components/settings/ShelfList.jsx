import React, {useState} from "react";
import {useAtom, useAtomValue, useSetAtom} from "jotai";
import {closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors} from "@dnd-kit/core";
import {arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy} from "@dnd-kit/sortable";
import {restrictToVerticalAxis} from "@dnd-kit/modifiers";
import {GripVertical, Pencil, Plus, Trash2} from "lucide-react";

import {categoriesAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {libraryShelfAtom, mangaListAtom, saveLibraryAtom} from "@/store/library";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useSettingMatch} from "@/components/settings/SettingRow.jsx";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";

const ROW = "group flex min-h-12 items-center gap-2 border-b py-1.5";
// Row actions stay in the tab order; they show on hover and on keyboard focus.
const ACTION = "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100";

const Shelf = ({shelf, count, isDefault, onRename, onDelete}) => {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(shelf.name);
  const {attributes, listeners, setNodeRef, transform, transition, isDragging} = useSortable({id: shelf.id});

  const finish = (save) => {
    if (save && name.trim() && name.trim() !== shelf.name) onRename(shelf.id, name.trim());
    else setName(shelf.name);
    setEditing(false);
  };

  return (
    <li ref={setNodeRef} className={`${ROW} bg-background ${isDragging ? "relative z-10" : ""}`}
        style={{transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined, transition}}>
      <Button variant="ghost" size="icon" className="cursor-grab text-dim active:cursor-grabbing" aria-label={`Move ${shelf.name}`} {...attributes} {...listeners}>
        <GripVertical/>
      </Button>
      {editing ? (
        <Input value={name} autoFocus aria-label={`Rename ${shelf.name}`} className="h-9 flex-1"
               onChange={e => setName(e.target.value)} onBlur={() => finish(true)}
               onKeyDown={e => { if (e.key === "Enter") finish(true); if (e.key === "Escape") finish(false); }}/>
      ) : (
        <button type="button" onClick={() => setEditing(true)} className="min-w-0 flex-1 truncate text-left text-sm font-bold">
          {shelf.name}
          {isDefault && <span className="ml-2 text-meta font-medium text-muted-foreground">Default</span>}
        </button>
      )}
      {!editing && <span className="text-meta tabular-nums text-dim">{count === 1 ? "1 series" : `${count} series`}</span>}
      {!editing && (
        <div className={`flex ${ACTION}`}>
          <Button variant="ghost" size="icon" onClick={() => setEditing(true)} aria-label={`Rename ${shelf.name}`}><Pencil/></Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(shelf)} disabled={isDefault}
                  className="hover:text-destructive" aria-label={isDefault ? `${shelf.name} is the default shelf and can't be deleted` : `Delete ${shelf.name}`}>
            <Trash2/>
          </Button>
        </div>
      )}
    </li>
  );
};

/** Shelves, edited in place: drag to reorder, click a name to rename, add at the end. */
const ShelfList = () => {
  const [shelves, setShelves] = useAtom(categoriesAtom);
  const {default_category: defaultId} = useAtomValue(settingsAtom);
  const [mangaList, setMangaList] = useAtom(mangaListAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [, saveLibrary] = useAtom(saveLibraryAtom);
  const setActiveShelf = useSetAtom(libraryShelfAtom);
  const [newName, setNewName] = useState("");
  const [pending, setPending] = useState(null); // shelf awaiting delete confirmation
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, {coordinateGetter: sortableKeyboardCoordinates}));

  const shown = useSettingMatch("Shelves reorder rename add delete shelf", ...shelves.map(s => s.name));
  const countOf = (id) => mangaList.filter(m => m.category === id).length;
  const defaultName = shelves.find(s => s.id === defaultId)?.name ?? "the default shelf";
  const commit = (next) => { setShelves(next); saveSettings(); };

  const onDragEnd = ({active, over}) => {
    if (!over || active.id === over.id) return;
    commit(arrayMove(shelves, shelves.findIndex(s => s.id === active.id), shelves.findIndex(s => s.id === over.id)));
  };

  const add = () => {
    const name = newName.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "shelf";
    const id = shelves.some(s => s.id === slug) ? `${slug}-${Date.now().toString(36)}` : slug;
    commit([...shelves, {id, name}]);
    setNewName("");
  };

  // A shelf's series move to the default shelf, so nothing drops out of the library.
  const remove = async (shelf) => {
    setPending(null);
    if (countOf(shelf.id)) {
      setMangaList(mangaList.map(m => m.category === shelf.id ? {...m, category: defaultId, updated_at: new Date().toISOString()} : m));
      await saveLibrary();
    }
    setActiveShelf(current => current === shelf.id ? null : current);
    commit(shelves.filter(s => s.id !== shelf.id));
  };

  if (!shown) return null;
  return (
    <div data-setting>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis]}>
        <SortableContext items={shelves.map(s => s.id)} strategy={verticalListSortingStrategy}>
          <ul aria-label="Shelves">
            {shelves.map(shelf => (
              <Shelf key={shelf.id} shelf={shelf} count={countOf(shelf.id)} isDefault={shelf.id === defaultId}
                     onRename={(id, name) => commit(shelves.map(s => s.id === id ? {...s, name} : s))}
                     onDelete={(s) => countOf(s.id) ? setPending(s) : remove(s)}/>
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <form className="flex gap-2 pt-3" onSubmit={e => { e.preventDefault(); add(); }}>
        <Input placeholder="New shelf name" aria-label="New shelf name" value={newName} onChange={e => setNewName(e.target.value)}/>
        <Button type="submit" variant="outline" disabled={!newName.trim()}><Plus/>Add shelf</Button>
      </form>

      <Dialog open={!!pending} onOpenChange={open => !open && setPending(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {pending?.name}?</DialogTitle>
            <DialogDescription>
              Its {pending && countOf(pending.id)} series move to {defaultName}. Nothing is removed from your library.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => remove(pending)}>Delete shelf</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ShelfList;
