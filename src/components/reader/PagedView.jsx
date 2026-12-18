import React, {useEffect} from 'react';
import {cn} from '@/lib/utils';

/** One screen of the flow: a page, a two-page spread (a divider may take one pane) or a chapter break on its own,
 *  sized by fit and zoom; scrolls when it outgrows the window. `upcoming`: page URLs to warm for the next turns. */
const PagedView = ({screen, upcoming, double, rtl, fit, zoom, padding = 0, pageStyle, scrollRef, onClick, renderBreak}) => {
  const span = (double ? 50 : 100) * zoom; // vw per page
  const side = double ? padding : 2 * padding; // the space around pages, shared by a spread's two pages
  const width = `calc(${span}vw - ${side}px)`;
  const size = fit === 'width' ? {width} : {height: `calc(${100 * zoom}vh - ${2 * padding}px)`, maxWidth: width};
  const id = screen.map(it => it.key).join();

  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
    upcoming.forEach(src => { new Image().src = src; });
  }, [id]);

  if (screen.length === 1 && screen[0].kind !== 'page') {
    return <div ref={scrollRef} onClick={onClick} className="flex h-full items-center justify-center">{renderBreak(screen[0])}</div>;
  }
  return (
    <div ref={scrollRef} onClick={onClick} className="no-scrollbar h-full overflow-auto">
      <div style={{padding}} className={cn("box-border flex min-h-full w-max min-w-full items-center justify-center", rtl && "flex-row-reverse")}>
        {screen.map((it, i) => it.kind === 'page' ? (
          <img key={it.key} src={it.src} alt={`Page ${it.page + 1}`} draggable={false} style={{...size, ...pageStyle}}
               // a letterboxed page in a spread hugs the spine
               className={cn("max-w-none object-contain select-none", screen.length === 2 && ((i === 0) !== rtl ? "object-right" : "object-left"))}/>
        ) : (
          <div key={it.key} style={{...size, aspectRatio: '0.7'}}>{renderBreak(it)}</div> // a divider in the free pane
        ))}
      </div>
    </div>
  );
};

export default PagedView;
