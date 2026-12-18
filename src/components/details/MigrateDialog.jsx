import React, {useEffect, useRef, useState} from "react";
import {useNavigate} from "react-router";
import {useAtomValue} from "jotai";
import {ArrowRight, ChevronLeft, Search} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Skeleton} from "@/components/ui/skeleton";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {extensionsAtom} from "@/store/extensions.js";
import {imageUrl} from "@/lib/sources";
import {cachedSource} from "@/lib/queryClient.js";
import {findInSources} from "@/lib/otherSources.js";
import {chapterRows} from "@/lib/chapters.js";
import useMigrate from "@/hooks/useMigrate.js";

/** "140 chapters, up to Ch. 140" for one side of the comparison. */
const summary = (rows) => {
  const top = Math.max(...rows.map(r => r.chapter.number ?? -Infinity));
  return `${rows.length} ${rows.length === 1 ? 'chapter' : 'chapters'}${Number.isFinite(top) ? `, up to Ch. ${top}` : ''}`;
};

export const Thumb = ({m}) => (
  <div className="aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
    {m.cover && <img src={imageUrl(m.source_id, m.cover)} alt="" loading="lazy" className="size-full object-cover"
                     onError={e => { e.currentTarget.style.visibility = 'hidden'; }}/>}
  </div>
);

/**
 * Move a series to another installed source (DESIGN.md → Manga details → Migrate). Step 1 searches the other
 * sources by title (editable); step 2 compares chapters and read marks, then migrates or just opens the match.
 * `rows` = this series' chapter rows, `read` = its read keys.
 */
const MigrateDialog = ({open, onOpenChange, manga, sourceName, rows, read, inLibrary}) => {
  const navigate = useNavigate();
  const migrate = useMigrate();
  const sources = useAtomValue(extensionsAtom).filter(s => s.id !== manga.source_id);
  const [query, setQuery] = useState(manga.title);
  const [results, setResults] = useState(null); // null while searching
  const [picked, setPicked] = useState(null);
  const [target, setTarget] = useState(null); // {loading} | {chapters} | {error}
  const [busy, setBusy] = useState(false);
  const latest = useRef(0); // only the newest search or pick may land

  const search = (q) => {
    const id = ++latest.current;
    setResults(null);
    findInSources(sources, q).then(r => id === latest.current && setResults(r));
  };
  useEffect(() => {
    if (!open) return;
    setQuery(manga.title);
    setPicked(null);
    if (sources.length) search(manga.title);
  }, [open]);

  const pick = (m) => {
    const id = ++latest.current;
    setPicked(m);
    setTarget({loading: true});
    cachedSource(m.source_id, 'getChapters', m.id)
      .then(chapters => id === latest.current && setTarget({chapters: chapters || []}))
      .catch(err => id === latest.current && setTarget({error: String(err)}));
  };
  const go = (m) => { onOpenChange(false); navigate('/manga', {state: {manga: m}, replace: true}); };
  const confirm = async () => {
    setBusy(true);
    try {
      await migrate(manga, picked, target.chapters);
      go(picked);
    } finally {
      setBusy(false);
    }
  };

  const targetRows = target?.chapters ? chapterRows(target.chapters.filter(c => !c.externalUrl)) : [];
  const targetKeys = new Set(targetRows.map(r => r.key));
  const readHere = rows.filter(r => read.has(r.key));
  const readThere = readHere.filter(r => targetKeys.has(r.key)).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[80vh] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{picked ? `Migrate to ${picked.sourceName}` : 'Migrate to another source'}</DialogTitle>
          <DialogDescription>
            {picked
              ? 'Compare before moving. Your shelf, favourite and read chapters come along.'
              : `Find ${manga.title} in your other sources, then move it there or just open it.`}
          </DialogDescription>
        </DialogHeader>

        {sources.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">No other sources are installed. Add one in Settings → Sources.</p>
        ) : !picked ? (
          <>
            <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (query.trim()) search(query.trim()); }}>
              <Input value={query} onChange={e => setQuery(e.target.value)} aria-label="Title to search for" className="flex-1"/>
              <Button type="submit" variant="outline"><Search/>Search</Button>
            </form>
            <div className="-mx-6 min-h-40 overflow-y-auto px-6">
              {results === null ? (
                <div aria-label={`Searching ${sources.length} sources`} className="flex flex-col">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="flex items-center gap-3 border-b py-2.5">
                      <Skeleton className="h-15 w-10 rounded-md"/>
                      <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-48"/><Skeleton className="h-3 w-24"/></div>
                    </div>
                  ))}
                </div>
              ) : results.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">Not found in your {sources.length} other {sources.length === 1 ? 'source' : 'sources'}. Try a shorter or alternative title.</p>
              ) : (
                <ul>
                  {results.map(m => (
                    <li key={`${m.source_id}:${m.id}`}>
                      <button type="button" onClick={() => pick(m)}
                              className="flex w-full items-center gap-3 border-b py-2.5 text-left transition-colors hover:bg-accent/50">
                        <Thumb m={m}/>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate text-sm font-bold">{m.title}</span>
                          <span className="truncate text-meta text-muted-foreground">{m.sourceName}{m.exact ? ' · same title' : ''}</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-dim"/>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setPicked(null)}
                    className="-ml-1 flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
              <ChevronLeft className="size-4"/>Other results
            </button>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="flex min-w-0 items-center gap-3 rounded-lg border p-3">
                <Thumb m={manga}/>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-bold">{sourceName}</span>
                  <span className="text-meta text-muted-foreground">{summary(rows)}</span>
                </span>
              </div>
              <ArrowRight className="size-4 text-dim"/>
              <div className="flex min-w-0 items-center gap-3 rounded-lg border border-shu/50 p-3">
                <Thumb m={picked}/>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-bold">{picked.sourceName}</span>
                  <span className="text-meta text-muted-foreground">
                    {target.loading ? 'Loading chapters…' : target.error ? 'Chapters didn’t load' : summary(targetRows)}
                  </span>
                </span>
              </div>
            </div>
            {!target.loading && (
              <p className="text-sm text-muted-foreground">
                {target.error ? target.error
                  : readHere.length ? `${readThere} of your ${readHere.length} read chapters are in ${picked.sourceName}.`
                  : 'You haven’t read any chapters of this series yet.'}
                {!inLibrary && !target.error && ' It isn’t in your library: only read chapters move.'}
              </p>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => go(picked)}>Just open it</Button>
              <Button onClick={confirm} disabled={busy || !target.chapters}>{busy ? 'Migrating…' : 'Migrate'}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default MigrateDialog;
