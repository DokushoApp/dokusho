import React from "react";
import {Check, ChevronDown, ExternalLink} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Skeleton} from "@/components/ui/skeleton";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import {chapterLabel} from "@/components/base/MangaCard.jsx";
import Description from "@/components/details/Description.jsx";

/** Title, facts, the one primary action (Continue / Start), shelf picker, tags and description. */
/** `externalOnly`: every chapter lives on the official site, so the primary action opens it there. */
const Info = ({title, meta, tags, description, loading, lastRead, canRead, externalOnly, onRead, categories, shelfId, onShelf}) => {
  const shelf = categories.find(c => c.id === shelfId);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-[2rem] leading-[1.1] font-black tracking-[-0.02em] text-balance">{title}</h1>
        {loading && !meta.length
          ? <Skeleton className="h-4 w-48"/>
          : meta.length > 0 && <p className="text-sm text-muted-foreground">{meta.join(' · ')}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button disabled={!canRead} onClick={onRead}>
          {externalOnly
            ? <>Read on official site<ExternalLink/></>
            : lastRead ? `Continue ${chapterLabel(lastRead)}` : 'Start reading'}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              {shelf ? <><Check/>{shelf.name}</> : 'Add to library'}<ChevronDown className="text-dim"/>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            {categories.map(c => (
              <DropdownMenuItem key={c.id} onClick={() => onShelf(c.id)}>
                {c.name}{shelfId === c.id && <Check className="ml-auto"/>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {tags?.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.slice(0, 8).map(tag => (
            <li key={tag} className="rounded-md border px-2 py-0.5 text-xs text-muted-foreground">{tag}</li>
          ))}
        </ul>
      )}

      {description ? <Description text={description}/> : loading && (
        <div className="flex max-w-[68ch] flex-col gap-2"><Skeleton className="h-3.5 w-full"/><Skeleton className="h-3.5 w-full"/><Skeleton className="h-3.5 w-2/3"/></div>
      )}
    </div>
  );
};

export default Info;
