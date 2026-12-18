import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {useAtomValue} from 'jotai';
import {settingsAtom} from '@/store/settings.js';
import {chapterLabel} from '@/components/base/MangaCard.jsx';
import useReaderKeys from '@/hooks/useReaderKeys.js';
import useChapterChain from '@/hooks/useChapterChain.js';
import {flowItems, spreads} from '@/lib/chapterFlow.js';
import {readKey} from '@/lib/chapters.js';
import {isStrip} from '@/lib/readingMode.js';
import ReaderChrome from '@/components/reader/ReaderChrome.jsx';
import PagedView from '@/components/reader/PagedView.jsx';
import StripView from '@/components/reader/StripView.jsx';
import ChapterBreak, {chapterName} from '@/components/reader/ChapterBreak.jsx';
import ReaderPanel from '@/components/reader/ReaderPanel.jsx';

const clampZoom = (z) => Math.round(Math.min(2, Math.max(0.5, z)) * 10) / 10;

/** The bar's chapter and page for what's on screen: one chapter's pages, two chapters' ("Ch. 41–42"), or a break. */
function barLabel(list) {
  const pages = list.filter(it => it.kind === 'page');
  if (pages.length === 0) return {chapter: chapterLabel(list[0].to ?? list[0].chapter ?? list[0].from), page: ''};
  const [a, b] = [pages[0], pages.at(-1)];
  if (a.ck !== b.ck) return {chapter: `${chapterLabel(a.chapter)}–${b.chapter.number ?? chapterLabel(b.chapter)}`, page: ''};
  return {chapter: chapterLabel(a.chapter), page: b.page > a.page ? `${a.page + 1}–${b.page + 1} / ${a.total}` : `${a.page + 1} / ${a.total}`};
}

/**
 * The reader (DESIGN.md → Components → Reader): the opened chapter and the chapters around it as one flow, a strip
 * in webtoon and vertical, screens of pages in the paged modes. Key it by the opened chapter's id. `order` is
 * readingOrder (lib/chapterFlow.js); `prefs` are this series' reader prefs (useSeriesReaderPrefs).
 * onPosition(chapter, page): the page in view, 1s after it settles and on leaving. onFinish(chapter): its last page
 * was read (scrolled past the middle of the window, or turned to); a chapter left with ⇧↓ isn't.
 */
