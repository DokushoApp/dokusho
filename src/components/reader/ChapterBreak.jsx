import React from 'react';
import {ChevronDown} from 'lucide-react';
import {Button} from '@/components/ui/button.jsx';
import {openExternal} from '@/lib/sources.js';
import {cn} from '@/lib/utils';

/** "Chapter 42", or the title of an unnumbered chapter. */
export const chapterName = (c) => c.number != null ? `Chapter ${c.number}` : (c.title || 'Chapter');
const subtitle = (c) => c.number != null ? c.title : null;

/** Chapters skipped between two readable ones: site-only ones link out; numbers no chapter carries are named. */
const Notices = ({item}) => (
  <>
    {item.skipped?.map(c => (
      <p key={c.id} className="text-sm">
        <span className="font-bold">{chapterName(c)} isn’t available here</span>
        {c.externalUrl && <> · <button type="button" onClick={() => openExternal(c.externalUrl)} className="font-bold text-shu hover:underline">Open on site ↗</button></>}
      </p>
    ))}
    {item.missing && (
      <p className="text-sm font-bold">
        {item.missing[0] === item.missing[1] ? `Chapter ${item.missing[0]} isn’t` : `Chapters ${item.missing[0]}–${item.missing[1]} aren’t`} listed by this source
      </p>
    )}
  </>
);

/**
 * What the reader shows between chapters and at the ends of the flow (items from lib/chapterFlow.js).
 * `look`: a strip divider's "label" | "half" | "full" (a gap shown with "none" draws as a label), or "page" in the
 * paged modes. Roots carry the theme's ground so the words read on a black or white page background.
 */
const ChapterBreak = ({item, look, onRetry, onClose}) => {
  const page = look === 'page';
  const box = cn("flex w-full flex-col items-center justify-center gap-1.5 bg-background px-6 text-center text-foreground", page ? "h-full" : "min-h-[60vh]");

  if (item.kind === 'loading') return <div className={box}><p className="text-sm text-dim">Opening {chapterName(item.chapter)}…</p></div>;
  if (item.kind === 'error') {
    return (
      <div className={box}>
        <p className="font-bold">{chapterName(item.chapter)} didn’t load</p>
        <p className="max-w-md text-meta break-words text-muted-foreground">{item.error}</p>
        <Button className="mt-3" onClick={onRetry}>Try again</Button>
      </div>
    );
  }
  if (item.kind === 'end') {
    return (
      <div className={box}>
        <p className="text-meta text-dim">Finished {chapterName(item.from)}</p>
        <Notices item={item}/>
        <h2 className="mt-2 text-xl font-bold">You’re caught up</h2>
        <p className="text-sm text-muted-foreground">There’s no newer chapter yet.</p>
        <Button className="mt-3" onClick={onClose}>Back</Button>
      </div>
    );
  }

  const title = subtitle(item.to);
  if (look === 'label' || look === 'none') {
    return (
      <div className="w-full bg-background text-foreground">
        {(item.skipped.length > 0 || item.missing) && <div className="flex flex-col items-center gap-1 px-6 pt-4 text-center"><Notices item={item}/></div>}
        <div className="flex h-16 items-center gap-3 px-1">
          <span className="h-px flex-1 bg-border"/>
          <span className="text-sm font-bold whitespace-nowrap">{chapterName(item.to)}</span>
          {title && <span className="truncate text-sm text-muted-foreground">{title}</span>}
          <span className="h-px flex-1 bg-border"/>
        </div>
      </div>
    );
  }
  return (
    <div className={cn(box, look === 'half' && "h-[50vh] min-h-0", look === 'full' && "h-screen")}>
      <p className="text-meta text-dim">Finished {chapterName(item.from)}</p>
      <Notices item={item}/>
      <h2 className="mt-1 text-2xl font-black tracking-tight">{chapterName(item.to)}</h2>
      {title && <p className="text-sm text-muted-foreground">{title}</p>}
      {look === 'full' && <p className="mt-7 flex flex-col items-center text-meta text-dim">Keep scrolling<ChevronDown className="size-4" aria-hidden/></p>}
      {page && <p className="mt-6 text-meta text-dim">Next to start · Previous to go back</p>}
    </div>
  );
};

export default ChapterBreak;
