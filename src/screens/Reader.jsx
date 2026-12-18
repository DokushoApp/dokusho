import React, {useEffect, useMemo} from 'react';
import {useLocation, useNavigate} from 'react-router';
import {Button} from '@/components/ui/button.jsx';
import MangaReader from '@/components/reader/MangaReader.jsx';
import useFetchMangaPages from "@/hooks/useFetchMangaPages.js";
import useFetchMangaChapters from "@/hooks/useFetchMangaChapters";
import {useMangaLibrary} from "@/hooks/useMangaLibrary.js";
import {useAtomValue, useSetAtom} from 'jotai';
import {recordReadAtom} from '@/store/history.js';
import {markReadAtom, readsAtom, readsOf, seriesKey} from '@/store/reads.js';
import {linkTrackersAtom, trackingAtom, updateTrackingAtom} from '@/store/tracking.js';
import {mangaListAtom} from '@/store/library.js';
import {isInLibrary} from '@/hooks/useMangaLibrary.js';
import {queueProgress} from '@/lib/trackers.js';
import {readKey} from '@/lib/chapters.js';
import {readingOrder} from '@/lib/chapterFlow.js';
import useFetchMangaDetails from "@/hooks/useFetchMangaDetails.js";
import {useSeriesReaderPrefs} from "@/hooks/useReaderPrefs.js";
import useReadingSession from "@/hooks/useReadingSession.js";
import {modeFromDetails, modeFromPages, pickMode} from "@/lib/readingMode.js";
import {useIsDownloaded} from "@/store/downloads.js";

// Natural sizes of the first pages; a page that fails or takes over 5s counts as unknown.
const pageSizes = (urls) => Promise.all(urls.map(url => new Promise(resolve => {
  const img = new Image();
  const done = (size) => { clearTimeout(timer); resolve(size); };
  const timer = setTimeout(() => done({width: 0, height: 0}), 5000);
  img.onload = () => done({width: img.naturalWidth, height: img.naturalHeight});
  img.onerror = () => done({width: 0, height: 0});
  img.src = url;
})));

const Notice = ({title, children}) => (
  <div className="flex h-screen w-screen animate-screen-in flex-col items-center justify-center gap-3 bg-background px-6 text-center">
    <h2 className="text-xl font-bold">{title}</h2>
    {children}
  </div>
);

const Reader = () => {
  const {state} = useLocation();
  const navigate = useNavigate();
  const {manga, chapter} = state || {};
  const {pages, loading, error, retry} = useFetchMangaPages(manga, chapter);
  const {chapters, loading: chaptersLoading} = useFetchMangaChapters(manga);
  const {markChapterRead} = useMangaLibrary();
  const recordRead = useSetAtom(recordReadAtom);
  const markRead = useSetAtom(markReadAtom);
  const tracking = useAtomValue(trackingAtom);
  const library = useAtomValue(mangaListAtom);
  const linkTrackers = useSetAtom(linkTrackersAtom);
  const updateTracking = useSetAtom(updateTrackingAtom);
  // Finished a library chapter: tell the logged-in trackers (lib/trackers.js waits, batches and retries).
  const track = (chapter) => {
    if (!Object.keys(tracking.accounts).length || chapter.number == null || !isInLibrary(library, manga)) return;
    const key = seriesKey(manga);
    queueProgress({
      key, title: manga.title, chapter: Math.floor(Number(chapter.number)), tracking,
      link: (id, entry) => linkTrackers({key, entries: {[id]: entry}}),
      report: (id, outcome) => updateTracking(t => ({...t, last: {...t.last, [key]: {...t.last[key], [id]: {at: Date.now(), ...outcome}}}})),
    });
  };
  const preferred = readsOf(useAtomValue(readsAtom), manga)?.group;
  const prefs = useSeriesReaderPrefs(manga);
  const {data: details, loading: detailsLoading} = useFetchMangaDetails(manga);
  const session = useReadingSession(manga); // History's row for this reading

  // First visit to a series without a chosen mode: detect it once and keep it (see pickMode for the order).
  useEffect(() => {
    if (!manga || prefs.known || loading || detailsLoading || pages.pages.length === 0) return;
    const hint = modeFromDetails({...manga, ...details});
    if (hint?.mode === 'webtoon') return prefs.setDetected(hint);
    let cancelled = false;
    pageSizes(pages.pages.slice(0, 4)).then(sizes => !cancelled && prefs.setDetected(pickMode(hint, modeFromPages(sizes)) ?? undefined));
    return () => { cancelled = true; };
  }, [manga, prefs.known, loading, detailsLoading, pages, details]);

  // One row per chapter, oldest first: the reader runs on from one to the next, stepping over versions (another
  // group's copy of this chapter isn't "next") and official-site-only chapters, which also don't count in progress.
  const isDownloaded = useIsDownloaded(manga);
  const order = useMemo(() => readingOrder(chapters, preferred, isDownloaded), [chapters, preferred, isDownloaded]);
  const rows = order.filter(r => !r.external);
  const back = () => navigate(-1);

  if (!manga || !chapter) {
    return <Notice title="Nothing to read"><Button variant="outline" onClick={back}>Back</Button></Notice>;
  }
  if (error) {
    return (
      <Notice title="This chapter didn’t load">
        <p className="max-w-lg text-sm break-words text-muted-foreground">{error}</p>
        <div className="mt-2 flex gap-2">
          <Button variant="outline" onClick={retry}>Try again</Button>
          <Button variant="ghost" onClick={back}>Back</Button>
        </div>
      </Notice>
    );
  }
  if (loading || chaptersLoading) {
    return (
      <div className="flex h-screen w-screen animate-screen-in items-center justify-center bg-background text-sm text-dim">
        Opening chapter…
      </div>
    );
  }
  if (pages.pages.length === 0) {
    return <Notice title="This chapter has no pages"><Button variant="outline" onClick={back}>Back</Button></Notice>;
  }
  if (!prefs.known) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-sm text-dim">
        Opening chapter…
      </div>
    );
  }

  return (
    <div className="h-screen w-screen animate-screen-in">
      <MangaReader
        key={chapter.id}
        pages={pages.pages}
        manga={manga}
        chapter={chapter}
        order={order}
        prefs={prefs}
        initialPage={chapter.page ?? 0} // Continue and History pass the saved chapter, which carries its page
        onClose={back}
        onPosition={(c, page) => {
          markChapterRead(manga, c, rows, page);
          recordRead({manga, chapter: c, page});
          session.position(c, page);
        }}
        onFinish={(c) => { markRead({manga, keys: [readKey(c)], read: true}); track(c); session.finished(c); }}
      />
    </div>
  );
};

export default Reader;
