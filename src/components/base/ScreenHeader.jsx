import React, {useLayoutEffect, useRef} from "react";
import {useLocation, useNavigationType} from "react-router";

/** The one big heading every screen opens with; tools sit on the right and wrap below on narrow widths. */
const ScreenHeader = ({title, meta, children}) => (
  <header className="flex flex-wrap items-end gap-x-4 gap-y-4">
    <div className="flex min-w-0 items-baseline gap-3">
      <h1 className="text-display truncate">{title}</h1>
      {meta && <p className="text-meta text-muted-foreground whitespace-nowrap @max-3xl:hidden">{meta}</p>}
    </div>
    {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
  </header>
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

/** Shared cover grid: as many 140px+ columns as fit, one baseline per row. */
export const gridClass = "grid grid-cols-[repeat(auto-fill,minmax(8.75rem,1fr))] gap-x-6 gap-y-8";
