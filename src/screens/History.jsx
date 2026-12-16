import React from 'react';
import {useNavigate} from 'react-router';
import {useAtomValue} from 'jotai';
import {mangaListAtom} from '@/store/library.js';
import {imageUrl} from '@/lib/sources';
import {Button} from '@/components/ui/button';
import ScreenHeader, {Screen} from '@/components/base/ScreenHeader.jsx';
import {chapterLabel} from '@/components/base/MangaCard.jsx';

// shortcut: history is one entry per library series (its last chapter); a full per-chapter log needs its own store.
const dayLabel = (iso) => {
  const d = new Date(iso);
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, {weekday: days < 7 ? 'long' : undefined, day: 'numeric', month: 'long'});
};

function History() {
  const navigate = useNavigate();
  const recent = useAtomValue(mangaListAtom)
    .filter(m => m.last_read)
    .sort((a, b) => b.last_read.at.localeCompare(a.last_read.at));

  const groups = recent.reduce((acc, m) => {
    const label = dayLabel(m.last_read.at);
    (acc.at(-1)?.label === label ? acc.at(-1).items : (acc.push({label, items: []}), acc.at(-1).items)).push(m);
    return acc;
  }, []);

  return (
    <Screen>
      <ScreenHeader title="History" meta={recent.length ? `${recent.length} series read` : null}/>
      {groups.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-16">
          <h2 className="text-xl font-bold">Nothing read yet</h2>
          <p className="max-w-md text-sm text-muted-foreground">Chapters you read from your library show up here, newest first.</p>
          <Button className="mt-2" onClick={() => navigate('/')}>Go to Library</Button>
        </div>
      ) : groups.map(group => (
        <section key={group.label} className="flex flex-col">
          <h2 className="border-b pb-2 text-xs font-bold tracking-[0.14em] text-dim uppercase">{group.label}</h2>
          <ul>
            {group.items.map(m => (
              <li key={`${m.source_id}:${m.id}`}>
                <button type="button" onClick={() => navigate('/reader', {state: {manga: m, chapter: m.last_read}})}
                        className="flex w-full items-center gap-4 border-b py-3 text-left transition-colors hover:bg-accent/50">
                  <div className="aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-[4px] bg-muted">
                    {m.cover && <img src={imageUrl(m.source_id, m.cover)} alt="" loading="lazy" className="size-full object-cover"/>}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-bold">{m.title}</span>
                    <span className="truncate text-meta text-muted-foreground">
                      {chapterLabel(m.last_read)}{m.last_read.title ? ` · ${m.last_read.title}` : ''}
                    </span>
                  </div>
                  <span className="shrink-0 text-meta tabular-nums text-dim">
                    {new Date(m.last_read.at).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'})}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Screen>
  );
}

export default History;
