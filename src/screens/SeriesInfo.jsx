import React, {useEffect, useState} from 'react';
import {useLocation, useNavigate} from 'react-router';
import {useAtomValue, useSetAtom} from 'jotai';
import {Check, ChevronLeft, LoaderCircle, Minus, Play, Plus, Search, TriangleAlert} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Skeleton} from '@/components/ui/skeleton';
import {Screen} from '@/components/base/ScreenHeader.jsx';
import {TopBar} from '@/components/base/TopStrip.jsx';
import Cover from '@/components/details/Cover.jsx';
import Description from '@/components/details/Description.jsx';
import SourceChapters from '@/components/details/SourceChapters.jsx';
import ReadWithDialog from '@/components/browse/ReadWithDialog.jsx';
import {dbKeys, exploreAtom, linkOf, updateExploreAtom} from '@/store/explore.js';
import {linkTrackersAtom} from '@/store/tracking.js';
import {seriesKey} from '@/store/reads.js';
import {extensionsAtom} from '@/store/extensions.js';
import {mangaListAtom} from '@/store/library.js';
import {categoriesAtom, settingsAtom} from '@/store/settings.js';
import {historyAtom, lastReadOf} from '@/store/history.js';
import {checkWhereAtom, forgetWhereAtom, foundIn, libraryMatches, whereAtom, whereKey} from '@/store/where.js';
import {useMangaLibrary} from '@/hooks/useMangaLibrary.js';
import {sameManga} from '@/lib/sameManga.js';
import {imageUrl, openExternal} from '@/lib/sources';
import {callDb, dbName} from '@/lib/opendata/index.js';
import {logEvent} from '@/lib/events.js';
import {cn} from '@/lib/utils';

const STATUS = {ongoing: 'Ongoing', completed: 'Completed', hiatus: 'On hiatus', cancelled: 'Cancelled'};
const TRACKED = ['kitsu', 'mangaupdates']; // databases that are also trackers: a pick links them too
const count = (n) => new Intl.NumberFormat(undefined, {notation: 'compact', maximumFractionDigits: 1}).format(n);
const STATS = [
  ['score', 'Score', (v) => v.toFixed(1)], ['rank', 'Rank', (v) => `#${count(v)}`], ['members', 'Readers', count],
  ['favourites', 'Favourites', count], ['chapters', 'Chapters', count], ['volumes', 'Volumes', count],
];

/** Figures from the databases, as plain numbers over labels: no boxes, no bars. */
const Stats = ({stats, found, loading}) => {
  const shown = STATS.filter(([k]) => stats?.[k]);
  if (!shown.length && !found) return loading ? <Skeleton className="h-12 w-80"/> : null;
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4" aria-label="Stats">
      {shown.map(([k, label, f]) => (
        <div key={k} className="flex flex-col-reverse gap-0.5">
          <dt className="text-meta text-dim">{label}</dt>
          <dd className="text-xl font-bold tabular-nums">{f(stats[k])}</dd>
        </div>
      ))}
      {found > 0 && (
        <div className="flex flex-col-reverse gap-0.5">
          <dt className="text-meta text-dim">In your sources</dt>
          <dd className="text-xl font-bold tabular-nums">{found}</dd>
        </div>
      )}
    </dl>
  );
};

/** One place it can (or can't) be read. `onShow` shows its chapters below; `onAdd` adds that copy to the library. */
const Place = ({mark, name, note, current, onShow, onAdd}) => {
  const body = (
    <>
      <span className="flex size-5 shrink-0 items-center justify-center text-dim" aria-hidden>{mark}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn('truncate font-bold', !onShow && !onAdd && 'text-muted-foreground')}>{name}</span>
        <span className="truncate text-meta text-dim">{note}</span>
      </span>
    </>
  );
  return (
    <li className={cn('-mx-2 flex items-center gap-1 rounded-md pr-1', current ? 'bg-accent' : onShow && 'hover:bg-accent/60')}>
      {onShow ? (
        <button type="button" onClick={onShow} aria-pressed={current} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-2.5 text-left">
          {body}
        </button>
      ) : <div className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2.5">{body}</div>}
      {onAdd && <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={onAdd}><Plus/>Add</Button>}
    </li>
  );
};

/**
 * A database series (Explore): what the database says, where it can be read (library, this computer, every installed
 * source: checked on open) and the chapters of the copy shown. Layout C on wide pages (the places in a column on the
 * right), A when narrower (the places under the header). DESIGN.md → Explore → Info page.
 */
