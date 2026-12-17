import React from "react";
import {cn} from "@/lib/utils";

/** Two or three pages of one place (Installed / Available). The chosen one is the negative of the room. */
const Segmented = ({items, value, onChange, label}) => (
  <div role="tablist" aria-label={label} className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-lg border bg-card p-0.5">
    {items.map(item => {
      const active = item.id === value;
      return (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(item.id)}
          className={cn(
            "flex h-full items-center gap-1.5 rounded-md px-3 text-sm whitespace-nowrap transition-colors",
            active ? "bg-primary font-bold text-primary-foreground" : "font-medium text-muted-foreground hover:text-foreground"
          )}
        >
          {item.label}
          {item.count != null && <span className={cn("text-xs tabular-nums", active ? "opacity-80" : "text-dim")}>{item.count}</span>}
        </button>
      );
    })}
  </div>
);

export default Segmented;
