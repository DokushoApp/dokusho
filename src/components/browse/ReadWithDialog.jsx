import React, {useEffect, useRef, useState} from "react";
import {useNavigate} from "react-router";
import {useAtomValue} from "jotai";
import {ArrowRight, Search} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Skeleton} from "@/components/ui/skeleton";
import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Thumb} from "@/components/details/MigrateDialog.jsx";
import {extensionsAtom} from "@/store/extensions.js";
import {findInSources} from "@/lib/otherSources.js";

/**
 * "Search another title" (DESIGN.md → Explore → Info page): find a database series in the installed sources by any
 * of its titles, or by one typed here; picking one adds that copy to the library. `onPick(series)`.
 */
const ReadWithDialog = ({open, onOpenChange, item, onPick}) => {
  const navigate = useNavigate();
  const sources = useAtomValue(extensionsAtom);
  const [query, setQuery] = useState(item.title);
  const [results, setResults] = useState(null); // null while searching
  const latest = useRef(0);

  // Every source tries each of the titles (findInSources); a typed title is searched as it is.
  const search = async (titles) => {
    const id = ++latest.current;
    setResults(null);
    const found = await findInSources(sources, titles);
    if (id === latest.current) setResults(found);
  };
  useEffect(() => {
    if (!open || !sources.length) return;
    setQuery(item.title);
    search([item.title, ...(item.altTitles ?? [])]);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[80vh] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Find it in your sources</DialogTitle>
          <DialogDescription>Pick the copy of {item.title} to add to your library. Dokusho remembers it for next time.</DialogDescription>
        </DialogHeader>
        {sources.length === 0 ? (
          <div className="flex flex-col items-start gap-3 py-4">
            <p className="text-sm text-muted-foreground">No sources are installed yet. Sources bring in the chapters; install one from a repo.</p>
            <Button onClick={() => { onOpenChange(false); navigate('/settings', {state: {tab: 'sources'}}); }}>Add a source</Button>
          </div>
        ) : (
          <>
            <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (query.trim()) search([query.trim()]); }}>
              <Input value={query} onChange={e => setQuery(e.target.value)} aria-label="Title to search for" className="flex-1"/>
              <Button type="submit" variant="outline"><Search/>Search</Button>
            </form>
            <div className="-mx-6 min-h-40 overflow-y-auto px-6">
              {results === null ? (
                <div aria-label={`Searching ${sources.length} sources`} className="flex flex-col">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="flex items-center gap-3 border-b py-2.5">
                      <Skeleton className="h-15 w-10 rounded-[4px]"/>
                      <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-48"/><Skeleton className="h-3 w-24"/></div>
                    </div>
                  ))}
                </div>
              ) : results.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">Not found in your {sources.length} {sources.length === 1 ? 'source' : 'sources'}. Try a shorter or alternative title.</p>
              ) : (
                <ul>
                  {results.map(m => (
                    <li key={`${m.source_id}:${m.id}`}>
                      <button type="button" onClick={() => onPick(m)}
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
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReadWithDialog;
