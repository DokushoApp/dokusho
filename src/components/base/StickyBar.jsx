import React, {useEffect, useRef, useState} from "react";
import {cn} from "@/lib/utils";

/** The screen's content column (same box as Screen's), for a full-bleed bar's contents. */
export const SCREEN_COLUMN = "mx-auto max-w-[110rem] px-5 sm:px-8 lg:px-11";

/**
 * A row of tools that sticks to the top of the page: a screen's tool row from the start, the chapter toolbar once reached (DESIGN.md → Interaction → Scrolling). Full bleed,
 * `.page-bar` (solid, or only a blur over glass, never a band of colour); a hairline fades in once it sticks. It sits
 * 1px above the scroller's top, so being clipped by that pixel is how it knows it is stuck: no marker element, which
 * would add a gap in the screens' flex columns. `inner` lays out the contents (default: the screen's column).
 * `pinned` (a screen's tool row, at the top): the page's scroll bar starts below it (--bar-h on the scroller).
 */
export default function StickyBar({children, className, inner = SCREEN_COLUMN, pinned = false}) {
  const ref = useRef(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(
      ([e]) => setStuck(e.intersectionRatio < 1 && e.boundingClientRect.top < (e.rootBounds?.top ?? 0) + 1),
      {root: el.closest("[data-scroller]"), threshold: 1});
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    const scroller = el.closest("[data-scroller]");
    if (!pinned || !scroller) return;
    const ro = new ResizeObserver(() => scroller.style.setProperty("--bar-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => { ro.disconnect(); scroller.style.removeProperty("--bar-h"); };
  }, [pinned]);

  return (
    <div ref={ref} className={cn("page-bar sticky -top-px z-10 mx-[calc(50%-50cqw)]",
      "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:transition-opacity after:duration-200",
      stuck ? "after:opacity-100" : "after:opacity-0", className)}>
      <div className={inner}>{children}</div>
    </div>
  );
}
