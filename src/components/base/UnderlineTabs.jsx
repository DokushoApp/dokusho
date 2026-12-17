import React from "react";
import {cn} from "@/lib/utils";

/** Sections of one screen (Browse modes, Settings pages): text tabs over a hairline, the active one underlined
 *  in shu. Scrolls sideways when narrow. Library shelves are filters, not sections: they use ShelfChips. */
const UnderlineTabs = ({items, value, onChange, label}) => (
  <div role="tablist" aria-label={label} className="no-scrollbar flex gap-6 overflow-x-auto border-b">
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
            "-mb-px shrink-0 border-b-2 pb-3 text-sm whitespace-nowrap transition-colors disabled:opacity-40",
            active ? "border-shu font-bold text-foreground" : "border-transparent font-medium text-muted-foreground hover:text-foreground"
          )}
        >
          {item.label}
          {item.count != null && <span className="ml-1.5 text-xs font-medium tabular-nums text-dim">{item.count}</span>}
        </button>
      );
    })}
  </div>
);

export default UnderlineTabs;
