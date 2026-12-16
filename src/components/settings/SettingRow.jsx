import React from "react";

/** One setting: label and help on the left, its control on the right; rows divide with hairlines. */
const SettingRow = ({label, description, htmlFor, children}) => (
  <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b py-4">
    <div className="min-w-0 max-w-md">
      <label htmlFor={htmlFor} className="text-sm font-bold">{label}</label>
      {description && <p className="mt-0.5 text-meta text-muted-foreground">{description}</p>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

export const SettingsSection = ({children}) => <div className="flex max-w-3xl flex-col">{children}</div>;

export default SettingRow;
