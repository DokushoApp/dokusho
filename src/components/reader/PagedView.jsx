import React, {useEffect} from 'react';
import {cn} from '@/lib/utils';

/** One page or a two-page spread, sized by fit and zoom; scrolls when it outgrows the window. */
const PagedView = ({pages, page, double, rtl, fit, zoom, preload = 2, pageStyle, scrollRef, onClick}) => {
  const spread = double ? pages.slice(page, page + 2) : [pages[page]];
  const span = (double ? 50 : 100) * zoom; // vw per page
  const size = fit === 'width' ? {width: `${span}vw`} : {height: `${100 * zoom}vh`, maxWidth: `${span}vw`};

  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
    pages.slice(page + spread.length, page + spread.length + preload).forEach(src => { new Image().src = src; }); // warm the next turns
  }, [page]);

  return (
    <div ref={scrollRef} onClick={onClick} className="no-scrollbar h-full overflow-auto">
      <div className={cn("flex min-h-full w-max min-w-full items-center justify-center", rtl && "flex-row-reverse")}>
        {spread.map((src, i) => (
          <img key={src} src={src} alt={`Page ${page + i + 1}`} draggable={false} style={{...size, ...pageStyle}}
               // a letterboxed page in a spread hugs the spine
               className={cn("max-w-none object-contain select-none", spread.length === 2 && ((i === 0) !== rtl ? "object-right" : "object-left"))}/>
        ))}
      </div>
    </div>
  );
};

export default PagedView;
