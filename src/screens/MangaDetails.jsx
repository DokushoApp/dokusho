import React, {useEffect, useMemo, useState} from 'react';
import {logEvent} from '@/lib/events.js';
import {useLocation, useNavigate} from 'react-router';
import {useAtomValue, useSetAtom} from 'jotai';
import {ChevronLeft} from 'lucide-react';

import useFetchMangaDetails from "@/hooks/useFetchMangaDetails";
import useFetchMangaChapters from "@/hooks/useFetchMangaChapters";
import {useMangaLibrary} from "@/hooks/useMangaLibrary.js";
import {mangaListAtom} from "@/store/library.js";
import {historyAtom, lastReadOf} from "@/store/history.js";
import {markReadAtom, preferGroupAtom, readsAtom, readsOf} from "@/store/reads.js";
import {sameManga} from "@/lib/sameManga.js";
import {chapterRows, pickToDownload, readKey, sortRows} from "@/lib/chapters.js";
import {categoriesAtom, settingsAtom} from "@/store/settings.js";
import {extensionsAtom} from "@/store/extensions.js";
import {cancelDownload, downloadChapters, removeDownloadsAtom, useDownloadState, useIsDownloaded} from "@/store/downloads.js";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {imageUrl, openExternal} from "@/lib/sources";
import {Button} from '@/components/ui/button';
import {Screen} from "@/components/base/ScreenHeader.jsx";
import {TopBar} from "@/components/base/TopStrip.jsx";
import Cover from "@/components/details/Cover.jsx";
import Info from "@/components/details/Info.jsx";
import ChapterList from "@/components/details/ChapterList.jsx";
import MigrateDialog from "@/components/details/MigrateDialog.jsx";
import {languageName} from "@/components/settings/ExtensionSettings.jsx";

const NO_READS = new Set();

/** Where Continue goes: the last chapter read if unfinished, else the next one; with no history, the first unread. */
function continueTarget(rows, read, lastRead) {
  const ordered = sortRows(rows, rows.some(r => r.chapter.number != null) ? 'number' : 'source', 'asc').map(r => r.chapter);
  if (lastRead) {
    const at = ordered.findIndex(c => readKey(c) === readKey(lastRead));
    if (at === -1) return {chapter: lastRead, started: true};
    // This source's copy of the chapter (after a migration the saved id belongs to the old source), at the saved page.
    if (!read.has(readKey(lastRead))) return {chapter: {...ordered[at], page: lastRead.page}, started: true};
    if (ordered[at + 1]) return {chapter: ordered[at + 1], started: true};
    return {chapter: lastRead, started: true}; // finished the newest: offer it again
  }
  const unread = ordered.find(c => !read.has(readKey(c)));
  return {chapter: unread ?? ordered[0], started: read.size > 0};
}

