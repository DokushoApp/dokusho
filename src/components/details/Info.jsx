import React, {forwardRef} from "react";
import {ArrowLeftRight, Check, ChevronDown, Download, ExternalLink, Heart, Play, Plus} from "lucide-react";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {Button} from "@/components/ui/button";
import {Skeleton} from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {chapterLabel} from "@/components/base/MangaCard.jsx";
import {NEXT_COUNT} from "@/lib/chapters.js";
import Description from "@/components/details/Description.jsx";
import {cn} from "@/lib/utils";

/**
 * The series header beside the cover (DESIGN.md → Manga details): where it comes from (source · language, one
 * label), title, authors, one line of facts (with "n read"), actions, description, tags. No tables: every fact is text.
 */
/** A secondary option as an icon button; the tooltip (and aria-label) names it. */
const IconOption = ({label, children, ...props}) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon" aria-label={label} className="text-muted-foreground hover:text-foreground" {...props}>{children}</Button>
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

const Info = forwardRef(function Info({
  origin, title, authors, facts, tags, description, loading, lastRead, canRead, externalOnly, onRead,
  categories, shelfId, onShelf, onAdd, onRemove, favourite, onFavourite, siteUrl, onOpenSite, onMigrate, downloads, onDownload,
}, titleRef) {
  const shelf = categories.find(c => c.id === shelfId);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5 @lg:pt-2">
      <div className="flex flex-col gap-2">
        {origin && <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">{origin}</p>}
        <h1 ref={titleRef} className="text-[1.75rem] leading-[1.08] font-black @3xl:text-[2.25rem] tracking-[-0.02em] text-balance">{title}</h1>
        {authors ? <p className="text-base text-muted-foreground">{authors}</p> : loading && <Skeleton className="mt-1 h-4 w-48"/>}
        {facts.length > 0 && <p className="text-sm text-dim">{facts.join('  ·  ')}</p>}
      </div>

      {/* Direction A "Icon options": Continue is the one primary; the shelf is a compact menu button; favourite,
          migrate and open on site are icon buttons named by tooltips. One row at most window sizes. */}
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={!canRead} onClick={onRead}>
          {externalOnly
            ? <>Read on official site<ExternalLink/></>
            : <><Play className="fill-current"/>{lastRead ? `Continue ${chapterLabel(lastRead)}` : 'Start reading'}</>}
        </Button>

        {shelf ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" aria-label={`In library, shelf ${shelf.name}. Change shelf`}>
                {shelf.name}<ChevronDown className="text-dim"/>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel className="text-meta font-medium text-muted-foreground">Move to shelf</DropdownMenuLabel>
              {categories.map(c => (
                <DropdownMenuItem key={c.id} onSelect={() => onShelf(c.id)}>
                  {c.name}{shelfId === c.id && <Check className="ml-auto"/>}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator/>
              <DropdownMenuItem variant="destructive" onSelect={onRemove}>Remove from library</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button variant="outline" onClick={onAdd}><Plus/>Add to library</Button>
        )}

        {onFavourite && (
          <IconOption label={favourite ? 'Remove from favourites' : 'Add to favourites'} onClick={onFavourite} aria-pressed={favourite}>
            {/* key: the pop replays each time it turns on */}
            <Heart key={String(favourite)} className={cn("transition-colors", favourite && "animate-heart-pop fill-shu text-shu")}/>
          </IconOption>
        )}
        {/* Download: what's left to fetch, counted (already downloaded and official-site chapters don't count). */}
        {onDownload && (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Download chapters" className="text-muted-foreground hover:text-foreground"><Download/></Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Download chapters</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-meta font-medium text-muted-foreground">Download</DropdownMenuLabel>
              {[['next', `Next ${NEXT_COUNT} unread`], ['unread', 'All unread'], ['all', 'All chapters']].map(([which, label]) => (
                <DropdownMenuItem key={which} disabled={!downloads[which]} onSelect={() => onDownload(which)}>
                  {label}<span className="ml-auto tabular-nums text-muted-foreground">{downloads[which] || ''}</span>
                </DropdownMenuItem>
              ))}
              {!downloads.all && <p className="px-2 py-1.5 text-meta text-muted-foreground">Every chapter is downloaded.</p>}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {onMigrate && <IconOption label="Migrate to another source" onClick={onMigrate}><ArrowLeftRight/></IconOption>}
        {siteUrl && <IconOption label="Open on the source's site" onClick={onOpenSite}><ExternalLink/></IconOption>}
      </div>

      {description ? <Description text={description}/> : loading && (
        <div className="flex max-w-[72ch] flex-col gap-2"><Skeleton className="h-3.5 w-full"/><Skeleton className="h-3.5 w-full"/><Skeleton className="h-3.5 w-2/3"/></div>
      )}

      {tags?.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
          {tags.map(tag => (
            <li key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">{tag}</li>
          ))}
        </ul>
      )}
    </div>
  );
});

export default Info;
