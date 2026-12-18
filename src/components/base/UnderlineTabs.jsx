import React, {useLayoutEffect, useRef, useState} from "react";
import {cn} from "@/lib/utils";

/** Sections of one screen (Browse modes, Settings pages): text tabs over a hairline, the active one underlined
 *  in shu. One underline glides between tabs (transform and width, 300ms, the house curve) instead of jumping; it
 *  fades out when no tab is chosen (Settings while searching). Scrolls sideways when narrow. Library shelves are
 *  filters, not sections: they use ShelfChips. */
const UnderlineTabs = ({items, value, onChange, label, className}) => {
  const listRef = useRef(null);
  const [bar, setBar] = useState(null); // {x, w} of the active tab
  const [ready, setReady] = useState(false); // no glide from nowhere on first paint

  useLayoutEffect(() => {
    const list = listRef.current;
    const measure = () => {
      const tab = list.querySelector('[aria-selected="true"]');
      setBar(tab ? {x: tab.offsetLeft, w: tab.offsetWidth} : null);
    };
    measure();
    const ro = new ResizeObserver(measure); // fonts and labels change widths
    ro.observe(list);
    const id = requestAnimationFrame(() => setReady(true));
    return () => { ro.disconnect(); cancelAnimationFrame(id); };
  }, [value, items.length]);

  return (
    <div ref={listRef} role="tablist" aria-label={label} className={cn("no-scrollbar relative flex gap-6 overflow-x-auto border-b", className)}>
      {items.map(item => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              "shrink-0 pb-3 text-sm whitespace-nowrap transition-colors disabled:opacity-40",
              active ? "font-bold text-foreground" : "font-medium text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
            {item.count != null && <span className="ml-1.5 text-xs font-medium tabular-nums text-dim">{item.count}</span>}
          </button>
        );
      })}
      <span aria-hidden
            className={cn("pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left bg-shu",
              ready && "transition-[transform,opacity] duration-300", bar ? "opacity-100" : "opacity-0")}
            style={bar ? {transform: `translateX(${bar.x}px) scaleX(${bar.w})`} : undefined}/>
    </div>
  );
};

export default UnderlineTabs;
