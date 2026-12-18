import React, {useLayoutEffect, useRef} from 'react';
import {cn} from '@/lib/utils';

/**
 * One scrolling strip over the flow's items (lib/chapterFlow.js): webtoon pages at the strip width, or `vertical`
 * manga pages each as tall as the window. Opens at `startKey` and reports the item at the middle of the window.
 */
const StripView = ({items, vertical, zoom, width = '720', gap = false, pageStyle, scrollRef, startKey, onMiddle, onClick, renderBreak}) => {
  const inner = useRef(null);
  const anchor = useRef(null); // {node, offset}: the element at the middle, and how far its top sits below the window's
  const start = useRef(startKey).current;

  useLayoutEffect(() => {
    const el = scrollRef.current;
    const node = [...inner.current.children].find(n => n.dataset.key === start);
    if (node) { el.scrollTop = node.offsetTop; anchor.current = {node, offset: 0}; }
    // WKWebView has no CSS scroll anchoring: when anything above changes height (pages loading, a chapter added or
    // dropped above), put the element at the middle back where it was, before the frame is painted.
    const observer = new ResizeObserver(() => {
      const a = anchor.current;
      if (!a?.node.isConnected) return;
      const want = a.node.offsetTop - a.offset;
      if (Math.abs(el.scrollTop - want) >= 1) el.scrollTop = want;
    });
    observer.observe(inner.current);
    return () => observer.disconnect();
  }, []);

  const onScroll = (e) => {
    const el = e.currentTarget, nodes = inner.current.children, middle = el.scrollTop + el.clientHeight / 2;
    let lo = 0, hi = nodes.length - 1; // children run down the strip in order: binary search by top
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (nodes[mid].offsetTop <= middle) lo = mid; else hi = mid - 1;
    }
    const node = nodes[lo];
    if (!node) return;
    anchor.current = {node, offset: node.offsetTop - el.scrollTop};
    onMiddle(node.dataset.key);
  };

  return (
    <div ref={scrollRef} onScroll={onScroll} onClick={onClick} className="no-scrollbar relative h-full overflow-auto">
      <div ref={inner}
           className={vertical ? 'mx-auto flex w-max min-w-full flex-col items-center gap-2' : cn('mx-auto', gap && 'flex flex-col gap-4')}
           style={vertical ? undefined : {width: width === 'full' ? `${100 * zoom}%` : `min(100%, ${Number(width) * zoom}px)`}}>
        {items.map(it => it.kind === 'page' ? (
          <img key={it.key} data-key={it.key} src={it.src} alt={`Page ${it.page + 1}`} draggable={false} loading="lazy"
               onLoad={(e) => { e.currentTarget.dataset.loaded = ''; }} onError={(e) => { e.currentTarget.dataset.loaded = ''; }}
               style={vertical ? {height: `${100 * zoom}vh`, aspectRatio: 'auto 0.7', ...pageStyle} : pageStyle} // a page's shape until it loads
               // webtoon: a placeholder height until loaded, so lazy pages below the window don't all load at once
               className={vertical ? 'block w-auto max-w-none select-none' : 'block min-h-[60vh] w-full select-none data-loaded:min-h-0'}/>
        ) : (
          <div key={it.key} data-key={it.key} className="w-full">{renderBreak(it)}</div>
        ))}
      </div>
    </div>
  );
};

export default StripView;
