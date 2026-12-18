import React, {useEffect, useRef, useState} from 'react';
import {atom, useAtom, useAtomValue, useSetAtom} from 'jotai';
import {Cloud, HardDrive, Layers, Plus} from 'lucide-react';

import {BUILT_IN_LENSES, exploreAtom, linkOf, updateExploreAtom} from '@/store/explore.js';
import {mangaListAtom} from '@/store/library.js';
import {extensionsAtom} from '@/store/extensions.js';
import {downloadsAtom, downloadKey} from '@/store/downloads.js';
import {checkWhereAtom, foundIn, libraryMatches, whereAtom, whereKey} from '@/store/where.js';
import {cn} from '@/lib/utils';
import {seriesKey} from '@/store/reads.js';
import {Button} from '@/components/ui/button';
import {Skeleton} from '@/components/ui/skeleton';
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip';
import QueryBar, {commit} from '@/components/browse/QueryBar.jsx';
import TasteSheet from '@/components/browse/TasteSheet.jsx';
import MangaCard from '@/components/base/MangaCard';
import ScreenHeader, {useGridClass, Screen} from '@/components/base/ScreenHeader.jsx';
import UnderlineTabs from '@/components/base/UnderlineTabs.jsx';
import useExplore from '@/hooks/useExplore';
import {logEvent} from '@/lib/events.js';
import {describe, terms} from '@/lib/query.js';
import {DATABASES} from '@/lib/opendata/index.js';

// Survive leaving the screen, so Back finds the same lens and query.
const lensAtom = atom('for-you');
const chipsAtom = atom(terms(BUILT_IN_LENSES[0].query));
const draftAtom = atom('');
const NEW = {id: 'new', label: 'New lens', query: ''};
const readableAtom = atom('all'); // 'all' | 'sources' | 'local'
const READABLE = [
  {id: 'all', label: 'Everything', Icon: Layers},
  {id: 'sources', label: 'In your sources', Icon: Cloud},
  {id: 'local', label: 'On this computer', Icon: HardDrive},
];

/** Three icons: show every series, only those your sources carry, or only those on this computer (imported or downloaded). */
const ReadableToggle = ({value, onChange}) => (
  <div role="group" aria-label="Show series" className="mb-2 flex shrink-0 rounded-full bg-muted p-0.5">
    {READABLE.map(({id, label, Icon}) => (
      <Tooltip key={id}>
        <TooltipTrigger asChild>
          <button type="button" aria-label={label} aria-pressed={value === id} onClick={() => onChange(id)}
                  className={cn('flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground',
                    value === id && 'bg-primary text-primary-foreground hover:text-primary-foreground')}>
            <Icon className="size-4"/>
          </button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    ))}
  </div>
);

/**
 * Explore (DESIGN.md → Design decisions: B "the query is the algorithm" + C's tag list). Every view is a lens: a
 * saved query whose filters show as chips, "For you" included, so its rules are there to read and change.
 * Series come from the open manga databases (one, or all merged), never from the installed sources.
 */