const MangaReader = ({pages, manga, chapter, order, prefs, initialPage = 0, onClose, onPosition, onFinish}) => {
  const {mode, layout, fit, zoom} = prefs;
  const advanced = useAtomValue(settingsAtom); // Settings → Reader and Advanced: the same for every series
  const background = {black: '#000', white: '#fff'}[advanced.reader_background];
  const pageStyle = advanced.reader_dim > 0 ? {filter: `brightness(${1 - advanced.reader_dim})`} : undefined;

  const strip = isStrip(mode);
  const rtl = mode === 'right-to-left';
  const double = layout === 'double' && !strip;
  const look = strip ? prefs.stripDivider : prefs.pagedDivider;

  const opened = readKey(chapter);
  const [pos, setPos] = useState(() => ({key: `${opened}#${Math.min(Math.max(0, initialPage), pages.length - 1)}`, ck: opened}));
  const {chain, retry} = useChapterChain(manga, chapter, pages, order, pos.ck);
  const [panel, setPanel] = useState(null); // 'settings' | 'help'
  const scrollRef = useRef(null);
  const moveTo = (it) => setPos({key: it.key, ck: it.ck});

  // The strip draws the current chapter and two either side, so a long session doesn't pile up images.
  const ci = Math.max(0, chain.findIndex(e => readKey(e.chapter) === pos.ck));
  const items = flowItems(strip ? chain.slice(Math.max(0, ci - 2), ci + 3) : chain, order, strip ? look !== 'none' : look === 'page');
  const found = items.findIndex(it => it.key === pos.key);
  // Its item went: a setting changed, or a chapter above that failed loaded on retry (open it at its last page).
  const above = pos.key.startsWith('error:') && chain.findIndex(e => readKey(e.chapter) === pos.ck) < chain.findIndex(e => readKey(e.chapter) === opened);
  const at = found !== -1 ? found : Math.max(0, above ? items.findLastIndex(it => it.ck === pos.ck && it.kind === 'page') : items.findIndex(it => it.ck === pos.ck));
  const item = items[at];
  const screens = strip ? null : double ? spreads(items, items.findIndex(it => it.key === `${opened}#0`)) : items.map(it => [it]);
  const si = screens ? Math.max(0, screens.findIndex(s => s.includes(item))) : 0;
  const screen = screens ? screens[si] : [item];
  const screenId = screen.map(it => it.key).join();

  // Read marks: once per chapter, when its last page passes the middle of the window (strip) or is turned to, going
  // forward (paged). Turning back onto a chapter's last page or jumping over pages doesn't count.
  const finished = useRef(new Set());
  const finish = (list) => list.forEach(it => {
    if (it.kind !== 'page' || it.page !== it.total - 1 || finished.current.has(it.ck)) return;
    finished.current.add(it.ck);
    onFinish(it.chapter);
  });
  useEffect(() => { if (!strip) finish(screen); }, []); // opened on a chapter's last page

  useLayoutEffect(() => {
    if (!strip || found !== -1 || !above || item?.kind !== 'page' || item.ck !== pos.ck) return; // not while it's still loading
    const el = scrollRef.current, node = el.querySelector(`[data-key="${CSS.escape(item.key)}"]`);
    if (node) el.scrollTop = node.offsetTop;
    lastKey.current = item.key;
    moveTo(item);
  });

  const lastKey = useRef(pos.key); // strip: the item at the middle when it last moved
  const onMiddle = (key) => {
    if (key === lastKey.current) return;
    const from = items.findIndex(it => it.key === lastKey.current), to = items.findIndex(it => it.key === key);
    lastKey.current = key;
    if (to === -1) return;
    if (from !== -1 && from < to) finish(items.slice(from, to));
    moveTo(items[to]);
  };

  // Save the position 1s after it settles (not on every page), and on leaving.
  const position = item.kind === 'page' ? [item.chapter, item.page] : item.kind === 'divider' ? [item.to, 0] : null;
  const save = useRef();
  save.current = () => position && onPosition(...position);
  const positionId = position ? `${readKey(position[0])}#${position[1]}` : '';
  const saved = useRef(position); // a chapter left before its 1s is up still saves the last page seen in it
  useEffect(() => {
    const was = saved.current;
    saved.current = position;
    if (was && position && readKey(was[0]) !== readKey(position[0])) onPosition(...was);
    const t = setTimeout(() => save.current(), 1000);
    return () => clearTimeout(t);
  }, [positionId]);
  useEffect(() => () => save.current(), []);

  // The bar shows only when reached for: the pointer at the top of the window or on the bar. Once the pointer leaves
  // it recedes after the chosen delay (default 2s). Scrolling down hides it; scrolling up and new chapters don't show it.
  const [chrome, setChrome] = useState(false);
  const nearTop = useRef(false);
  const hideTimer = useRef();
  useEffect(() => () => clearTimeout(hideTimer.current), []);
  const onPointerMove = (e) => {
    const near = e.clientY < 80 || Boolean(e.target.closest?.('[data-reader-chrome]'));
    if (near === nearTop.current) return;
    nearTop.current = near;
    clearTimeout(hideTimer.current);
    if (near) setChrome(true);
    else hideTimer.current = setTimeout(() => setChrome(false), advanced.reader_chrome_delay);
  };
  const lastTop = useRef(0);
  const onScrollCapture = (e) => {
    if (e.target !== scrollRef.current) return;
    if (e.target.scrollTop - lastTop.current > 6 && !nearTop.current) setChrome(false);
    lastTop.current = e.target.scrollTop;
  };

  // Paged, "Label": crossing into a chapter names it over its first page for 2s, without a stop.
  const [chip, setChip] = useState(null);
  const seen = useRef(null); // chapters on the screen before
  useEffect(() => {
    const before = seen.current;
    seen.current = new Set(screen.map(it => it.ck));
    const first = !strip && look === 'label' && before && screen.find(it => it.kind === 'page' && it.page === 0 && !before.has(it.ck));
    if (!first) return;
    setChip(first.chapter);
    const t = setTimeout(() => setChip(null), 2000);
    return () => { clearTimeout(t); setChip(null); };
  }, [screenId]);

  const scroll = (fraction) => {
    const el = scrollRef.current;
    el?.scrollBy({top: fraction * el.clientHeight, behavior: 'smooth'});
  };
  const turn = (by) => {
    const s = screens[si + by];
    if (!s) return;
    if (by > 0) finish(s);
    moveTo(s[0]);
  };
  const next = () => strip ? scroll(0.85) : turn(1);
  const prev = () => strip ? scroll(-0.85) : turn(-1);

  // ⇧↓: the start of the next chapter; ⇧↑: the start of this one, or from there of the one before.
  const chapterStart = (dir) => {
    const first = (ck) => items.findIndex(it => it.ck === ck && it.kind === 'page');
    const start = first(item.ck);
    const target = dir > 0
      ? items.findIndex((it, i) => i > at && it.kind !== 'divider' && (it.ck !== item.ck || it.kind === 'end'))
      : start !== -1 && start < at ? start : first(items.slice(0, start === -1 ? at : start).findLast(it => it.kind === 'page')?.ck);
    const to = items[target];
    if (!to) return;
    if (strip) {
      const el = scrollRef.current, node = el.querySelector(`[data-key="${CSS.escape(to.key)}"]`);
      if (!node) return;
      lastKey.current = to.key; // the pages jumped over weren't read
      el.scrollTop = node.offsetTop;
    }
    moveTo(to);
  };

  const onPageClick = (e) => {
    if (e.target.closest('button, a')) return;
    if (panel) return setPanel(null);
    const x = e.clientX / e.currentTarget.clientWidth;
    if (strip || !advanced.reader_click_turn || (x > 1 / 3 && x < 2 / 3)) return setChrome(c => !c);
    (x < 1 / 3) === rtl ? next() : prev();
  };

  useReaderKeys(rtl, {
    next, prev,
    down: () => scroll(0.15),
    up: () => scroll(-0.15),
    nextChapter: () => chapterStart(1),
    prevChapter: () => chapterStart(-1),
    zoomIn: () => prefs.set('zoom', clampZoom(zoom + 0.1)),
    zoomOut: () => prefs.set('zoom', clampZoom(zoom - 0.1)),
    zoomReset: () => prefs.set('zoom', 1),
    fit: () => !strip && prefs.set('fit', fit === 'width' ? 'height' : 'width'),
    layout: () => !strip && prefs.set('layout', double ? 'one-page' : 'double'),
    settings: () => setPanel(p => p === 'settings' ? null : 'settings'),
    help: () => setPanel(p => p === 'help' ? null : 'help'),
    escape: () => panel ? setPanel(null) : onClose(),
  });

  const renderBreak = (it) => <ChapterBreak item={it} look={strip ? look : 'page'} onRetry={() => retry(it.chapter)} onClose={onClose}/>;
  const upcoming = strip ? [] : items.slice(items.indexOf(screen.at(-1)) + 1).filter(it => it.kind === 'page').slice(0, advanced.reader_preload).map(it => it.src);
  const bar = barLabel(screen);

  return (
    <div className="relative h-full w-full overflow-hidden bg-background" style={background && {backgroundColor: background}}
         onPointerMove={onPointerMove} onScrollCapture={onScrollCapture}>
      {strip ? (
        <StripView key={mode} items={items} vertical={mode === 'vertical'} zoom={zoom} width={advanced.webtoon_width} gap={advanced.webtoon_gap}
                   pageStyle={pageStyle} scrollRef={scrollRef} startKey={item.key} onMiddle={onMiddle} onClick={onPageClick} renderBreak={renderBreak}/>
      ) : (
        <PagedView screen={screen} upcoming={upcoming} double={double} rtl={rtl} fit={fit} zoom={zoom} padding={advanced.reader_padding}
                   pageStyle={pageStyle} scrollRef={scrollRef} onClick={onPageClick} renderBreak={renderBreak}/>
      )}

      {chip && (
        <p className="pointer-events-none absolute top-16 left-1/2 z-10 -translate-x-1/2 rounded-full border bg-background px-3 py-1.5 text-meta font-bold whitespace-nowrap text-foreground animate-in fade-in-0">
          {chapterName(chip)}{chip.number != null && chip.title && <span className="font-medium text-muted-foreground"> · {chip.title}</span>}
        </p>
      )}

      <ReaderChrome
        visible={chrome || Boolean(panel)}
        series={manga.title}
        chapter={bar.chapter}
        pageLabel={bar.page}
        settingsOpen={panel === 'settings'}
        onBack={onClose}
        onSettings={() => setPanel(p => p === 'settings' ? null : 'settings')}
      />

      {panel && <ReaderPanel kind={panel} rtl={rtl} prefs={prefs} series={manga.title} onKind={setPanel} onClose={() => setPanel(null)}/>}
    </div>
  );
};

export default MangaReader;
