import React, {useState} from 'react';
import {useNavigate} from "react-router";
import {Bookmark, BookOpen, Download, EyeOff, FolderInput, Heart, Info, MoreHorizontal, Trash2} from 'lucide-react';
import {useAtomValue} from "jotai";
import {categoriesAtom, settingsAtom} from "@/store/settings.js";
import {mangaListAtom} from "@/store/library.js";
import {readsAtom, readsOf} from "@/store/reads.js";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import useSeriesDownload from "@/hooks/useSeriesDownload.js";
import {NEXT_COUNT} from "@/lib/chapters.js";
import {imageUrl} from "@/lib/sources";
import {isInLibrary, useMangaLibrary} from "@/hooks/useMangaLibrary.js";
import {exploreAtom, linkOf} from "@/store/explore.js";
import {isDb} from "@/lib/opendata/index.js";

export const chapterLabel = (c) => c?.number != null ? `Ch. ${c.number}` : (c?.title || 'Chapter');

const CONTEXT = {Item: ContextMenuItem, Separator: ContextMenuSeparator, Sub: ContextMenuSub, SubTrigger: ContextMenuSubTrigger, SubContent: ContextMenuSubContent};
const DROPDOWN = {Item: DropdownMenuItem, Separator: DropdownMenuSeparator, Sub: DropdownMenuSub, SubTrigger: DropdownMenuSubTrigger, SubContent: DropdownMenuSubContent};

/** A card's options, the same on right-click and in the ⋯ menu (`m`: CONTEXT or DROPDOWN parts). */
const CardActions = ({m, manga, db, inLibrary, categories, onDetails, onContinue, onDownload, favourites, onFavourite, onShelf, onHide, onRemove}) => (
  <>
    <m.Item onSelect={onDetails}><Info/>Details</m.Item>
    {!db && <>
      <m.Item onSelect={onContinue}>
        <BookOpen/>{manga.last_read ? `Continue ${chapterLabel(manga.last_read)}` : 'Start reading'}
      </m.Item>
      {onDownload && (
        <m.Sub>
          <m.SubTrigger><Download className="mr-2 size-4"/>Download</m.SubTrigger>
          <m.SubContent className="w-52">
            <m.Item onSelect={() => onDownload('next')}>Next {NEXT_COUNT} unread</m.Item>
            <m.Item onSelect={() => onDownload('unread')}>All unread</m.Item>
            <m.Item onSelect={() => onDownload('all')}>All chapters</m.Item>
          </m.SubContent>
        </m.Sub>
      )}
      {/* Favourites follow Settings → Library → Favourites tab: no tab, no heart. */}
      {favourites && inLibrary && (
        <m.Item onSelect={onFavourite}><Heart className={manga.favourite ? "fill-shu text-shu" : ""}/>{manga.favourite ? 'Remove from favourites' : 'Add to favourites'}</m.Item>
      )}
      <m.Separator/>
      <m.Sub>
        <m.SubTrigger><FolderInput className="mr-2 size-4"/>{inLibrary ? 'Move to shelf' : 'Add to library'}</m.SubTrigger>
        <m.SubContent className="w-44">
          {categories.map(category => <m.Item key={category.id} onSelect={() => onShelf(category.id)}>{category.name}</m.Item>)}
        </m.SubContent>
      </m.Sub>
    </>}
    {onHide && <><m.Separator/><m.Item onSelect={() => onHide(manga)}><EyeOff/>Not interested</m.Item></>}
    {inLibrary && <><m.Separator/><m.Item variant="destructive" onSelect={onRemove}><Trash2/>Remove from library</m.Item></>}
  </>
);

/** A poster: title (and, in Library, where you are; elsewhere "In library") on the cover. Same card everywhere.
 *  Explore adds `badge` (match %) on the cover, `why` (the reason it was picked) under it, and `onHide`. */