/** The series page: a sticky top bar (Back, and the title once it scrolls away), the series header, the chapter list. */
const MangaDetails = () => {
  const {state} = useLocation();
  const navigate = useNavigate();
  const categories = useAtomValue(categoriesAtom);
  const mangaList = useAtomValue(mangaListAtom);
  const {addMangaToLibrary, deleteMangaFromLibrary, setFavourite} = useMangaLibrary();
  const {default_category: defaultShelf, show_favourites: showFavourites} = useAtomValue(settingsAtom);
  const extensions = useAtomValue(extensionsAtom);
  const history = useAtomValue(historyAtom);
  const marks = readsOf(useAtomValue(readsAtom), state?.manga);
  const markRead = useSetAtom(markReadAtom);
  const preferGroup = useSetAtom(preferGroupAtom);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [migrating, setMigrating] = useState(false);

  const passed = state?.manga;
  // Prefer the library entry: it carries the shelf and favourite.
  const entry = mangaList.find(m => sameManga(m, passed));
  const manga = entry || passed;
  // History covers series outside the library; the library entry covers reads from before history existed.
  const lastRead = lastReadOf(history, manga)?.chapter ?? entry?.last_read;
  const read = useMemo(() => marks ? new Set(marks.read) : NO_READS, [marks]);

  const {data: details, loading: detailsLoading, refetch: refetchDetails} = useFetchMangaDetails(manga);
  const {chapters, error: chaptersError, loading: chaptersLoading, checking, checkedAt, check} = useFetchMangaChapters(manga);
  const checkNow = check ? () => { check(); refetchDetails(); } : null;
  // ⌘R / Ctrl+R checks the source again (the list otherwise refreshes on its own after an hour).
  useEffect(() => {
    if (!checkNow) return;
    const onKey = (e) => { if (e.key === 'r' && (e.metaKey || e.ctrlKey) && !e.shiftKey) { e.preventDefault(); checkNow(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [checkNow]);
  const readable = useMemo(() => chapters.filter(c => !c.externalUrl), [chapters]);
  const rows = useMemo(() => chapterRows(readable, marks?.group), [readable, marks?.group]);

  useEffect(() => { if (manga) logEvent("opened", manga); }, [manga?.source_id, manga?.id]);

  // Before reads.json, progress was a count of the oldest chapters read: turn it into read marks once.
  useEffect(() => {
    if (marks || !entry?.chapters_read || rows.length === 0) return;
    markRead({manga: entry, keys: rows.slice(-entry.chapters_read).map(r => r.key), read: true});
  }, [marks, entry, rows]);

  const downloadState = useDownloadState(manga);
  const isDownloaded = useIsDownloaded(manga);
  // The header's Download menu: chapters left to fetch for each choice (lib/chapters.js pickToDownload).
  const toDownload = useMemo(() => {
    const dlRows = chapterRows(readable, marks?.group, isDownloaded);
    return Object.fromEntries(['next', 'unread', 'all'].map(w => [w, pickToDownload(dlRows, read, w, isDownloaded)]));
  }, [readable, marks?.group, isDownloaded, read]);
  const removeDownloads = useSetAtom(removeDownloadsAtom);

  if (!manga) {
    return (
      <Screen>
        <h1 className="text-display">Not found</h1>
        <p className="text-sm text-muted-foreground">This series couldn’t be opened.</p>
        <Button className="w-fit" onClick={() => navigate('/')}>Back to Library</Button>
      </Screen>
    );
  }

  const title = manga.title || details?.title;
  const status = details?.status && details.status[0].toUpperCase() + details.status.slice(1);
  const cover = manga.cover || details?.cover;
  // External chapters (official site only) open in the browser; the reader gets the rest.
  const open = (chapter) => chapter.externalUrl ? openExternal(chapter.externalUrl) : navigate('/reader', {state: {manga, chapter}});
  const externalOnly = readable.length === 0 && chapters.length > 0;
  const target = externalOnly ? {chapter: chapters[chapters.length - 1], started: false} : continueTarget(rows, read, lastRead);
  const extension = extensions.find(e => e.id === manga.source_id);
  const sourceName = manga.source_id === 'local' ? 'This computer' : extension?.name;
  const siteUrl = details?.url || manga.url;
  const readCount = rows.filter(r => read.has(r.key)).length;
  const newest = rows.reduce((best, r) => (r.chapter.date && (!best || r.chapter.date > best.date) ? r.chapter : best), null);
  const language = extension?.lang && extension.lang !== 'multi' ? languageName(extension.lang) : null;
  const onDownload = (list, action) => action === 'add' ? downloadChapters(manga, list)
    : action === 'cancel' ? Promise.all(list.map(c => cancelDownload(manga, c)))
    : removeDownloads({manga, chapters: list});
  const people = [...new Set([...(details?.authors ?? []), ...(details?.artists ?? [])])].join(', ');
  // Removing a local series also deletes its files, so that one asks first.
  const remove = () => manga.source_id === 'local' ? setConfirmRemove(true) : deleteMangaFromLibrary(entry);

  return (
    <Screen className="gap-8">
      {/* Back and the series title live in the window's top strip from the start (Interaction → Scrolling). */}
      <TopBar>
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="h-7 gap-1 pr-2.5 pl-1.5 text-muted-foreground">
          <ChevronLeft/>Back
        </Button>
        <span className="min-w-0 truncate font-bold">{title}</span>
      </TopBar>

      {/* One ground for the whole page: no cover-tinted band, no boxes. */}
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-2 @lg:flex-row @3xl:gap-8">
        <Cover src={cover && imageUrl(manga.source_id, cover)}/>
        <Info
          origin={[sourceName, language].filter(Boolean).join(' · ')}
          title={title}
          authors={people}
          facts={[status, details?.year, rows.length > 0 && `${rows.length} chapters`, readCount > 0 && `${readCount} read`,
            newest && `Updated ${new Date(newest.date).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})}`].filter(Boolean)}
          tags={details?.tags}
          description={details?.description || manga.description}
          loading={detailsLoading}
          lastRead={target.started ? target.chapter : null}
          canRead={!chaptersLoading && chapters.length > 0}
          externalOnly={externalOnly}
          onRead={() => target.chapter && open(target.chapter)}
          categories={categories}
          shelfId={entry?.category}
          onShelf={(id) => addMangaToLibrary(manga, id)}
          onAdd={() => addMangaToLibrary({...manga, cover}, defaultShelf)}
          onRemove={remove}
          favourite={Boolean(entry?.favourite)}
          // Favourites follow Settings → Library → Favourites tab: no tab, no heart.
          onFavourite={showFavourites ? () => setFavourite({...manga, cover}, !entry?.favourite, defaultShelf) : null}
          siteUrl={siteUrl}
          onOpenSite={() => openExternal(siteUrl)}
          onMigrate={manga.source_id !== 'local' ? () => setMigrating(true) : null}
          downloads={Object.fromEntries(Object.entries(toDownload).map(([w, list]) => [w, list.length]))}
          onDownload={manga.source_id !== 'local' && readable.length ? (which) => downloadChapters(manga, toDownload[which]) : null}
        />
      </section>

      {manga.source_id !== 'local' && (
        <MigrateDialog open={migrating} onOpenChange={setMigrating} manga={{...manga, title, cover}} sourceName={sourceName}
                       rows={rows} read={read} inLibrary={Boolean(entry)}/>
      )}

      <div className="mx-auto w-full max-w-6xl">
        <ChapterList
          chapters={chapters}
          loading={chaptersLoading}
          error={chaptersError}
          sortable={manga.source_id !== 'local'}
          read={read}
          lastRead={lastRead}
          preferredGroup={marks?.group}
          onRead={open}
          onMark={(keys, value) => markRead({manga, keys, read: value})}
          onPreferGroup={(group) => preferGroup({manga, group})}
          onOpenUrl={openExternal}
          downloadState={downloadState} isDownloaded={isDownloaded} onCheck={checkNow} checking={checking} checkedAt={checkedAt}
          onDownload={manga.source_id === 'local' ? null : onDownload}
        />
      </div>

      <Dialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove {manga.title}?</DialogTitle>
            <DialogDescription>Its imported files are deleted from Dokusho's library folder. The original folder or CBZ you imported from stays where it is.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmRemove(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { setConfirmRemove(false); deleteMangaFromLibrary(entry); navigate(-1); }}>Remove and delete files</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
};

export default MangaDetails;