function Browse() {
  const gridClass = useGridClass();
  const edits = useAtomValue(exploreAtom);
  const update = useSetAtom(updateExploreAtom);
  const [lensId, setLensId] = useAtom(lensAtom);
  const [chips, setChips] = useAtom(chipsAtom);
  const [draft, setDraft] = useAtom(draftAtom);
  const [tasteOpen, setTasteOpen] = useState(false);
  const [naming, setNaming] = useState(null); // lens name being typed, or null
  const input = useRef(null);
  const [readable, setReadable] = useAtom(readableAtom);
  const library = useAtomValue(mangaListAtom);
  const downloads = useAtomValue(downloadsAtom).done;
  const where = useAtomValue(whereAtom);
  const checkWhere = useSetAtom(checkWhereAtom);
  const hasSources = useAtomValue(extensionsAtom).length > 0;

  const lenses = [...BUILT_IN_LENSES, ...edits.lenses];
  const lens = lenses.find(l => l.id === lensId) ?? (lensId === NEW.id ? NEW : BUILT_IN_LENSES[0]);
  const query = [...chips, draft.trim()].filter(Boolean).join(' ');
  const edited = query !== lens.query;
  const {items: all, sort, words, sources, taste, loading, error, failed, hasNext, loadMore, retry} = useExplore(query);
  // Where each series can be read: library copies and picks are known at once; sources are searched card by card.
  const downloaded = (e) => [...downloads.keys()].some(k => k.startsWith(downloadKey(e.source_id, e.id, '')));
  const readableHere = (m) => {
    const owned = libraryMatches(library, m);
    if (readable === 'local') return owned.some(e => e.source_id === 'local' || downloaded(e));
    const linked = linkOf(edits.links, m);
    return owned.some(e => e.source_id !== 'local') || Boolean(linked) || foundIn(where[whereKey(m)]).length > 0;
  };
  const items = readable === 'all' ? all : all.filter(readableHere);
  const unchecked = readable === 'sources' && hasSources ? all.filter(m => !where[whereKey(m)]?.done && !readableHere(m)).length : 0;
  useEffect(() => {
    if (readable === 'sources') all.forEach(m => readableHere(m) || checkWhere({item: m}));
  }, [readable, all]);

  const setQuery = (c, d) => { setChips(c); setDraft(d); };
  const nameOf = (id) => DATABASES.find(d => d.id === id || d.name.toLowerCase() === id)?.name ?? id;
  const pick = (id) => {
    const next = lenses.find(l => l.id === id) ?? NEW;
    setLensId(next.id);
    setQuery(terms(next.query), '');
    logEvent('screen', {value: `/browse#${next.id}`});
    if (next.id === NEW.id) requestAnimationFrame(() => input.current?.focus());
  };
  const saveLens = (e) => {
    e.preventDefault();
    const id = `lens-${Date.now()}`;
    const [c, d] = commit(chips, draft);
    const saved = [...c, d.trim()].filter(Boolean).join(' ');
    update(x => ({...x, lenses: [...x.lenses, {id, label: naming.trim() || 'My lens', query: saved}]}));
    setLensId(id);
    setQuery(terms(saved), '');
    setNaming(null);
  };
  const deleteLens = () => {
    update(x => ({...x, lenses: x.lenses.filter(l => l.id !== lens.id)}));
    pick(BUILT_IN_LENSES[0].id);
  };
  const hide = (m) => update(x => ({...x, hidden: [...new Set([...x.hidden, seriesKey(m)])]}));

  useEffect(() => { if (words) logEvent('searched', {value: words}); }, [words]);

  // ⌘K / Ctrl+K jumps to the query, as in Library.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Infinite scroll: the next pages load while the end is still ~2 screens away; re-observing after each page
  // fires again at once if the end is still that close, so short pages fill the screen by themselves.
  const end = useRef(null);
  useEffect(() => {
    const el = end.current;
    // Filtered to your sources: the next page waits until this one's cards are checked, so pages don't pile up.
    if (!el || !hasNext || loading || unchecked) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && loadMore(),
      {root: el.closest('[data-scroller]'), rootMargin: '0px 0px 1600px 0px'});
    io.observe(el);
    return () => io.disconnect();
  }, [hasNext, loading, loadMore, items.length, unchecked > 0]);

  const match = sort === 'match';
  const scored = match && (taste.tags.size > 0 || query.includes('like:')); // no taste yet: no % to show
  const meta = `${items.length}${hasNext ? '+' : ''} series${unchecked ? ` · checking ${unchecked} in your sources…` : ''}`;
  // The databases stay out of sight (they only describe the series): a card's line is For you's reason, if any.
  const line = (item) => match ? item.why : null;
  // In the cards' shape: with reasons under the covers, the skeletons carry the line too, so nothing jumps.
  const skeletons = (n) => Array.from({length: n}).map((_, i) => (
    <div key={i} className="flex flex-col gap-2">
      <Skeleton className="aspect-[2/3] w-full rounded-md"/>
      {match && <Skeleton className="h-3 w-3/4 rounded-full"/>}
    </div>
  ));
  const failedNames = failed.map(id => sources.find(e => e.id === id)?.name ?? id);

  return (
    <Screen>
      <ScreenHeader title="Explore" meta={meta} barClassName="pt-3 pb-3">
        <div className="min-w-0 flex-1">
          <UnderlineTabs label="Lenses" value={lens.id} onChange={pick}
                         items={[...lenses, {id: NEW.id, label: <span title="New lens"><Plus aria-hidden className="inline size-4 align-[-3px]"/><span className="sr-only">New lens</span></span>}]}/>
        </div>
        <ReadableToggle value={readable} onChange={setReadable}/>
        <QueryBar ref={input} className="basis-full" chips={chips} draft={draft} onChange={setQuery} edited={edited}
                  onReset={() => setQuery(terms(lens.query), '')} onSave={() => setNaming(lens.id === NEW.id ? '' : `${lens.label} (edited)`)}
                  onDelete={!edited && edits.lenses.some(l => l.id === lens.id) ? deleteLens : null}
                  onTaste={() => setTasteOpen(true)} hint="⌘K"
                  nameOf={nameOf}/>
      </ScreenHeader>


      {match && !query.includes('like:') && taste.count === 0 && (
        <p className="text-sm text-muted-foreground">
          Dokusho learns from what you read, keep and open, on this computer. Until then For you shows what’s popular.{' '}
          <button type="button" className="font-bold text-foreground underline-offset-4 hover:underline" onClick={() => setTasteOpen(true)}>Boost a few tags</button>
        </p>
      )}

      {sources.length === 0 ? (
        <p className="py-16 text-sm text-muted-foreground">No database matches the in: filter. Try in:anilist, in:mangaupdates, in:kitsu or in:myanimelist.</p>
      ) : error && items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-16">
          <h2 className="text-xl font-bold">{sources.length === 1 ? `${sources[0].name} didn’t answer` : 'The databases didn’t answer'}</h2>
          <p className="max-w-lg text-sm break-words text-muted-foreground">{error}</p>
          <Button variant="outline" className="mt-2" onClick={retry}>Try again</Button>
        </div>
      ) : loading && items.length === 0 ? (
        <div className={gridClass}>{skeletons(12)}</div>
      ) : items.length === 0 && readable !== 'all' && all.length > 0 ? (
        <div className="flex flex-col items-start gap-3 py-16">
          <h2 className="text-xl font-bold">{unchecked ? 'Looking through your sources…' : readable === 'local' ? 'None of these are on this computer' : 'None of these are in your sources'}</h2>
          <p className="max-w-lg text-sm text-muted-foreground">
            {readable === 'local' ? 'Series you import or download show here.' : unchecked ? `Checking ${unchecked} series, two at a time.` : 'Scroll on to check more, or add a source that carries them.'}
          </p>
          <Button variant="outline" className="mt-2" onClick={() => setReadable('all')}>Show everything</Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-16">
          <h2 className="text-xl font-bold">{words ? `Nothing for “${words}” with these filters` : 'Nothing matches yet'}</h2>
          <p className="max-w-lg text-sm text-muted-foreground">Filters only see series the databases have shown so far. More arrive as you browse.</p>
          {edited && <Button variant="outline" className="mt-2" onClick={() => setQuery(terms(lens.query), '')}>Reset to {lens.label}</Button>}
        </div>
      ) : (
        <>
          <div className={gridClass}>
            {items.map(item => (
              <MangaCard key={seriesKey(item)} manga={item} onHide={hide}
                         badge={scored && item.pct ? `${item.pct}%` : null}
                         why={line(item)}/>
            ))}
          </div>
          {failed.length > 0 && !loading && (
            <div className="flex items-center gap-3 pt-2 text-sm text-muted-foreground">
              {failedNames.join(', ')} didn’t answer.
              <Button variant="outline" size="sm" onClick={retry}>Try again</Button>
            </div>
          )}
          {hasNext && <div ref={end} className={`${gridClass} pt-8`} aria-busy={loading}>{loading && skeletons(6)}</div>}
        </>
      )}

      <TasteSheet open={tasteOpen} onOpenChange={setTasteOpen} taste={taste}/>
      <Dialog open={naming != null} onOpenChange={open => !open && setNaming(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={saveLens} className="contents">
            <DialogHeader>
              <DialogTitle>Save as lens</DialogTitle>
              <DialogDescription className="break-words">{terms(query).map(t => describe(t, nameOf)).join(' · ') || 'Popular'}</DialogDescription>
            </DialogHeader>
            <input autoFocus value={naming ?? ''} onChange={e => setNaming(e.target.value)} aria-label="Lens name" placeholder="Name"
                   className="h-9 w-full rounded-full bg-muted px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"/>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNaming(null)}>Cancel</Button>
              <Button type="submit">Save lens</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}

export default Browse;
