import React, {useState} from 'react';
import {useAtomValue, useSetAtom} from 'jotai';
import {ArrowUp, Ban, Plus} from 'lucide-react';
import {Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle} from '@/components/ui/sheet';
import {Button} from '@/components/ui/button';
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip';
import {exploreAtom, updateExploreAtom} from '@/store/explore.js';
import {cn} from '@/lib/utils';

const SHOWN = 40;

/** One edit button: on = soft accent; clicking it again takes the edit back. */
const Edit = ({on, label, onClick, children}) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon" aria-label={label} aria-pressed={on} onClick={onClick}
              className={cn('size-7 text-muted-foreground', on && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground')}>
        {children}
      </Button>
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

/**
 * The taste behind "For you" (board C's list, as a sheet): tags by learned weight, each with Boost (counts as your top
 * tag) and Mute (series with it leave For you). Your edits always win. Also: boost a tag you never read, hidden series.
 */
const TasteSheet = ({open, onOpenChange, taste}) => {
  const edits = useAtomValue(exploreAtom);
  const update = useSetAtom(updateExploreAtom);
  const [adding, setAdding] = useState('');

  const top = Math.max(1, ...[...taste.tags.values()].map(t => t.weight));
  const listed = [...taste.tags.values()].filter(t => t.weight > 0).sort((a, b) => b.weight - a.weight).slice(0, SHOWN);
  const muted = Object.entries(edits.tags).filter(([, e]) => e === 'mute').map(([name]) => ({name, weight: 0}));
  const editOf = (name) => Object.entries(edits.tags).find(([k]) => k.toLowerCase() === name.toLowerCase());
  const toggle = (name, kind) => update(e => {
    const tags = Object.fromEntries(Object.entries(e.tags).filter(([k]) => k.toLowerCase() !== name.toLowerCase()));
    if (editOf(name)?.[1] !== kind) tags[name] = kind;
    return {...e, tags};
  });
  const add = (e) => {
    e.preventDefault();
    const name = adding.trim();
    if (name && editOf(name)?.[1] !== 'boost') toggle(name, 'boost');
    setAdding('');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col gap-0 sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>Your taste</SheetTitle>
          <SheetDescription>
            {taste.count ? `Learned from ${taste.count} series you read, kept or opened.` : 'Dokusho learns from what you read, keep and open. Boost a few tags to start.'} Your changes always win.
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-6">
          <form onSubmit={add} className="relative">
            <Plus aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"/>
            <input value={adding} onChange={e => setAdding(e.target.value)} aria-label="Boost a tag" placeholder="Boost a tag…"
                   className="h-9 w-full rounded-full border border-transparent bg-muted pr-4 pl-9 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30"/>
          </form>
          {[['Learned', listed], ['Muted', muted]].map(([title, list]) => list.length > 0 && (
            <section key={title} aria-label={title} className="flex flex-col">
              <h3 className="mb-1 flex justify-between px-2 text-xs font-bold text-dim">
                {title}{title === 'Learned' && <span className="font-medium">weight</span>}
              </h3>
              <ul className="flex flex-col">
                {list.map(t => {
                  const edit = editOf(t.name)?.[1];
                  return (
                    <li key={t.name} className="flex h-10 items-center gap-1 rounded-md px-2 text-sm transition-colors hover:bg-muted/60">
                      <span className={cn('min-w-0 flex-1 truncate', edit === 'mute' && 'text-muted-foreground line-through')}>{t.name}</span>
                      {edit !== 'mute' && <span className="mr-1 w-8 text-right text-meta tabular-nums text-dim">{Math.round(t.weight / top * 100)}</span>}
                      <Edit on={edit === 'boost'} label={edit === 'boost' ? `Stop boosting ${t.name}` : `Boost ${t.name}`} onClick={() => toggle(t.name, 'boost')}><ArrowUp/></Edit>
                      <Edit on={edit === 'mute'} label={edit === 'mute' ? `Unmute ${t.name}` : `Mute ${t.name}`} onClick={() => toggle(t.name, 'mute')}><Ban/></Edit>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {listed.length === 0 && muted.length === 0 && (
            <p className="text-sm text-muted-foreground">No tags yet. They appear as Dokusho sees the series pages of what you read.</p>
          )}
          {edits.hidden.length > 0 && (
            <div className="flex items-center justify-between gap-2 border-t pt-4 text-sm">
              <span className="text-muted-foreground">{edits.hidden.length} hidden series</span>
              <Button variant="ghost" size="sm" className="rounded-full" onClick={() => update(e => ({...e, hidden: []}))}>Show again</Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default TasteSheet;
