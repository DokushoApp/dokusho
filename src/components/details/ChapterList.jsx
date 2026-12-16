import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {ArrowDownUp, ExternalLink} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Skeleton} from "@/components/ui/skeleton";
import {cn} from "@/lib/utils";

const BATCH = 100;

/**
 * Chapters (newest first from the source), rendered 100 at a time as you scroll.
 * `readCount` = how many of the oldest chapters are read; `lastReadId` gets the "Last read" mark.
 */
const ChapterList = ({chapters: sourceChapters, loading, error, sortable, lastReadId, readCount, onRead}) => {
  const [sortOrder, setSortOrder] = useState('desc');
  const [visibleCount, setVisibleCount] = useState(BATCH);
  const observerRef = useRef(null);

  const chapters = useMemo(
    () => sortOrder === 'desc' ? sourceChapters : [...sourceChapters].reverse(),
    [sourceChapters, sortOrder]
  );
  const hasMore = visibleCount < chapters.length;
  const lastRowRef = useCallback((node) => {
    observerRef.current?.disconnect();
    observerRef.current = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && hasMore) setVisibleCount(c => c + BATCH);
    });
    if (node) observerRef.current.observe(node);
  }, [hasMore]);
  useEffect(() => () => observerRef.current?.disconnect(), []);

  // Chapters arrive newest first: the last `readCount` of them have been read.
  const readFrom = readCount ? sourceChapters.length - readCount : Infinity;
  const isRead = (chapter) => sourceChapters.indexOf(chapter) >= readFrom;
  const allExternal = sourceChapters.length > 0 && sourceChapters.every(c => c.externalUrl);

  return (
    <section className="flex flex-col">
      <div className="flex items-baseline gap-3 border-b pb-3">
        <h2 className="text-xl font-bold">Chapters</h2>
        {sourceChapters.length > 0 && <span className="text-meta tabular-nums text-dim">{sourceChapters.length}</span>}
        {sortable && sourceChapters.length > 1 && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => { setSortOrder(o => o === 'desc' ? 'asc' : 'desc'); setVisibleCount(BATCH); }}>
            <ArrowDownUp/>{sortOrder === 'desc' ? 'Newest first' : 'Oldest first'}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col">
          {Array.from({length: 6}).map((_, i) => <div key={i} className="border-b py-3.5"><Skeleton className="h-4 w-1/3"/></div>)}
        </div>
      ) : error ? (
        <p className="py-10 text-sm text-muted-foreground">Couldn’t load chapters: {error}</p>
      ) : chapters.length === 0 ? (
        <p className="py-10 text-sm text-muted-foreground">This source has no readable chapters for this series.</p>
      ) : (
        <ol>
          {allExternal && (
            <li className="border-b py-4 text-sm text-muted-foreground">
              Chapters for this series are only on the official site. They open in your browser.
            </li>
          )}
          {chapters.slice(0, visibleCount).map((chapter, index, shown) => {
            const volumeChanged = chapter.volume && chapter.volume !== shown[index - 1]?.volume;
            const last = lastReadId === chapter.id;
            const done = isRead(chapter);
            return (
              <React.Fragment key={chapter.id}>
                {volumeChanged && (
                  <li className="sticky top-0 z-10 bg-background/95 pt-4 pb-2 text-xs font-bold tracking-[0.14em] text-dim uppercase backdrop-blur-sm">
                    Volume {chapter.volume}
                  </li>
                )}
                <li ref={index === visibleCount - 1 ? lastRowRef : null}>
                  <button type="button" onClick={() => onRead(chapter)}
                          className="group flex w-full items-baseline gap-3 border-b py-3 text-left transition-colors hover:bg-accent/50">
                    <span className={cn("w-16 shrink-0 text-sm font-bold tabular-nums", done && !last && "text-dim")}>
                      {chapter.number != null ? `Ch. ${chapter.number}` : '—'}
                    </span>
                    <span className={cn("min-w-0 flex-1 truncate text-sm", done && !last ? "text-dim" : "text-muted-foreground")}>
                      {chapter.title || (chapter.id === 'local' ? 'Local file' : '')}
                    </span>
                    {last && <span className="shrink-0 text-xs font-bold text-shu">Last read</span>}
                    {chapter.externalUrl && (
                      <span className="flex shrink-0 items-center gap-1 text-xs text-dim group-hover:text-foreground">
                        Official site<ExternalLink className="size-3"/>
                      </span>
                    )}
                    <span className="shrink-0 text-xs text-dim max-sm:hidden">
                      {[chapter.scanlator, chapter.date && new Date(chapter.date).toLocaleDateString()].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                </li>
              </React.Fragment>
            );
          })}
        </ol>
      )}
    </section>
  );
};

export default ChapterList;
