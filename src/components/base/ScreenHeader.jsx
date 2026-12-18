import React, {useLayoutEffect, useRef} from "react";
import {useLocation, useNavigationType} from "react-router";
import {useAtomValue} from "jotai";
import {settingsAtom} from "@/store/settings";
import {TopBar} from "@/components/base/TopStrip.jsx";
import StickyBar from "@/components/base/StickyBar.jsx";
import {cn} from "@/lib/utils";

/**
 * A screen's header in the compact view, the same from the start (DESIGN.md → Interaction → Scrolling): the title,
 * and its meta in ash, sit in the window's top strip; the screen's tools (`children`: tabs or chips first, then
 * search and buttons) form one row pinned at the top of the page. No big title that scrolls away.
 */
const ScreenHeader = ({title, meta, children, barClassName = "py-3"}) => (
  <>
    <TopBar>
      <span className="min-w-0 truncate font-bold">{title}</span>
      {meta && <span className="min-w-0 truncate text-muted-foreground">{meta}</span>}
    </TopBar>
    {children && (
      <StickyBar pinned className={cn("-mt-7", barClassName)}>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">{children}</div>
      </StickyBar>
    )}
  </>
);

export default ScreenHeader;

// Scroll offset per history entry, so Back lands where the reader left the screen.
const scrollByEntry = new Map();

/** Scrolling page with the shared gutters; restores its scroll position on Back. It is the size container: screens
 * lay out by the width they get (@3xl etc.), not by the window, since the sidebar takes a varying share. */
export const Screen = ({children, className = ""}) => {
  const ref = useRef(null);
  const {key} = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    const el = ref.current;
    if (navigationType === "POP" && scrollByEntry.has(key)) el.scrollTop = scrollByEntry.get(key);
    return () => scrollByEntry.set(key, el.scrollTop);
  }, [key]);

  return (
    <div ref={ref} data-scroller className="@container h-full overflow-x-hidden overflow-y-auto">
      <div className={`mx-auto flex max-w-[110rem] flex-col gap-6 px-5 pt-7 pb-14 sm:px-8 lg:px-11 ${className}`}>{children}</div>
    </div>
  );
};

// Settings → Appearance → Cover size; "medium" is what older versions saved for the default. A card's least width
// follows the screen's width (cqw) between a minimum and a maximum, so cards grow on wide windows instead of
// multiplying: Medium is about 180–210px wide at every window size.
const GRID = {
  small: "grid grid-cols-[repeat(auto-fill,minmax(clamp(8rem,11cqw,10.5rem),1fr))] gap-x-4 gap-y-6",
  default: "grid grid-cols-[repeat(auto-fill,minmax(clamp(10rem,14cqw,13rem),1fr))] gap-x-6 gap-y-8",
  large: "grid grid-cols-[repeat(auto-fill,minmax(clamp(12.5rem,17cqw,16rem),1fr))] gap-x-6 gap-y-8",
};

/** Shared cover grid: as many columns of the chosen cover size as fit, one baseline per row. */
export const useGridClass = () => GRID[useAtomValue(settingsAtom).manga_card_size] ?? GRID.default;