export default function SeriesInfo() {
  const navigate = useNavigate();
  const item = useLocation().state?.item;
  const links = useAtomValue(exploreAtom).links;
  const update = useSetAtom(updateExploreAtom);
  const linkTrackers = useSetAtom(linkTrackersAtom);
  const sources = useAtomValue(extensionsAtom);
  const library = useAtomValue(mangaListAtom);
  const history = useAtomValue(historyAtom);
  const categories = useAtomValue(categoriesAtom);
  const {default_category: defaultShelf} = useAtomValue(settingsAtom);
  const {addMangaToLibrary} = useMangaLibrary();
  const where = useAtomValue(whereAtom)[item ? whereKey(item) : ''];
  const checkWhere = useSetAtom(checkWhereAtom);
  const forgetWhere = useSetAtom(forgetWhereAtom);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [shown, setShown] = useState(null); // the copy whose chapters show, when picked by hand

  // The first database's full entry; list answers can lack the description, authors, status or stats.
  useEffect(() => {
    if (!item) return;
    logEvent('opened', {source_id: item.source_id, id: item.id});
    checkWhere({item, first: true});
    let live = true;
    callDb(item.source_id, 'getDetails', item.id)
      .then(d => live && setDetails(d))
      .catch(() => {})
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [item?.source_id, item?.id]);

  if (!item) return <Screen><p className="py-16 text-sm text-muted-foreground">Open a series from Explore.</p></Screen>;

  const m = {...item, ...details, altTitles: [...new Set([...(item.altTitles ?? []), ...(details?.altTitles ?? [])])],
    tags: [...new Set([...(details?.tags ?? []), ...(item.tags ?? [])])], stats: {...details?.stats, ...item.stats}, dbs: item.dbs};
  const entries = item.dbs ?? [{db: item.source_id.slice(3), id: item.id, url: item.url}];
  const linked = linkOf(links, item);
  const owned = libraryMatches(library, m);
  const local = owned.find(e => e.source_id === 'local');
  // In the library: the copy linked before, else one with the same title (a local folder last).
  const entry = (linked && library.find(e => sameManga(e, linked))) || owned.find(e => e.source_id !== 'local') || local;
  const found = foundIn(where);
  const best = entry || linked || found[0] || null;
  const showing = shown || best;
  const checking = where && !where.done;
  const nameOf = (id) => id === 'local' ? 'This computer' : sources.find(s => s.id === id)?.name ?? id;
  const shelfName = (e) => categories.find(c => c.id === e.category)?.name;

  // Adding a copy: library (default shelf), remembered as this entry's source, and linked to its trackers.
  const add = (series) => {
    const saved = {source_id: series.source_id, id: series.id, title: series.title, cover: series.cover};
    update(x => ({...x, links: {...x.links, ...Object.fromEntries(dbKeys(item).map(k => [k, saved]))}}));
    const trackers = Object.fromEntries(entries.filter(e => TRACKED.includes(e.db)).map(e => [e.db, {id: e.id, title: m.title}]));
    if (Object.keys(trackers).length) linkTrackers({key: seriesKey(series), entries: trackers});
    addMangaToLibrary({...series, cover: series.cover || m.cover}, defaultShelf);
    setShown(series);
  };
  const pick = (series) => { setSearching(false); add(series); };
  const lastRead = entry && lastReadOf(history, entry);

  const primary = entry ? (
    <Button onClick={() => navigate('/manga', {state: {manga: entry}})}><Play/>{lastRead ? 'Continue' : 'Start reading'}</Button>
  ) : best ? (
    <Button onClick={() => add(best)}><Plus/>Add from {nameOf(best.source_id)}</Button>
  ) : checking ? (
    <Button disabled><LoaderCircle className="animate-spin"/>Checking your sources…</Button>
  ) : (
    <Button variant="outline" onClick={() => setSearching(true)}><Search/>Search another title</Button>
  );

  const sourceRows = sources.map(s => {
    const state = where?.sources?.[s.id];
    const copies = Array.isArray(state) ? state : [];
    if (copies.length) return copies.slice(0, 1).map(c => (
      <Place key={s.id} mark={<Check className="size-4 text-shu"/>} name={s.name}
             note={c.exact ? 'Same title' : `“${c.title}”`}
             current={sameManga(showing ?? {}, c)} onShow={() => setShown(c)}
             onAdd={entry && sameManga(entry, c) ? null : () => add(c)}/>
    ));
    const [mark, note] = state === 'failed' ? [<TriangleAlert className="size-4"/>, 'Didn’t answer']
      : state === 'none' ? [<Minus className="size-4"/>, 'Not found'] : [<LoaderCircle className="size-4 animate-spin"/>, 'Checking…'];
    return <Place key={s.id} mark={mark} name={s.name} note={note}/>;
  });

  return (
    <Screen className="gap-10">
      <TopBar>
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="h-7 gap-1 pr-2.5 pl-1.5 text-muted-foreground">
          <ChevronLeft/>Back
        </Button>
        <span className="min-w-0 truncate font-bold">{m.title}</span>
      </TopBar>

      {/* One DOM, two layouts: from a 64rem content width the places sit in a column on the right (C), below it they follow the header (A). */}
      <div className="grid w-full grid-cols-1 gap-x-12 gap-y-10 @5xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="flex min-w-0 flex-col gap-6 @lg:flex-row @3xl:gap-8">
          <Cover src={m.cover && imageUrl(item.source_id, m.cover)}/>
          <div className="flex min-w-0 flex-1 flex-col gap-5 @lg:pt-2">
            <div className="flex flex-col gap-2">
              <h1 className="text-[1.75rem] leading-[1.08] font-black tracking-[-0.02em] text-balance @3xl:text-[2.25rem]">{m.title}</h1>
              {m.authors?.length ? <p className="text-base text-muted-foreground">{m.authors.join(', ')}</p> : loading && <Skeleton className="mt-1 h-4 w-48"/>}
              {(m.status || m.year) && <p className="text-sm text-dim">{[STATUS[m.status], m.year].filter(Boolean).join('  ·  ')}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">{primary}</div>
            {m.description ? <Description text={m.description}/> : loading && (
              <div className="flex max-w-[72ch] flex-col gap-2"><Skeleton className="h-3.5 w-full"/><Skeleton className="h-3.5 w-full"/><Skeleton className="h-3.5 w-2/3"/></div>
            )}
            {m.tags.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                {m.tags.map(tag => <li key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">{tag}</li>)}
              </ul>
            )}
          </div>
        </section>

        <aside aria-label="Where to read" className="flex min-w-0 flex-col gap-1 @5xl:row-span-3 @5xl:self-start @5xl:border-l @5xl:pl-8">
          <h2 className="text-xl font-bold">Where to read</h2>
          <p className="mb-2 text-meta text-dim">
            {sources.length === 0 ? 'No sources installed' : checking ? `Checking ${sources.length} ${sources.length === 1 ? 'source' : 'sources'}…`
              : `Found in ${found.length ? new Set(found.map(f => f.source_id)).size : 0} of ${sources.length} ${sources.length === 1 ? 'source' : 'sources'}`}
          </p>
          <ul className="flex flex-col">
            <Place mark={entry && entry.source_id !== 'local' ? <Check className="size-4 text-shu"/> : <Minus className="size-4"/>} name="Your library"
                   note={entry && entry.source_id !== 'local' ? `On ${shelfName(entry) ?? 'a shelf'} · from ${nameOf(entry.source_id)}` : 'Not added yet'}
                   current={entry && entry.source_id !== 'local' && sameManga(showing ?? {}, entry)}
                   onShow={entry && entry.source_id !== 'local' ? () => setShown(entry) : null}/>
            <Place mark={local ? <Check className="size-4 text-shu"/> : <Minus className="size-4"/>} name="This computer"
                   note={local ? `“${local.title}”` : 'No imported folder with this title'}
                   current={local && sameManga(showing ?? {}, local)} onShow={local ? () => setShown(local) : null}/>
            {sources.length > 0 && <li className="my-2 h-px bg-border" aria-hidden/>}
            {sourceRows}
          </ul>
          <div className="mt-2 flex flex-wrap gap-1">
            {sources.length === 0 ? (
              <Button variant="outline" size="sm" onClick={() => navigate('/settings', {state: {tab: 'sources'}})}>Add a source</Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setSearching(true)}><Search/>Search another title</Button>
                {where?.done && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => { forgetWhere(item); checkWhere({item, first: true}); }}>Check again</Button>}
              </>
            )}
          </div>
        </aside>

        <section className="flex min-w-0 flex-col gap-3" aria-label="Stats">
          <Stats stats={m.stats} found={new Set(found.map(f => f.source_id)).size} loading={loading}/>
          {/* The databases stay quiet: they only describe and track the series. */}
          <p className="flex flex-wrap gap-x-3 text-meta text-dim">
            {entries.filter(e => e.url).map(e => (
              <button key={e.db} type="button" className="hover:text-foreground hover:underline underline-offset-4" onClick={() => openExternal(e.url)}>{dbName(`db:${e.db}`)} ↗</button>
            ))}
          </p>
        </section>

        <div className="min-w-0">
          {showing ? <SourceChapters key={seriesKey(showing)} manga={showing}/> : checking ? (
            <div className="flex flex-col gap-3" aria-label="Looking for chapters">
              <Skeleton className="h-6 w-32"/>{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full"/>)}
            </div>
          ) : sources.length > 0 && (
            <div className="flex flex-col items-start gap-2 py-6">
              <h2 className="text-xl font-bold">No chapters yet</h2>
              <p className="max-w-lg text-sm text-muted-foreground">None of your sources has a series by this title. Search another title, or add a source that carries it.</p>
            </div>
          )}
        </div>
      </div>

      <ReadWithDialog open={searching} onOpenChange={setSearching} item={m} onPick={pick}/>
    </Screen>
  );
}
