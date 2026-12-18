import React, {useEffect, useMemo, useRef, useState} from "react";
import {ArrowDownToLine, ArrowDownWideNarrow, ArrowUpNarrowWide, Check, CheckCheck, ChevronDown, Download, ExternalLink, RotateCw, Search, SquareCheck, SquareMinus} from "lucide-react";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Skeleton} from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuSub, ContextMenuSubContent,
  ContextMenuSubTrigger, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {chapterRows, filterRows, groups as groupsOf, previousKeys, readKey, sortRows} from "@/lib/chapters.js";
import {cn} from "@/lib/utils";
import StickyBar from "@/components/base/StickyBar.jsx";

/** Lucide's double check with a strike through it: "mark as unread". */
const CheckCheckOff = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
    <path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/><path d="M3 3l18 18"/>
  </svg>
);

/** An icon button in the selection bar, named by its tooltip. */
const IconAction = ({label, shortcut, children, ...props}) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon" aria-label={label} {...props}>{children}</Button>
    </TooltipTrigger>
    <TooltipContent>{label}{shortcut && <kbd className="ml-1.5 opacity-70">{shortcut}</kbd>}</TooltipContent>
  </Tooltip>
);

/** A quiet pill (the shelf-chip family): ash text, raised fill on hover; `on` = the soft accent. */
export const Pill = ({on, className, ...props}) => (
  <Button variant="ghost" size="sm" className={cn("rounded-full text-muted-foreground", on && "bg-primary font-bold text-primary-foreground hover:bg-primary hover:text-primary-foreground", className)} {...props}/>
);

const checkedLabel = (ms) => {
  const min = Math.floor((Date.now() - ms) / 60e3);
  return min < 1 ? 'checked just now' : min < 60 ? `checked ${min} min ago` : min < 1440 ? `checked ${Math.floor(min / 60)} h ago` : `checked ${Math.floor(min / 1440)} d ago`;
};

const SORTS = [['number', 'Chapter number', 'Number'], ['date', 'Release date', 'Date'], ['source', 'Source order', 'Source']];
const dateLabel = (iso) => iso ? new Date(iso).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}) : '';
const versionLabel = (c) => [c.scanlator || 'Unknown group', dateLabel(c.date)].filter(Boolean).join(' · ');

/**
 * The chapter list (DESIGN.md → Manga details → Chapter list). One row per chapter: versions from different scan
 * groups share a row, showing the preferred group's. A sticky toolbar searches, sorts and selects;
 * right-click a row (or a selection) for read marks, versions and the source link.
 * `read` = Set of read keys (lib/chapters.js); `onMark(keys, read)`; `onPreferGroup(group | '')`.
 */
/** A quiet mark beside the read tick: downloaded, waiting, n of total, or failed (the reason in a tooltip). */
const DownloadMark = ({state}) => {
  if (!state) return null;
  if (state.status === 'done') return <ArrowDownToLine aria-label="Downloaded" className="size-4 shrink-0 text-dim"/>;
  if (state.status === 'failed') return <span title={state.error} className="shrink-0 text-xs text-destructive">Download failed</span>;
  return (
    <span className="shrink-0 text-xs text-dim tabular-nums" aria-live="polite">
      {state.status === 'running' && state.total ? `${state.done}/${state.total}` : 'Queued'}
    </span>
  );
};

