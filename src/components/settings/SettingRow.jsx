import React from "react";

/** One setting: label and help on the left, its control on the right; rows divide with hairlines. */
const SettingRow = ({label, description, htmlFor, children}) => (
  <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b py-3.5">
    <div className="min-w-0 flex-1 basis-60">
      <label htmlFor={htmlFor} className="text-sm font-bold">{label}</label>
      {description && <p className="mt-0.5 max-w-[68ch] text-meta text-muted-foreground">{description}</p>}
    </div>
    <div className="flex shrink-0 justify-end">{children}</div>
  </div>
);

/** Width every select in Settings shares, so the controls form one column. */
export const CONTROL = "w-48";

/** A titled group of rows. More air above the title than below. Rows divide with hairlines below each
 *  one, never above the first: the tab strip or the title already ends the space above. */
export const SettingsGroup = ({title, description, action, children}) => (
  <section className="flex flex-col [&+&]:mt-10">
    {(title || action) && (
      <header className="flex min-h-9 items-end justify-between gap-4">
        <div className="min-w-0">
          {title && <h2 className="text-xl font-bold">{title}</h2>}
          {description && <p className="mt-1 max-w-[68ch] text-meta text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
    )}
    <div className={title || action ? "mt-3" : ""}>{children}</div>
  </section>
);

export const SettingsSection = ({children}) => <div className="flex max-w-3xl flex-col pt-2">{children}</div>;

export default SettingRow;
