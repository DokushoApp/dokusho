import React, {useState} from 'react';
import {useNavigate} from "react-router";
import {Bookmark, BookOpen, FolderInput, Info, Trash2} from 'lucide-react';
import {useAtomValue} from "jotai";
import {categoriesAtom} from "@/store/settings.js";
import {mangaListAtom} from "@/store/library.js";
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
import {cn} from "@/lib/utils";

export const chapterLabel = (c) => c?.number != null ? `Ch. ${c.number}` : (c?.title || 'Chapter');

/** Cover with a fixed-height caption so every card in a grid shares one baseline. */
const MangaCard = ({manga, isLibrary}) => {
  const navigate = useNavigate();
  const categories = useAtomValue(categoriesAtom);
  const mangaList = useAtomValue(mangaListAtom);
  const {addMangaToLibrary, updateMangaCategory, deleteMangaFromLibrary} = useMangaLibrary();
  const [broken, setBroken] = useState(false);

  const inLibrary = isInLibrary(mangaList, manga);
  const total = manga.chapters_total || 0;
  const read = manga.chapters_read || 0;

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
                className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                onError={() => setBroken(true)}
              />
            ) : (
              <span className="absolute inset-0 grid place-items-center p-3 text-center text-meta font-bold text-dim">{manga.title}</span>
            )}
            {!isLibrary && inLibrary && (
              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-[4px] bg-background/85 px-1.5 py-0.5 text-[11px] font-bold backdrop-blur-sm">
                <Bookmark className="size-3"/> In library
              </span>
            )}
          </div>

          {isLibrary && (
            <div className="mt-2.5 h-0.5 w-full overflow-hidden bg-border" aria-hidden>
              <div className="h-full bg-foreground" style={{width: total ? `${Math.min(100, (read / total) * 100)}%` : 0}}/>
            </div>
          )}

          <h3 className={cn("line-clamp-2 h-[2.7em] text-sm leading-[1.35] font-bold", isLibrary ? "mt-2" : "mt-2.5")}>
            {manga.title}
          </h3>

          {isLibrary && (
            <div className="mt-1 flex items-baseline justify-between gap-2 text-meta text-muted-foreground">
              {manga.source_id === 'local'
                ? <span className="text-dim">Local</span>
                : manga.last_read
                  ? <span className="truncate font-bold text-foreground">{chapterLabel(manga.last_read)}</span>
                  : <span className="text-dim">Not started</span>}
              {total > 0 && <span className="shrink-0 tabular-nums text-dim">{read} / {total}</span>}
            </div>
          )}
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

export default MangaCard;
