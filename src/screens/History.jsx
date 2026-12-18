import React, {useState} from 'react';
import {useNavigate} from 'react-router';
import {useAtomValue, useSetAtom} from 'jotai';
import {Check, MoreHorizontal, SquareCheck} from 'lucide-react';
import {sessionsAtom, removeSessionsAtom} from '@/store/sessions.js';
import {settingsAtom} from '@/store/settings.js';
import {sameManga} from '@/lib/sameManga.js';
import {chapterCount, chapterLine, chapterRange, lastChapter, resumeAt, stoppedAt, timeRead} from '@/lib/sessions.js';
import {imageUrl} from '@/lib/sources';
import {cn} from '@/lib/utils';
import {Button} from '@/components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger} from '@/components/ui/context-menu';
import ScreenHeader, {Screen} from '@/components/base/ScreenHeader.jsx';
import SearchField from '@/components/base/SearchField.jsx';
import {Pill} from '@/components/details/ChapterList.jsx';

const dayLabel = (ms) => {
  const d = new Date(ms);
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, {weekday: days < 7 ? 'long' : undefined, day: 'numeric', month: 'long'});
};
const clock = (ms) => new Date(ms).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'});

/** A row's actions, the same in its ⋯ menu and on right-click (`Item`/`Separator` from either menu). */
const SessionActions = ({Item, Separator, session, expanded, onContinue, onOpen, onExpand, onSelect, onAskSeries, onAskOne}) => (
  <>
    <Item onSelect={onContinue}>Continue · {resumeAt(session)}</Item>
    <Item onSelect={onOpen}>Open series</Item>
    <Item onSelect={onExpand}>{expanded ? 'Hide the chapters' : 'Show the chapters'}</Item>
    <Item onSelect={onSelect}>Select</Item>
    <Separator/>
    <Item onSelect={onAskSeries}>Remove all {session.manga.title} sessions…</Item>
    <Item variant="destructive" onSelect={onAskOne}>Remove this session…</Item>
  </>
);

/**
 * History (DESIGN.md → History): one row per reading session, newest first, grouped by day. Click a row to go on
 * reading; its ⋯ menu or right-click has the rest. Removing never happens in one click: always behind a menu or
 * Select, and always asks first. Which facts a row shows is chosen in Settings → History.
 */
