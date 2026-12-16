import React, {useEffect, useRef, useState} from 'react';
import {useAtom, useSetAtom} from 'jotai';
import {readerFitAtom, readerPageLayoutAtom, readerZoomAtom, readingModeAtom, saveSettingsAtom} from '@/store/settings.js';
import {chapterLabel} from '@/components/base/MangaCard.jsx';
import useReaderKeys from '@/hooks/useReaderKeys.js';
import ReaderChrome from '@/components/reader/ReaderChrome.jsx';
import PagedView from '@/components/reader/PagedView.jsx';
import WebtoonView from '@/components/reader/WebtoonView.jsx';
import EndPanel from '@/components/reader/EndPanel.jsx';
import ReaderPanel from '@/components/reader/ReaderPanel.jsx';

const clampZoom = (z) => Math.round(Math.min(2, Math.max(0.5, z)) * 10) / 10;

/** One chapter (DESIGN.md → Components → Reader). Key it by chapter id: page state belongs to one chapter. */
const MangaReader = ({pages, manga, chapter, initialPage = 0, prevChapter, nextChapter, onOpenChapter, onClose, onProgress}) => {
  const [mode] = useAtom(readingModeAtom);
  const [layout, setLayout] = useAtom(readerPageLayoutAtom);
  const [fit, setFit] = useAtom(readerFitAtom);
  const [zoom, setZoom] = useAtom(readerZoomAtom);
  const saveSettings = useSetAtom(saveSettingsAtom);
  const change = (setter, value) => { setter(value); setTimeout(() => saveSettings(), 0); };

  const webtoon = mode === 'webtoon';
  const rtl = mode === 'right-to-left';
  const double = layout === 'double' && !webtoon;
  const step = double ? 2 : 1;
  const total = pages.length;

  const [page, setPage] = useState(() => Math.min(Math.max(0, initialPage), total - 1));
  const [endState, setEnd] = useState(null); // 'prev' | 'next': the end panel at either end of the chapter
  const [panel, setPanel] = useState(null); // 'settings' | 'help'
  const scrollRef = useRef(null);
  const end = webtoon ? null : endState; // webtoon ends in its own inline panel

  // Save the position 1s after the last turn (not on every turn), and on leaving.
  const save = useRef();
  save.current = () => onProgress(page);
  useEffect(() => { const t = setTimeout(() => save.current(), 1000); return () => clearTimeout(t); }, [page]);
  useEffect(() => () => save.current(), []);

  // Chrome shows on open and on pointer movement near the top, then recedes after 2s idle.
  const [chrome, setChrome] = useState(true);
  const hideTimer = useRef();
  const overBar = useRef(false);
  const showChrome = () => {
    setChrome(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => !overBar.current && setChrome(false), 2000);
  };
  useEffect(() => { showChrome(); return () => clearTimeout(hideTimer.current); }, []);

  const scroll = (fraction) => {
    const el = scrollRef.current;
    el?.scrollBy({top: fraction * el.clientHeight, behavior: 'smooth'});
  };
  const atBottom = () => {
    const el = scrollRef.current;
    return el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
  };

  const next = () => {
    if (webtoon) return atBottom() ? nextChapter && onOpenChapter(nextChapter) : scroll(0.85);
    if (end === 'prev') return setEnd(null);
    if (end === 'next') return nextChapter && onOpenChapter(nextChapter);
    if (page + step < total) setPage(page + step);
    else setEnd('next');
  };
  const prev = () => {
    if (webtoon) return scroll(-0.85);
    if (end === 'next') return setEnd(null);
    if (end === 'prev') return onOpenChapter(prevChapter);
    if (page > 0) setPage(Math.max(0, page - step));
    else if (prevChapter) setEnd('prev');
  };

  const onPageClick = (e) => {
    if (e.target.closest('button, a')) return;
    if (panel) return setPanel(null);
    const x = e.clientX / e.currentTarget.clientWidth;
    if (webtoon || (x > 1 / 3 && x < 2 / 3)) return chrome ? setChrome(false) : showChrome();
    (x < 1 / 3) === rtl ? next() : prev();
  };

  useReaderKeys(rtl, {
    next, prev,
    down: () => scroll(0.15),
    up: () => scroll(-0.15),
    zoomIn: () => change(setZoom, clampZoom(zoom + 0.1)),
    zoomOut: () => change(setZoom, clampZoom(zoom - 0.1)),
    zoomReset: () => change(setZoom, 1),
    fit: () => !webtoon && change(setFit, fit === 'width' ? 'height' : 'width'),
    layout: () => !webtoon && change(setLayout, double ? 'one-page' : 'double'),
    settings: () => setPanel(p => p === 'settings' ? null : 'settings'),
    help: () => setPanel(p => p === 'help' ? null : 'help'),
    escape: () => panel ? setPanel(null) : onClose(),
  });

  const last = Math.min(page + step, total); // pages on screen: page + 1 … last
  const endPanel = (kind, autoFocus) => (
    <EndPanel kind={kind} chapter={chapter} target={kind === 'next' ? nextChapter : prevChapter}
              autoFocus={autoFocus} onOpen={onOpenChapter} onClose={onClose}/>
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-background"
         onPointerMove={(e) => (chrome || e.clientY < 80) && showChrome()}>
      {webtoon ? (
        <WebtoonView pages={pages} startPage={page} zoom={zoom} scrollRef={scrollRef} onPage={setPage} onClick={onPageClick}>
          {endPanel('next', false)}
        </WebtoonView>
      ) : end ? (
        <div className="flex h-full items-center justify-center" onClick={onPageClick}>{endPanel(end, true)}</div>
      ) : (
        <PagedView pages={pages} page={page} double={double} rtl={rtl} fit={fit} zoom={zoom} scrollRef={scrollRef} onClick={onPageClick}/>
      )}

      <ReaderChrome
        visible={chrome || Boolean(panel) || Boolean(end)}
        series={manga.title}
        chapter={chapterLabel(chapter)}
        pageLabel={last > page + 1 ? `${page + 1}–${last} / ${total}` : `${page + 1} / ${total}`}
        progress={end === 'next' ? 1 : last / total}
        settingsOpen={panel === 'settings'}
        onBack={onClose}
        onSettings={() => setPanel(p => p === 'settings' ? null : 'settings')}
        onPointerEnter={() => { overBar.current = true; }}
        onPointerLeave={() => { overBar.current = false; showChrome(); }}
      />

      {panel && <ReaderPanel kind={panel} rtl={rtl} onKind={setPanel} onClose={() => setPanel(null)}/>}
    </div>
  );
};

export default MangaReader;
