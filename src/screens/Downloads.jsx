import React, {useMemo, useState} from 'react';
import {useNavigate} from 'react-router';
import {useAtomValue, useSetAtom} from 'jotai';
import {MoreHorizontal, Pause, Play, X} from 'lucide-react';
import {cancelDownload, downloadedSeries, downloadsAtom, forgetDownloadAtom, pauseDownloadsAtom, removeAllDownloadsAtom,
  removeDownloadsAtom, retryDownloadAtom} from '@/store/downloads.js';
import {readsAtom, readsOf} from '@/store/reads.js';
import {settingsAtom} from '@/store/settings.js';
import {readKey} from '@/lib/chapters.js';
import {imageUrl} from '@/lib/sources';
import {chapterLabel} from '@/components/base/MangaCard.jsx';
import {Button} from '@/components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import ScreenHeader, {Screen} from '@/components/base/ScreenHeader.jsx';
import SearchField from '@/components/base/SearchField.jsx';
import {Pill} from '@/components/details/ChapterList.jsx';
import {size} from '@/components/settings/StorageSettings.jsx';

const ago = (sec) => {
  const days = Math.floor((Date.now() / 1000 - sec) / 86400);
  return days < 1 ? 'today' : days < 2 ? 'yesterday' : days < 7 ? `${days} days ago` : days < 30 ? `${Math.floor(days / 7)} weeks ago` : 'a while ago';
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const matches = (q, title) => !q || String(title ?? '').toLowerCase().includes(q);

const Thumb = ({manga}) => (
  <div className="aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
    {manga?.cover && <img src={imageUrl(manga.source_id, manga.cover)} alt="" loading="lazy" className="size-full object-cover"/>}
  </div>
);

/** One chapter in the queue: progress while it downloads, why it waits, or why it failed (with Try again). */
const QueueRow = ({item, onCancel, onRetry, onForget, onLimit}) => {
  const {manga, chapter, status, done, total, error} = item;
  const label = `${manga?.title ?? 'Series'}, ${chapterLabel(chapter)}`;
  return (
    <li className="flex items-center gap-3 border-b py-2.5">
      <Thumb manga={manga}/>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-bold">{manga?.title}</span>
        <span className="truncate text-meta text-muted-foreground">
          {chapterLabel(chapter)} · {status === 'running' ? (total ? `${done} of ${total} pages` : 'Starting')
            : status === 'waiting' ? <>Waiting: the download limit is reached · <button type="button" className="text-primary-foreground underline-offset-2 hover:underline" onClick={onLimit}>Change the limit</button></>
            : status === 'failed' ? <span className="text-destructive">Failed{error ? `: ${error}` : ''}</span>
            : 'Waiting'}
        </span>
        {status === 'running' && total > 0 && (
          <div className="mt-1 h-1 max-w-80 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
            <div className="h-full bg-primary-foreground transition-transform duration-300" style={{width: '100%', transform: `translateX(${done / total * 100 - 100}%)`}}/>
          </div>
        )}
      </div>
      {status === 'failed' && <Button size="sm" variant="ghost" onClick={onRetry}>Try again</Button>}
      <Button size="icon" variant="ghost" className="text-dim" aria-label={status === 'failed' ? `Dismiss ${label}` : `Cancel ${label}`}
              onClick={status === 'failed' ? onForget : onCancel}>
        <X/>
      </Button>
    </li>
  );
};

/**
 * Downloads (DESIGN.md → Design decisions, "Downloads: where they live", A + C): the queue and the downloaded series,
 * with sizes, Pause all, and ⋯ (Storage settings, Delete all). The download limit and caches are in Settings → Storage.
 */
function Downloads() {
  const navigate = useNavigate();
  const {done, active, paused} = useAtomValue(downloadsAtom);
  const reads = useAtomValue(readsAtom);
  const limitGb = useAtomValue(settingsAtom).download_limit_gb;
  const pause = useSetAtom(pauseDownloadsAtom);
  const retry = useSetAtom(retryDownloadAtom);
  const forget = useSetAtom(forgetDownloadAtom);
  const removeDownloads = useSetAtom(removeDownloadsAtom);
  const removeAll = useSetAtom(removeAllDownloadsAtom);
  const [tab, setTab] = useState(() => active.size ? 'queue' : 'done');
  const [query, setQuery] = useState('');
  const [ask, setAsk] = useState(null); // {title, text, action, confirm}
  const q = query.trim().toLowerCase();

  const series = useMemo(() => downloadedSeries(done), [done]);
  const queue = [...active.values()];
  const bytes = series.reduce((n, s) => n + s.bytes, 0);
  const chapters = series.reduce((n, s) => n + s.chapters.length, 0);
  const shownQueue = queue.filter(i => matches(q, i.manga?.title));
  const shownSeries = series.filter(s => matches(q, s.manga.title));
  const toLimit = () => navigate('/settings', {state: {tab: 'storage'}});

  const readOf = (s) => {
    const marks = new Set(readsOf(reads, s.manga)?.read ?? []);
    return s.chapters.filter(d => marks.has(readKey(d.chapter)));
  };
  const askDelete = (s, list, what) => setAsk({
    title: `Delete ${what}?`, confirm: 'Delete',
    text: `${plural(list.length, 'downloaded chapter')} of ${s.manga.title} (${size(list.reduce((n, d) => n + (d.bytes ?? 0), 0))}) leave this computer. You can download them again.`,
    action: () => removeDownloads({manga: s.manga, chapters: list.map(d => d.chapter)}),
  });
  const confirm = async () => { const {action} = ask; setAsk(null); await action(); };

  return (
    <Screen>
      <ScreenHeader title="Downloads" meta={chapters ? `${size(bytes)}${limitGb ? ` of ${limitGb} GB` : ''} · ${plural(chapters, 'chapter')}` : null}>
        <div className="mx-auto flex w-full max-w-[clamp(56rem,80cqw,72rem)] items-center gap-1">
          <Pill on={tab === 'queue'} aria-pressed={tab === 'queue'} onClick={() => setTab('queue')}>
            Downloading{queue.length ? <span className="tabular-nums"> {queue.length}</span> : null}
          </Pill>
          <Pill on={tab === 'done'} aria-pressed={tab === 'done'} onClick={() => setTab('done')}>Downloaded</Pill>
          <span className="flex-1"/>
          <SearchField className="w-56 @max-3xl:w-36" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search downloads"
                       label="Search downloads" onKeyDown={e => e.key === 'Escape' && setQuery('')}/>
          {tab === 'queue' && queue.length > 0 && (
            <Pill onClick={() => pause(!paused)}>{paused ? <Play/> : <Pause/>}<span className="@max-3xl:hidden">{paused ? 'Resume' : 'Pause all'}</span></Pill>
          )}
          {/* The limit and the caches live in Settings → Storage; here only a way there and Delete all. */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" aria-label="More options"><MoreHorizontal/></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuItem onSelect={toLimit}>Storage settings…</DropdownMenuItem>
              <DropdownMenuSeparator/>
              <DropdownMenuItem variant="destructive" disabled={!chapters}
                                onSelect={() => setAsk({title: 'Delete all downloads?', confirm: 'Delete all',
                                  text: `${plural(chapters, 'chapter')} of ${series.length} series (${size(bytes)}) leave this computer. You can download them again. The queue stays.`,
                                  action: removeAll})}>
                Delete all downloads…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </ScreenHeader>

      <div className="mx-auto flex w-full max-w-[clamp(56rem,80cqw,72rem)] flex-col gap-8">
        {tab === 'queue' ? (
          queue.length === 0 ? (
            <div className="flex flex-col items-start gap-2 py-16">
              <h2 className="text-xl font-bold">Nothing downloading</h2>
              <p className="max-w-md text-sm text-muted-foreground">Download chapters from a series page (Select, then Download, or right-click a chapter). They read without the internet.</p>
            </div>
          ) : (
            <section className="flex flex-col">
              <p className="border-b pb-2 text-meta text-muted-foreground">
                {paused ? 'Paused. Pages already saved stay; Resume carries on from there.' : 'One chapter at a time, 4 pages at once, so reading online stays quick.'}
              </p>
              {shownQueue.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No downloads match “{query.trim()}”.</p> : (
                <ul>
                  {shownQueue.map(item => (
                    <QueueRow key={`${item.manga?.source_id}:${item.manga?.id}:${item.chapter?.id}`} item={item} onLimit={toLimit}
                              onCancel={() => cancelDownload(item.manga, item.chapter)} onRetry={() => retry(item)} onForget={() => forget(item)}/>
                  ))}
                </ul>
              )}
            </section>
          )
        ) : series.length === 0 ? (
          <div className="flex flex-col items-start gap-2 py-16">
            <h2 className="text-xl font-bold">No downloads yet</h2>
            <p className="max-w-md text-sm text-muted-foreground">Downloaded chapters show up here by series, with the space they take.</p>
          </div>
        ) : (
          <ul className="border-t">
            {shownSeries.length === 0 && <li className="py-6 text-sm text-muted-foreground">No downloads match “{query.trim()}”.</li>}
            {shownSeries.map(s => {
              const read = readOf(s);
              const open = () => navigate('/manga', {state: {manga: s.manga}});
              return (
                <li key={s.key} className="group flex items-center gap-3 border-b transition-colors hover:bg-accent/50">
                  <button type="button" onClick={open} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-1 text-left">
                    <Thumb manga={s.manga}/>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-bold">{s.manga.title}</span>
                      <span className="truncate text-meta text-muted-foreground">
                        {plural(s.chapters.length, 'chapter')} · {size(s.bytes)}{read.length ? ` · ${read.length} read` : ''} · last {ago(s.at)}
                      </span>
                    </span>
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`More for ${s.manga.title}`} className="mr-1 text-dim"><MoreHorizontal/></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60">
                      <DropdownMenuItem onSelect={open}>Open series</DropdownMenuItem>
                      <DropdownMenuSeparator/>
                      <DropdownMenuItem disabled={!read.length} onSelect={() => askDelete(s, read, 'the read chapters')}>
                        Delete read chapters{read.length ? ` (${read.length})` : ''}…
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onSelect={() => askDelete(s, s.chapters, `all ${s.manga.title} downloads`)}>Delete downloads…</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        )}

      </div>

      <Dialog open={Boolean(ask)} onOpenChange={open => !open && setAsk(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{ask?.title}</DialogTitle>
            <DialogDescription>{ask?.text}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsk(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirm}>{ask?.confirm}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}

export default Downloads;
