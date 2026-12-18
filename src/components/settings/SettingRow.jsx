import React, {createContext, useContext, useState} from "react";
import {ChevronDown} from "lucide-react";
import {cn} from "@/lib/utils";

/** The Settings search, lower-cased; "" = not searching. Rows that don't match hide; so do groups left empty. */
export const SettingsQuery = createContext("");

/** Whether a custom block (not a SettingRow) matches the search. Such a block also sets `data-setting` on its root. */
export const useSettingMatch = (...texts) => {
  const q = useContext(SettingsQuery);
  return !q || texts.join(" ").toLowerCase().includes(q);
};

/** One setting: label and help on the left, its control on the right; rows divide with hairlines. */
const SettingRow = ({label, description, htmlFor, keywords = "", children}) => {
  if (!useSettingMatch(label, description, keywords)) return null;
  return (
    <div data-setting className="flex min-h-16 flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b py-3.5">
      <div className="min-w-0 flex-1 basis-60">
        <label htmlFor={htmlFor} className="text-sm font-bold">{label}</label>
        {description && <p className="mt-0.5 max-w-[68ch] text-meta text-muted-foreground">{description}</p>}
      </div>
      <div className="flex shrink-0 justify-end">{children}</div>
    </div>
  );
};

/** Width every select in Settings shares, so the controls form one column. */
export const CONTROL = "w-48";

/** A titled group of rows. More air above the title than below. Rows divide with hairlines below each
 *  one, never above the first: the tab strip or the title already ends the space above. While searching, a group
 *  whose title matches shows all its rows, and a group with no matching row hides. */
export const SettingsGroup = ({id, title, description, action, children}) => {
  const q = useContext(SettingsQuery);
  const titleMatches = Boolean(q && title?.toLowerCase().includes(q));
  return (
    <section id={id} className={cn("flex scroll-mt-28 flex-col [&+&]:mt-10", q && !titleMatches && "[&:not(:has([data-setting]))]:hidden")}>
      {(title || description || action) && (
        <header className="flex min-h-9 items-end justify-between gap-4">
          <div className="min-w-0">
            {title && <h2 className="text-xl font-bold">{title}</h2>}
            {description && <p className="mt-1 max-w-[68ch] text-meta text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={title || description || action ? "mt-3" : ""}>
        {titleMatches ? <SettingsQuery.Provider value="">{children}</SettingsQuery.Provider> : children}
      </div>
    </section>
  );
};

/** Rarely changed rows, closed at the end of a tab. Search shows matching rows inside without opening it by hand;
 *  with no match it hides. */
export const MoreOptions = ({children}) => {
  const q = useContext(SettingsQuery);
  const [open, setOpen] = useState(false);
  const shown = open || Boolean(q);
  return (
    <section className={cn("mt-10 flex flex-col", q && "[&:not(:has([data-setting]))]:hidden")}>
      {!q && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}
                className="flex min-h-11 items-center gap-2 self-start rounded-md text-sm font-bold text-muted-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
          More options<ChevronDown aria-hidden className={cn("size-4 transition-transform duration-200", open && "rotate-180")}/>
        </button>
      )}
      {shown && <div className={q ? "" : "mt-2"}>{children}</div>}
    </section>
  );
};

export const SettingsSection = ({children}) => <div className="flex flex-col pt-2">{children}</div>;

export default SettingRow;