const MangaCard = ({manga, isLibrary, badge, why, onHide}) => {
  const navigate = useNavigate();
  const categories = useAtomValue(categoriesAtom);
  const mangaList = useAtomValue(mangaListAtom);
  const {addMangaToLibrary, deleteMangaFromLibrary, setFavourite} = useMangaLibrary();
  const {show_favourites: favourites, default_category: defaultShelf} = useAtomValue(settingsAtom);
  const downloadSeries = useSeriesDownload();
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false); // fade in, so cached and fresh covers arrive the same way

  const inLibrary = isInLibrary(mangaList, manga);
  const total = manga.chapters_total || 0;
  const marks = readsOf(useAtomValue(readsAtom), manga);
  const read = Math.min(marks ? marks.read.length : manga.chapters_read || 0, total || Infinity);

  // Explore's database series open the source series picked for them ("Read with…"), else their info page.
  const db = isDb(manga.source_id);
  const linked = linkOf(useAtomValue(exploreAtom).links, manga);
  const openDetails = () => db && !linked ? navigate('/info', {state: {item: manga}}) : navigate('/manga', {state: {manga: db ? linked : manga}});
  const continueReading = () => manga.last_read
    ? navigate('/reader', {state: {manga, chapter: manga.last_read}})
    : openDetails();

  const actions = {
    manga, db, inLibrary, categories, favourites,
    onDetails: openDetails, onContinue: continueReading,
    // Local folders and Explore's database entries have nothing to download.
    onDownload: !db && manga.source_id !== 'local' ? (which) => downloadSeries(manga, which).catch(err => console.error('download', err)) : null,
    onFavourite: () => setFavourite(manga, !manga.favourite, defaultShelf),
    onShelf: (id) => addMangaToLibrary(manga, id), onHide, onRemove: () => deleteMangaFromLibrary(manga),
  };

  return (
    <div className="group/card relative min-w-0">
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button type="button" onClick={openDetails} className="group flex w-full min-w-0 flex-col text-left outline-none">
          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-md bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent),0_14px_26px_-16px_rgba(0,0,0,.7)] transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background">
            {manga.cover && !broken ? (
              <img
                src={imageUrl(manga.source_id, manga.cover)}
                alt=""
                loading="lazy"
                decoding="async"
                className={`size-full object-cover transition-[transform,opacity] duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none ${loaded ? "opacity-100" : "opacity-0"}`}
                onLoad={() => setLoaded(true)}
                onError={() => setBroken(true)}
              />
            ) : null}
            {badge && (
              <span className="absolute top-1.5 right-1.5 rounded-full bg-[rgba(8,6,5,.6)] px-1.5 py-0.5 text-[12px] leading-4 font-bold tabular-nums text-[#F4EEE6] backdrop-blur-sm">{badge}</span>
            )}
            {/* Poster: title and place on the cover over a scrim (fixed colours: it sits on artwork in both themes). */}
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[rgba(8,6,5,.92)] via-[rgba(8,6,5,.6)] via-55% to-transparent px-2.5 pt-10 pb-3 text-[#F4EEE6]">
              <h3 className="line-clamp-2 text-[15px] leading-[1.35] font-bold">{manga.title}</h3>
              {isLibrary ? (
                <div className="mt-0.5 flex items-baseline justify-between gap-2 text-meta text-[rgba(244,238,230,.75)]">
                  <span className="truncate">
                    {manga.source_id === 'local' ? 'Local' : manga.last_read ? chapterLabel(manga.last_read) : 'Not started'}
                  </span>
                  {total > 0 && <span className="shrink-0 tabular-nums">{read} / {total}</span>}
                </div>
              ) : inLibrary && (
                <div className="mt-0.5 flex items-center gap-1 text-meta text-[rgba(244,238,230,.75)]">
                  <Bookmark className="size-3"/> In library
                </div>
              )}
            </div>
          </div>
          {why && <p className="mt-1.5 truncate text-meta text-muted-foreground" title={why}>{why}</p>}
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56"><CardActions m={CONTEXT} {...actions}/></ContextMenuContent>
    </ContextMenu>
    {/* Library: the same options behind ⋯ on the cover, shown on hover or keyboard focus (fixed colours: on artwork). */}
    {isLibrary && (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`Options for ${manga.title}`}
                  className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-[rgba(8,6,5,.6)] text-[#F4EEE6] opacity-0 backdrop-blur-sm transition-opacity outline-none group-hover/card:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:opacity-100">
            <MoreHorizontal className="size-4"/>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56"><CardActions m={DROPDOWN} {...actions}/></DropdownMenuContent>
      </DropdownMenu>
    )}
    </div>
  );
};

// Memo: appending a page re-renders only the new cards (items keep their identity in useFetchManga).
export default React.memo(MangaCard);
