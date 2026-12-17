import React, {useRef} from 'react';

/** Vertical strip: reports the page at the middle of the window; opens at `startPage`. `children` ends the strip. */
const WebtoonView = ({pages, startPage, zoom, width = '720', gap = false, pageStyle, scrollRef, onPage, onClick, children}) => {
  const start = useRef(startPage).current; // the page it opened at; later scrolling doesn't move it
  const loadedAbove = useRef(0);

  const onLoad = (e, i) => {
    e.currentTarget.dataset.loaded = '';
    // Page heights are unknown until they load: jump once every page down to the saved one is in.
    if (start > 0 && i <= start && ++loadedAbove.current === start + 1) {
      scrollRef.current.querySelectorAll('img')[start].scrollIntoView();
    }
  };

  const onScroll = (e) => {
    const el = e.currentTarget, middle = el.scrollTop + el.clientHeight / 2;
    const imgs = el.querySelectorAll('img');
    let i = 0;
    while (i < imgs.length - 1 && imgs[i + 1].offsetTop <= middle) i++;
    onPage(i);
  };

  return (
    <div ref={scrollRef} onScroll={onScroll} onClick={onClick} className="no-scrollbar relative h-full overflow-y-auto">
      <div className={gap ? 'mx-auto flex flex-col gap-4' : 'mx-auto'}
           style={{width: width === 'full' ? `${100 * zoom}%` : `min(100%, ${Number(width) * zoom}px)`}}>
        {pages.map((src, i) => (
          <img key={i} src={src} alt={`Page ${i + 1}`} draggable={false}
               loading={i <= start + 1 ? 'eager' : 'lazy'}
               onLoad={(e) => onLoad(e, i)} onError={(e) => onLoad(e, i)} style={pageStyle}
               // placeholder height until loaded, so lazy pages below the window don't all load at once
               className="block min-h-[60vh] w-full select-none data-loaded:min-h-0"/>
        ))}
        {children}
      </div>
    </div>
  );
};

export default WebtoonView;
