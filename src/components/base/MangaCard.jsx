import React, {useState} from 'react';
import {useNavigate} from "react-router";
import {Bookmark, BookOpen, FolderInput, Info, Trash2} from 'lucide-react';
import {useAtomValue} from "jotai";
import {categoriesAtom} from "@/store/settings.js";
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
import {imageUrl} from "@/lib/sources";
import {isInLibrary, useMangaLibrary} from "@/hooks/useMangaLibrary.js";

export const chapterLabel = (c) => c?.number != null ? `Ch. ${c.number}` : (c?.title || 'Chapter');

/** A poster: title (and, in Library, where you are; elsewhere "In library") on the cover. Same card everywhere. */
const MangaCard = ({manga, isLibrary}) => {
  const navigate = useNavigate();
  const categories = useAtomValue(categoriesAtom);
  const mangaList = useAtomValue(mangaListAtom);
  const {addMangaToLibrary, updateMangaCategory, deleteMangaFromLibrary} = useMangaLibrary();
  const [broken, setBroken] = useState(false);

  const inLibrary = isInLibrary(mangaList, manga);
  const total = manga.chapters_total || 0;
  const marks = readsOf(useAtomValue(readsAtom), manga);
  const read = Math.min(marks ? marks.read.length : manga.chapters_read || 0, total || Infinity);

  const openDetails = () => navigate('/manga', {state: {manga}});
  const continueReading = () => manga.last_read
    ? navigate('/reader', {state: {manga, chapter: manga.last_read}})
    : openDetails();

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button type="button" onClick={openDetails} className="group flex min-w-0 flex-col text-left outline-none">
          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-md bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent),0_14px_26px_-16px_rgba(0,0,0,.7)] transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background">
            {manga.cover && !broken ? (
              <img
                src={imageUrl(manga.source_id, manga.cover)}
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                onError={() => setBroken(true)}
              />
            ) : null}
            {/* Poster: title and place on the cover over a scrim (fixed colours: it sits on artwork in both themes). */}
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[rgba(8,6,5,.92)] via-[rgba(8,6,5,.6)] via-55% to-transparent px-2.5 pt-10 pb-3 text-[#F4EEE6]">
              <h3 className="line-clamp-2 text-[13px] leading-[1.35] font-bold">{manga.title}</h3>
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
        </button>
      </ContextMenuTrigger>

      <ContextMenuContent className="w-56">
        <ContextMenuItem onClick={openDetails}><Info/>Details</ContextMenuItem>
        <ContextMenuItem onClick={continueReading}>
          <BookOpen/>{manga.last_read ? `Continue ${chapterLabel(manga.last_read)}` : 'Start reading'}
        </ContextMenuItem>
        <ContextMenuSeparator/>
        <ContextMenuSub>
          <ContextMenuSubTrigger><FolderInput className="mr-2 size-4"/>{inLibrary ? 'Move to shelf' : 'Add to library'}</ContextMenuSubTrigger>
          <ContextMenuSubContent className="w-44">
            {categories.map(category => (
              <ContextMenuItem
                key={category.id}
                onClick={() => inLibrary ? updateMangaCategory(manga, category.id) : addMangaToLibrary(manga, category.id)}
              >
                {category.name}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>
        {inLibrary && (
          <>
            <ContextMenuSeparator/>
            <ContextMenuItem variant="destructive" onClick={() => deleteMangaFromLibrary(manga)}>
              <Trash2/>Remove from library
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
};

// Memo: appending a page re-renders only the new cards (items keep their identity in useFetchManga).
export default React.memo(MangaCard);
