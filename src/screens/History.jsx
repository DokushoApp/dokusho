import React, {useState} from 'react';
import {useNavigate} from 'react-router';
import {useAtomValue, useSetAtom} from 'jotai';
import {X} from 'lucide-react';
import {historyAtom, removeHistoryAtom} from '@/store/history.js';
import {imageUrl} from '@/lib/sources';
import {Button} from '@/components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import ScreenHeader, {Screen} from '@/components/base/ScreenHeader.jsx';
import {chapterLabel} from '@/components/base/MangaCard.jsx';

const dayLabel = (iso) => {
  const d = new Date(iso);
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, {weekday: days < 7 ? 'long' : undefined, day: 'numeric', month: 'long'});
};

function History() {
  const navigate = useNavigate();
  const history = useAtomValue(historyAtom);
  const remove = useSetAtom(removeHistoryAtom);
  const [confirmClear, setConfirmClear] = useState(false);

  // Entries are newest first, so each day's group is one contiguous run.
  const groups = history.reduce((acc, e) => {
    const label = dayLabel(e.at);
    (acc.at(-1)?.label === label ? acc.at(-1).items : (acc.push({label, items: []}), acc.at(-1).items)).push(e);
    return acc;
  }, []);

  return (
    <Screen>
      <ScreenHeader title="History" meta={history.length ? `${history.length} chapters read` : null}>
        {history.length > 0 && (
          <div className="flex w-full max-w-4xl justify-end">
            <Button variant="ghost" onClick={() => setConfirmClear(true)}>Clear history</Button>
          </div>
        )}
      </ScreenHeader>
      {/* A reading list, not a grid: capped at 56rem so a row's title and date stay within one glance. */}
      <div className="flex max-w-4xl flex-col gap-6">
        {groups.length === 0 ? (
          <div className="flex flex-col items-start gap-3 py-16">
            <h2 className="text-xl font-bold">Nothing read yet</h2>
            <p className="max-w-md text-sm text-muted-foreground">Chapters you read show up here, newest first, and open where you stopped.</p>
            <Button className="mt-2" onClick={() => navigate('/')}>Go to Library</Button>
          </div>
        ) : groups.map(group => (
          <section key={group.label} className="flex flex-col">
            <h2 className="border-b pb-2 text-xs font-bold tracking-[0.14em] text-dim uppercase">{group.label}</h2>
            <ul>
              {group.items.map(e => (
                <li key={`${e.manga.source_id}:${e.manga.id}:${e.chapter.id}`} className="group flex items-center border-b transition-colors hover:bg-accent/50">
                  <button type="button" onClick={() => navigate('/reader', {state: {manga: e.manga, chapter: e.chapter}})}
                          className="flex min-w-0 flex-1 items-center gap-4 py-3 text-left">
                    <div className="aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-[4px] bg-muted">
                      {e.manga.cover && <img src={imageUrl(e.manga.source_id, e.manga.cover)} alt="" loading="lazy" className="size-full object-cover"/>}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-bold">{e.manga.title}</span>
                      <span className="truncate text-meta text-muted-foreground">
                        {chapterLabel(e.chapter)}{e.chapter.title ? ` · ${e.chapter.title}` : ''} · page {e.chapter.page + 1}
                      </span>
                    </div>
                    <span className="shrink-0 text-meta tabular-nums text-dim">
                      {new Date(e.at).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'})}
                    </span>
                  </button>
                  <Button variant="ghost" size="icon" aria-label={`Remove ${e.manga.title} ${chapterLabel(e.chapter)} from history`}
                          onClick={() => remove(e)}
                          className="ml-2 text-dim opacity-0 group-hover:opacity-100 focus-visible:opacity-100">
                    <X/>
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear history?</DialogTitle>
            <DialogDescription>Every chapter is removed from History. Your library and its reading progress stay as they are.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmClear(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { setConfirmClear(false); remove(); }}>Clear history</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}

export default History;