const ChapterList = ({chapters, loading, error, sortable, read, lastRead, preferredGroup, onRead, onMark, onPreferGroup, onOpenUrl, downloadState, isDownloaded, onDownload, onCheck, checking, checkedAt}) => {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({by: 'number', dir: 'desc'});
  const [sortOpen, setSortOpen] = useState(false);
  const [selected, setSelected] = useState(null); // null = not selecting; else Set of row keys
  const [anchor, setAnchor] = useState(null); // last clicked index, for shift-click ranges
  const [menuKey, setMenuKey] = useState(null); // row the context menu is for
  const sectionRef = useRef(null);

  const allRows = useMemo(() => chapterRows(chapters, preferredGroup, isDownloaded), [chapters, preferredGroup, isDownloaded]);
  const groups = useMemo(() => groupsOf(chapters), [chapters]);
  const numbered = allRows.some(r => r.chapter.number != null);
  const by = !sortable ? 'source' : sort.by === 'number' && !numbered ? 'source' : sort.by;
  const rows = useMemo(
    () => filterRows(sortRows(allRows, by, sort.dir), query),
    [allRows, by, sort.dir, query],
  );
  const lastKey = lastRead && readKey(lastRead);
  const filtered = Boolean(query);
  const allExternal = chapters.length > 0 && chapters.every(c => c.externalUrl);
  const readCount = allRows.filter(r => read.has(r.key)).length;

  const selecting = selected !== null;
  const allChosen = selecting && rows.length > 0 && rows.every(r => selected.has(r.key));
  const stopSelecting = () => { setSelected(null); setAnchor(null); };
  // One tool open at a time: opening one closes the other.
  const startSelecting = () => { setSortOpen(false); setSelected(new Set()); };
  const openSort = () => { stopSelecting(); setSortOpen(true); };
  const closeTools = () => { stopSelecting(); setSortOpen(false); };
  const toolOpen = selecting || sortOpen;
  useEffect(() => {
    if (!toolOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') closeTools(); };
    // A click outside the list closes the tool; menus and tooltips render in portals, so they don't count as outside.
    const onDown = (e) => {
      if (!sectionRef.current?.contains(e.target) && !e.target.closest?.('[data-radix-popper-content-wrapper],[role="dialog"]')) closeTools();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [toolOpen]);

  const toggle = (index, shift) => {
    const next = new Set(selected ?? []);
    if (shift && anchor !== null) {
      const [from, to] = [Math.min(anchor, index), Math.max(anchor, index)];
      for (const r of rows.slice(from, to + 1)) next.add(r.key);
    } else {
      next.has(rows[index].key) ? next.delete(rows[index].key) : next.add(rows[index].key);
    }
    setSortOpen(false);
    setSelected(next);
    setAnchor(index);
  };
  const clickRow = (e, index) => {
    if (selecting) return toggle(index, e.shiftKey);
    if (e.metaKey || e.ctrlKey) return toggle(index, false);
    onRead(rows[index].chapter);
  };
  const mark = (keys, value) => { onMark(keys, value); if (selecting) stopSelecting(); };
  // Downloads act on each row's shown version; official-site chapters have nothing to download.
  const chaptersOf = (keys) => allRows.filter(r => keys.includes(r.key) && !r.chapter.externalUrl).map(r => r.chapter);
  const download = (keys, action) => { onDownload?.(chaptersOf(keys), action); if (selecting) stopSelecting(); };

  // The context menu acts on the selection when the row is part of it, else on that row.
  const menuRow = allRows.find(r => r.key === menuKey);
  const menuKeys = selecting && selected.has(menuKey) ? [...selected] : menuKey ? [menuKey] : [];
  const menuAllRead = menuKeys.length > 0 && menuKeys.every(k => read.has(k));
  const menuStates = onDownload ? chaptersOf(menuKeys).map(c => downloadState(c)?.status) : [];

  const byNumber = by === 'number';
  const dirLabel = sort.dir === 'desc' ? (byNumber ? 'Highest first' : 'Newest first') : (byNumber ? 'Lowest first' : 'Oldest first');
  const sortLabel = `${SORTS.find(([id]) => id === by)[1]}, ${dirLabel.toLowerCase()}`;
  const SortIcon = sort.dir === 'desc' ? ArrowDownWideNarrow : ArrowUpNarrowWide;
  const canSort = sortable && allRows.length > 1;
  const canSelect = allRows.length > 1;

  return (
    <section ref={sectionRef} className="flex flex-col" aria-label="Chapters">
      <div className="flex flex-col gap-0.5 pb-2">
        <h2 className="text-xl font-bold">Chapters</h2>
        {allRows.length > 0 && (
          <p className="flex items-center gap-1 text-meta tabular-nums text-muted-foreground">
            {allRows.length} {allRows.length === 1 ? 'chapter' : 'chapters'}{readCount ? ` · ${readCount} read` : ''}
            {onCheck && checkedAt > 0 && ` · ${checking ? 'checking…' : checkedLabel(checkedAt)}`}
            {/* Board D "check for new chapters": the list shows from the cache and checks by itself after an hour; this checks now (⌘R). */}
            {onCheck && (
              <Button variant="ghost" size="icon" className="size-7 rounded-full text-dim" disabled={checking} onClick={onCheck}
                      aria-label="Check for new chapters" title="Check for new chapters (⌘R)">
                <RotateCw className={cn("size-3.5", checking && "animate-spin")}/>
              </Button>
            )}
          </p>
        )}
      </div>

      {/* Direction A "Quiet pills" (DESIGN.md → Chapter list → Toolbar): a soft search field, then Sort and Select as
          quiet pills. An open tool's choices slide in to the left of the pills; nothing else moves. */}
      {/* Sticks at the top of the page (StickyBar); its contents sit on the 72rem column. */}
      <StickyBar className="h-14" inner="mx-auto box-content flex h-full max-w-6xl items-center gap-1.5 px-5 sm:px-8 lg:px-11">
          <div className="relative max-w-xs min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-dim"/>
            <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a chapter"
                   aria-label="Find a chapter by number, title or group"
                   className="h-[34px] rounded-full border-0 bg-muted pl-10 shadow-none"/>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {sortOpen && (
              <div key="sort-open" role="group" aria-label="Sort by" className="flex animate-tool-in items-center gap-1">
                {SORTS.filter(([id]) => id !== 'number' || numbered).map(([id, , short]) => (
                  <Pill key={id} on={by === id} aria-pressed={by === id} onClick={() => setSort(s => ({...s, by: id}))}>{short}</Pill>
                ))}
                <IconAction label={dirLabel} className="rounded-full" onClick={() => setSort(s => ({...s, dir: s.dir === 'desc' ? 'asc' : 'desc'}))}>
                  <SortIcon/>
                </IconAction>
              </div>
            )}
            {selecting && (
              <div key="select-open" className="flex animate-tool-in items-center gap-1">
                <span className="px-2 text-sm font-bold whitespace-nowrap tabular-nums" aria-live="polite">{selected.size} selected</span>
                <Pill onClick={() => setSelected(allChosen ? new Set() : new Set([...selected, ...rows.map(r => r.key)]))}>
                  {allChosen ? <SquareMinus/> : <SquareCheck/>}<span className="@max-3xl:hidden">{allChosen ? 'Clear' : query ? 'All shown' : 'All'}</span>
                </Pill>
                <Pill disabled={!selected.size} onClick={() => mark([...selected], true)}><CheckCheck/><span className="@max-3xl:hidden">Read</span></Pill>
                <Pill disabled={!selected.size} onClick={() => mark([...selected], false)}><CheckCheckOff/><span className="@max-3xl:hidden">Unread</span></Pill>
                {onDownload && <Pill disabled={!selected.size} onClick={() => download([...selected], 'add')}><Download/><span className="@max-3xl:hidden">Download</span></Pill>}
              </div>
            )}
            {(sortOpen || selecting) && <span aria-hidden className="mx-1 h-5 w-px bg-border"/>}
            {canSort && (
              <Pill on={sortOpen} aria-expanded={sortOpen} aria-label={sortOpen ? 'Done sorting' : `Sort: ${sortLabel}`}
                    onClick={() => sortOpen ? setSortOpen(false) : openSort()}>
                <SortIcon/><span className="@max-3xl:hidden">{sortOpen ? 'Done' : SORTS.find(([id]) => id === by)[2]}</span>
              </Pill>
            )}
            {canSelect && (
              <Pill on={selecting} aria-expanded={selecting} aria-label={selecting ? 'Done selecting' : 'Select chapters'}
                    onClick={() => selecting ? stopSelecting() : startSelecting()}>
                <SquareCheck/><span className="@max-3xl:hidden">{selecting ? 'Done' : 'Select'}</span>
              </Pill>
            )}
          </div>
      </StickyBar>

      {loading ? (
        <div className="flex flex-col">
          {Array.from({length: 6}).map((_, i) => <div key={i} className="flex flex-col gap-2 py-3"><Skeleton className="h-3.5 w-56"/><Skeleton className="h-3 w-32"/></div>)}
        </div>
      ) : error ? (
        <p className="py-10 text-sm text-muted-foreground">Couldn’t load chapters: {error}</p>
      ) : allRows.length === 0 ? (
        <p className="py-10 text-sm text-muted-foreground">This source has no readable chapters for this series.</p>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-start gap-2 py-10">
          <p className="text-sm text-muted-foreground">No chapters match.</p>
          <Button variant="outline" size="sm" onClick={() => setQuery('')}>Clear search</Button>
        </div>
      ) : (
        <ContextMenu onOpenChange={open => !open && setMenuKey(null)}>
          <ContextMenuTrigger asChild>
            <ol className="-mx-3 pt-2" onContextMenuCapture={e => setMenuKey(e.target.closest('[data-key]')?.dataset.key ?? null)}>
              {allExternal && (
                <li className="px-3 py-4 text-sm text-muted-foreground">
                  Chapters for this series are only on the official site. They open in your browser.
                </li>
              )}
              {rows.map((row, index) => {
                const c = row.chapter;
                const done = read.has(row.key);
                const last = row.key === lastKey;
                const picked = selecting && selected.has(row.key);
                const dim = done && !last;
                const newVolume = (i) => by !== 'date' && !filtered && rows[i]?.chapter.volume && rows[i].chapter.volume !== rows[i - 1]?.chapter.volume;
                const volumeChanged = newVolume(index);
                // A run of selected rows reads as one block: only its ends are rounded.
                const joinUp = picked && index > 0 && !volumeChanged && selected.has(rows[index - 1].key);
                const joinDown = picked && index < rows.length - 1 && !newVolume(index + 1) && selected.has(rows[index + 1].key);
                return (
                  <React.Fragment key={row.key}>
                    {volumeChanged && (
                      <li className="px-3 pt-6 pb-2 text-xs font-bold tracking-[0.14em] text-dim uppercase">Volume {c.volume}</li>
                    )}
                    <li data-key={row.key} className="[contain-intrinsic-size:auto_52px] [content-visibility:auto]">
                      <div role="button" tabIndex={0} aria-pressed={selecting ? picked : undefined}
                           onClick={e => clickRow(e, index)}
                           onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clickRow(e, index); } }}
                           className={cn("group flex w-full cursor-default items-center gap-4 rounded-md px-3 py-2.5 text-left transition-colors outline-none hover:bg-accent/60 focus-visible:bg-accent/70",
                             picked && "bg-accent hover:bg-accent", joinUp && "rounded-t-none", joinDown && "rounded-b-none",
                             menuKey === row.key && "bg-accent/60")}>
                        {/* Hover (or focus) shows the box; clicking it starts selecting. While selecting every row shows it. */}
                        <button type="button" tabIndex={-1} aria-hidden={!selecting}
                                onClick={e => { e.stopPropagation(); toggle(index, e.shiftKey); }}
                                className={cn("grid size-4 shrink-0 place-items-center rounded-[4px] border transition-opacity",
                                  !selecting && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                                  picked && "border-shu bg-shu text-shu-foreground")}>
                          {picked && <Check className="size-3"/>}
                        </button>
                        {/* Narrow: two lines (number + title; group · date). From 768px: one line in fixed columns. */}
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5 @4xl:flex-row @4xl:items-center @4xl:gap-6">
                          <p className={cn("flex min-w-0 flex-1 items-baseline gap-2 text-sm @4xl:gap-6", dim && "text-dim")}>
                            <span className="shrink-0 font-bold tabular-nums @4xl:w-24">
                              {c.number != null ? `Chapter ${c.number}` : (c.title || (c.id === 'local' ? 'Local file' : 'Chapter'))}
                            </span>
                            {c.number != null && c.title && <span className={cn("truncate", !dim && "text-muted-foreground")}>{c.title}</span>}
                          </p>
                          <div className="flex min-h-5 min-w-0 items-center gap-2 text-meta text-dim @4xl:w-60 @4xl:shrink-0">
                            <span className="truncate">
                              {c.scanlator}<span className="@4xl:hidden">{c.scanlator && c.date ? ' · ' : ''}{dateLabel(c.date)}</span>
                            </span>
                            {row.versions.length > 1 && !selecting && (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-5 shrink-0 gap-0.5 rounded-full bg-secondary px-2 text-[12px] font-medium text-secondary-foreground"
                                          onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}
                                          aria-label={`${row.versions.length} versions of ${c.number != null ? `chapter ${c.number}` : 'this chapter'}`}>
                                    {row.versions.length} versions<ChevronDown className="size-3"/>
                                  </Button>
                                </DropdownMenuTrigger>
                                {/* The menu renders in a portal but its events still bubble to the row: keep them from reading the row. */}
                                <DropdownMenuContent align="start" className="w-64" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
                                  <DropdownMenuLabel className="text-meta font-medium text-muted-foreground">Read a version</DropdownMenuLabel>
                                  {row.versions.map(v => (
                                    <DropdownMenuItem key={v.id} onSelect={() => onRead(v)}>
                                      <span className="min-w-0 flex-1 truncate">{versionLabel(v)}</span>
                                      {v === c && <Check className="ml-auto"/>}
                                    </DropdownMenuItem>
                                  ))}
                                  {c.scanlator && c.scanlator !== preferredGroup && (
                                    <>
                                      <DropdownMenuSeparator/>
                                      <DropdownMenuItem onSelect={() => onPreferGroup(c.scanlator)}>Prefer {c.scanlator} for this series</DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                          {/* Brighter while it's the sort key, so the order on screen explains itself. */}
                          <span className={cn("hidden w-28 shrink-0 text-right text-meta tabular-nums @4xl:block", by === 'date' ? "text-muted-foreground" : "text-dim")}>
                            {dateLabel(c.date) || (by === 'date' ? 'No date' : '')}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center justify-end gap-3 @4xl:w-32">
                          {last && (
                            <span className="shrink-0 rounded-full bg-shu/15 px-2 py-0.5 text-xs font-bold text-shu">
                              {lastRead.page > 0 ? `Page ${lastRead.page + 1}` : 'Last read'}
                            </span>
                          )}
                          {c.externalUrl && (
                            <span className="flex shrink-0 items-center gap-1 text-xs text-dim group-hover:text-foreground">
                              Official site<ExternalLink className="size-3"/>
                            </span>
                          )}
                          <DownloadMark state={onDownload && !c.externalUrl ? downloadState(c) : null}/>
                          <Check aria-label={done ? 'Read' : undefined} className={cn("size-4 shrink-0 text-dim", !done && "invisible")}/>
                        </div>
                      </div>
                    </li>
                  </React.Fragment>
                );
              })}
            </ol>
          </ContextMenuTrigger>
          {menuRow && (
            <ContextMenuContent className="w-60">
              {menuKeys.length > 1 ? (
                <ContextMenuItem disabled className="text-meta">{menuKeys.length} chapters</ContextMenuItem>
              ) : (
                <ContextMenuItem onSelect={() => onRead(menuRow.chapter)}>
                  {menuRow.chapter.externalUrl ? 'Read on official site' : 'Read'}
                </ContextMenuItem>
              )}
              <ContextMenuItem onSelect={() => mark(menuKeys, !menuAllRead)}>{menuAllRead ? 'Mark as unread' : 'Mark as read'}</ContextMenuItem>
              {menuKeys.length === 1 && (
                <>
                  <ContextMenuItem onSelect={() => mark(previousKeys(allRows, menuRow), true)}>Mark previous as read</ContextMenuItem>
                  <ContextMenuItem onSelect={() => mark(previousKeys(allRows, menuRow), false)}>Mark previous as unread</ContextMenuItem>
                </>
              )}
              {menuStates.length > 0 && <ContextMenuSeparator/>}
              {menuStates.some(st => !st || st === 'failed') && (
                <ContextMenuItem onSelect={() => download(menuKeys, 'add')}><Download/>{menuStates.some(st => st === 'failed') && menuStates.length === 1 ? 'Download again' : 'Download'}</ContextMenuItem>
              )}
              {menuStates.some(st => st === 'queued' || st === 'running') && (
                <ContextMenuItem onSelect={() => download(menuKeys, 'cancel')}>Cancel download</ContextMenuItem>
              )}
              {menuStates.some(st => st === 'done') && (
                <ContextMenuItem onSelect={() => download(menuKeys, 'remove')}>Remove download</ContextMenuItem>
              )}
              {menuKeys.length === 1 && menuRow.versions.length > 1 && (
                <>
                  <ContextMenuSeparator/>
                  <ContextMenuSub>
                    <ContextMenuSubTrigger>Versions ({menuRow.versions.length})</ContextMenuSubTrigger>
                    <ContextMenuSubContent className="w-64">
                      {menuRow.versions.map(v => (
                        <ContextMenuItem key={v.id} onSelect={() => onRead(v)}>
                          <span className="min-w-0 flex-1 truncate">{versionLabel(v)}</span>
                          {v === menuRow.chapter && <Check className="ml-auto"/>}
                        </ContextMenuItem>
                      ))}
                    </ContextMenuSubContent>
                  </ContextMenuSub>
                  <ContextMenuSub>
                    <ContextMenuSubTrigger>Preferred group</ContextMenuSubTrigger>
                    <ContextMenuSubContent className="w-60">
                      <ContextMenuItem onSelect={() => onPreferGroup('')}>
                        Source’s first{!preferredGroup && <Check className="ml-auto"/>}
                      </ContextMenuItem>
                      {groups.map(g => (
                        <ContextMenuItem key={g} onSelect={() => onPreferGroup(g)}>
                          <span className="min-w-0 flex-1 truncate">{g}</span>{preferredGroup === g && <Check className="ml-auto"/>}
                        </ContextMenuItem>
                      ))}
                    </ContextMenuSubContent>
                  </ContextMenuSub>
                </>
              )}
              <ContextMenuSeparator/>
              {!selecting && (
                <ContextMenuItem onSelect={() => { setSortOpen(false); setSelected(new Set([menuRow.key])); setAnchor(rows.findIndex(r => r.key === menuRow.key)); }}>Select</ContextMenuItem>
              )}
              {menuKeys.length === 1 && menuRow.chapter.url && (
                <ContextMenuItem onSelect={() => onOpenUrl(menuRow.chapter.url)}>Open on the source’s site<ExternalLink className="ml-auto"/></ContextMenuItem>
              )}
            </ContextMenuContent>
          )}
        </ContextMenu>
      )}
    </section>
  );
};

export default ChapterList;