function History() {
  const navigate = useNavigate();
  const sessions = useAtomValue(sessionsAtom);
  const remove = useSetAtom(removeSessionsAtom);
  const settings = useAtomValue(settingsAtom);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null); // null = not selecting; else Set of session ids
  const [expanded, setExpanded] = useState(() => new Set());
  const [ask, setAsk] = useState(null); // {title, text, ids}

  const q = query.trim().toLowerCase();
  const shown = q ? sessions.filter(s => s.manga.title?.toLowerCase().includes(q)) : sessions;
  const selecting = selected !== null;
  const allChosen = selecting && shown.length > 0 && shown.every(s => selected.has(s.id));
  const toggle = (id) => setSelected(set => { const next = new Set(set); next.has(id) ? next.delete(id) : next.add(id); return next; });
  const plural = (n) => `${n} session${n === 1 ? '' : 's'}`;

  // Sessions are newest first, so each day's group is one contiguous run.
  const groups = shown.reduce((acc, s) => {
    const label = dayLabel(s.ended);
    (acc.at(-1)?.label === label ? acc.at(-1).items : (acc.push({label, items: []}), acc.at(-1).items)).push(s);
    return acc;
  }, []);

  const resume = (s) => {
    const c = lastChapter(s);
    if (c) navigate('/reader', {state: {manga: s.manga, chapter: {id: c.id, number: c.number, volume: c.volume, title: c.title, page: c.page ?? 0}}});
  };
  const actions = (s, day) => ({
    session: s, expanded: expanded.has(s.id),
    onContinue: () => resume(s),
    onOpen: () => navigate('/manga', {state: {manga: s.manga}}),
    onExpand: () => setExpanded(set => { const next = new Set(set); next.has(s.id) ? next.delete(s.id) : next.add(s.id); return next; }),
    onSelect: () => setSelected(new Set([s.id])),
    onAskSeries: () => {
      const ids = sessions.filter(x => sameManga(x.manga, s.manga)).map(x => x.id);
      setAsk({title: `Remove all ${s.manga.title} sessions?`, text: `${plural(ids.length)} of ${s.manga.title} go from History.`, ids});
    },
    onAskOne: () => setAsk({title: 'Remove this session?', text: `${s.manga.title}, ${chapterRange(s)}, ${day.toLowerCase()}.`, ids: [s.id]}),
  });
  const confirm = async () => {
    const {ids} = ask;
    setAsk(null);
    await remove(ids);
    if (selecting) setSelected(null);
  };

  const meta = (s) => [
    settings.history_show_time && timeRead(s),
    settings.history_show_when && clock(s.ended),
    settings.history_show_stopped && stoppedAt(s),
  ].filter(Boolean).join(' · ');

  return (
    <Screen>
      <ScreenHeader title="History" meta={sessions.length ? plural(sessions.length) : null}>
        {sessions.length > 0 && (
          <div className="mx-auto flex w-full max-w-[clamp(56rem,80cqw,72rem)] items-center gap-1">
            <SearchField className="w-56 @max-3xl:w-40" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search history" label="Search history"
                         onKeyDown={e => e.key === 'Escape' && setQuery('')}/>
            <span className="flex-1"/>
            {selecting && (
              <>
                <span className="px-2 text-sm font-bold whitespace-nowrap tabular-nums" aria-live="polite">{selected.size} selected</span>
                <Pill onClick={() => setSelected(allChosen ? new Set() : new Set(shown.map(s => s.id)))}>{allChosen ? 'Select none' : 'Select all'}</Pill>
                <Pill disabled={!selected.size} className="hover:text-destructive"
                      onClick={() => setAsk({title: `Remove ${plural(selected.size)}?`, text: 'The selected sessions go from History.', ids: [...selected]})}>
                  Remove…
                </Pill>
                <span aria-hidden className="mx-1 h-5 w-px bg-border"/>
              </>
            )}
            <Pill on={selecting} aria-expanded={selecting} onClick={() => setSelected(selecting ? null : new Set())}>
              <SquareCheck/>{selecting ? 'Done' : 'Select'}
            </Pill>
          </div>
        )}
      </ScreenHeader>
      {/* A reading list, not a grid: centred, growing with the window from 56rem to 72rem (80% of the content). */}
      <div className="mx-auto flex w-full max-w-[clamp(56rem,80cqw,72rem)] flex-col gap-6">
        {sessions.length === 0 ? (
          <div className="flex flex-col items-start gap-3 py-16">
            <h2 className="text-xl font-bold">Nothing read yet</h2>
            <p className="max-w-md text-sm text-muted-foreground">Each time you read a series it shows up here, newest first, and opens where you stopped.</p>
            <Button className="mt-2" onClick={() => navigate('/')}>Go to Library</Button>
          </div>
        ) : groups.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">No sessions match “{query.trim()}”.</p>
        ) : groups.map(group => (
          <section key={group.label} className="flex flex-col">
            <h2 className="border-b pb-2 text-xs font-bold tracking-[0.14em] text-dim uppercase">{group.label}</h2>
            <ul>
              {group.items.map(s => {
                const picked = selecting && selected.has(s.id);
                const a = actions(s, group.label);
                return (
                  <li key={s.id} className="border-b">
                    <ContextMenu>
                      <ContextMenuTrigger asChild>
                        <div className={cn('group flex items-center gap-3 transition-colors hover:bg-accent/50', picked && 'bg-accent')}>
                          <button type="button" aria-pressed={selecting ? picked : undefined}
                                  aria-label={selecting ? `Select ${s.manga.title}, ${chapterRange(s)}` : undefined}
                                  onClick={() => selecting ? toggle(s.id) : resume(s)}
                                  className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-1 text-left">
                            {/* Hover shows the box; clicking it starts selecting. While selecting every row shows it. */}
                            <span aria-hidden
                                  onClick={e => { if (!selecting) { e.stopPropagation(); setSelected(new Set([s.id])); } }}
                                  className={cn('flex size-4 shrink-0 items-center justify-center rounded-[4px] border',
                                    picked ? 'border-primary bg-primary text-primary-foreground' : 'border-dim',
                                    !selecting && 'opacity-0 group-hover:opacity-100')}>
                              {picked && <Check className="size-3"/>}
                            </span>
                            <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-md bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
                              {s.manga.cover && <img src={imageUrl(s.manga.source_id, s.manga.cover)} alt="" loading="lazy" className="size-full object-cover"/>}
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="truncate text-base font-bold">{s.manga.title}</span>
                              {settings.history_show_chapters && (
                                <span className="truncate text-meta">{chapterRange(s)} <span className="text-muted-foreground">· {chapterCount(s)}</span></span>
                              )}
                              {meta(s) && <span className="truncate text-meta text-muted-foreground">{meta(s)}</span>}
                            </div>
                          </button>
                          {!selecting && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" aria-label={`More for ${s.manga.title}, ${chapterRange(s)}`} className="mr-1 text-dim">
                                  <MoreHorizontal/>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-64">
                                <SessionActions Item={DropdownMenuItem} Separator={DropdownMenuSeparator} {...a}/>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </ContextMenuTrigger>
                      <ContextMenuContent className="w-64">
                        <SessionActions Item={ContextMenuItem} Separator={ContextMenuSeparator} {...a}/>
                      </ContextMenuContent>
                    </ContextMenu>
                    {a.expanded && (
                      <ul className="flex flex-col gap-1 pb-3 pl-[6.25rem] text-meta text-muted-foreground">
                        {s.chapters.map(c => <li key={c.id}>{chapterLine(c)}</li>)}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <Dialog open={Boolean(ask)} onOpenChange={open => !open && setAsk(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{ask?.title}</DialogTitle>
            <DialogDescription>{ask?.text} Their reading time and events go too. Chapters stay marked as read.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsk(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirm}>Remove</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}

export default History;
