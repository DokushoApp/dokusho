import React, {forwardRef} from "react";
import {Search} from "lucide-react";
import {Input} from "@/components/ui/input";
import {cn} from "@/lib/utils";

/**
 * A screen's search (DESIGN.md → Scrolling): always open, the soft field of the chapter search (36px, full radius,
 * raised fill, no border, leading icon). `className` sets its width; `hint` (e.g. ⌘K) sits at the right end.
 */
const SearchField = forwardRef(function SearchField({value, onChange, label, placeholder, hint, className, ...props}, ref) {
  return (
    <div className={cn("relative h-9 shrink-0", className)}>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"/>
      <Input ref={ref} type="search" value={value} onChange={onChange} aria-label={label} placeholder={placeholder}
             className={cn("h-9 appearance-none rounded-full border-0 bg-muted pr-3 pl-9 shadow-none",
               "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none", hint && "pr-12")}
             {...props}/>
      {hint && (
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border px-1.5 py-0.5 text-[11px] text-dim @max-3xl:hidden">{hint}</kbd>
      )}
    </div>
  );
});

export default SearchField;
