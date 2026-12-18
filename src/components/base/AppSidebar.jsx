import React from "react";
import {NavLink, useLocation} from "react-router";
import {ArrowDownToLine, BookOpen, Compass, History, Settings} from "lucide-react";
import {useAtomValue} from "jotai";
import {downloadsAtom} from "@/store/downloads.js";
import {chapterLabel} from "@/components/base/MangaCard.jsx";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {useSidebar} from "@/components/ui/sidebar.jsx";
import {cn} from "@/lib/utils";
import markUrl from "@/assets/mark.png";

/** Sidebar widths in px: expanded and the icon rail (DESIGN.md → Window chrome). */
export const WIDE = 216;
export const RAIL = 88;

const NAV = [
  {title: "Library", url: "/", icon: BookOpen, end: true},
  {title: "Explore", url: "/browse", icon: Compass},
  {title: "History", url: "/history", icon: History},
  {title: "Downloads", url: "/downloads", icon: ArrowDownToLine},
];

/** Dokusho's mark: the app icon tile (cream ど on orange). */
export const Mark = ({className = "size-7"}) => (
  <img src={markUrl} alt="" draggable={false} className={`shrink-0 select-none ${className}`}/>
);

/**
 * One nav item. Its icon sits 35px from the sidebar's edge in both widths (16px padding + 19px), which is the
 * centre of the 88px rail, so collapsing only narrows the sidebar and fades the label: nothing moves.
 */
function Item({to, end, icon: Icon, title, expanded}) {
  const {pathname} = useLocation();
  const active = end ? pathname === to : pathname.startsWith(to);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <NavLink to={to} end={end} aria-label={title} aria-current={active ? "page" : undefined}
                 className={cn("flex h-[38px] w-full shrink-0 items-center gap-3 rounded-[9px] pl-[19px] text-[14.5px] whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                   active ? "bg-primary font-bold text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
          <Icon className="size-[18px] shrink-0"/>
          <span className={cn("transition-opacity duration-150", !expanded && "opacity-0")}>{title}</span>
        </NavLink>
      </TooltipTrigger>
      {/* Only the rail needs names on hover. */}
      <TooltipContent side="right" hidden={expanded}>{title}</TooltipContent>
    </Tooltip>
  );
}

/** While chapters download (expanded sidebar only): the queue's size and the running chapter's progress; opens Downloads. */
function DownloadProgress() {
  const {active, paused} = useAtomValue(downloadsAtom);
  if (!active.size) return null;
  const items = [...active.values()];
  const running = items.find(i => i.status === "running");
  const failed = items.filter(i => i.status === "failed").length;
  const pct = running?.total ? Math.round(running.done / running.total * 100) : 0;
  const line = paused ? "Paused" : running ? `${running.manga?.title ?? ""} · ${chapterLabel(running.chapter)}`
    : items.some(i => i.status === "waiting") ? "Waiting: limit reached" : failed ? `${failed} failed` : "Waiting";
  return (
    <NavLink to="/downloads" className="flex flex-col gap-0.5 rounded-[9px] bg-muted px-3 py-2.5 whitespace-nowrap outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
      <span className="flex text-[13px]"><b className="flex-1">{failed === items.length ? "Downloads" : `Downloading ${items.length - failed}`}</b>{running && <span className="tabular-nums text-muted-foreground">{pct}%</span>}</span>
      <span className="truncate text-xs text-muted-foreground">{line}</span>
      {running && (
        <span aria-hidden className="mt-1 h-1 overflow-hidden rounded-full bg-background">
          <span className="block h-full bg-primary-foreground transition-transform duration-300" style={{transform: `translateX(${pct - 100}%)`}}/>
        </span>
      )}
    </NavLink>
  );
}

/** The sidebar: the frame material (same as the top strip), 216px or the 88px rail, width animates 240ms. */
export function AppSidebar() {
  const {state} = useSidebar();
  const expanded = state === "expanded";
  return (
    <nav aria-label="Main"
         className="chrome flex shrink-0 flex-col overflow-hidden px-4 pt-1 pb-4 shadow-[inset_-1px_0_0_var(--border)] transition-[width] duration-[240ms]"
         style={{width: expanded ? WIDE : RAIL}}>
      <div className="mb-3.5 flex h-10 shrink-0 items-center gap-2.5 pl-3.5 whitespace-nowrap">
        <Mark/>
        <span className={cn("text-lg font-black tracking-tight text-foreground transition-opacity duration-150", !expanded && "opacity-0")}>Dokusho</span>
      </div>
      <div className="flex flex-col gap-1">
        {NAV.map(item => <Item key={item.url} to={item.url} end={item.end} icon={item.icon} title={item.title} expanded={expanded}/>)}
      </div>
      <div className="mt-auto flex flex-col gap-1.5">
        {expanded && <DownloadProgress/>}
        <Item to="/settings" icon={Settings} title="Settings" expanded={expanded}/>
      </div>
    </nav>
  );
}

export default AppSidebar;
