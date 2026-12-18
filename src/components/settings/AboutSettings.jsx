import React, {useContext, useEffect, useState} from "react";
import {getVersion} from "@tauri-apps/api/app";
import {openUrl} from "@tauri-apps/plugin-opener";
import {ArrowUpRight} from "lucide-react";
import {Mark} from "@/components/base/AppSidebar.jsx";
import {SettingsQuery, SettingsSection, useSettingMatch} from "@/components/settings/SettingRow.jsx";

const REPO = "https://github.com/DokushoApp/dokusho";

const issueUrl = (kind, version) => {
  const body = kind === "bug"
    ? `Dokusho ${version || "?"}\n\nWhat happened:\n\nWhat you expected:\n\nSteps to make it happen again:\n1. `
    : `Dokusho ${version || "?"}\n\nWhat you'd like:\n\nWhy it would help your reading:\n`;
  const params = new URLSearchParams({labels: kind === "bug" ? "bug" : "enhancement", body});
  return `${REPO}/issues/new?${params}`;
};

/** A quiet link: label, an arrow that it opens in the browser; hover fills the row. */
const Link = ({label, keywords = "", url}) => {
  if (!useSettingMatch(label, keywords, "about help github")) return null;
  return (
    <li data-setting>
      <button type="button" onClick={() => openUrl(url)}
              className="-mx-3 flex h-11 w-[calc(100%+1.5rem)] items-center justify-between rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:bg-accent">
        {label}
        <ArrowUpRight aria-hidden className="size-4 text-dim"/>
      </button>
    </li>
  );
};

/** Mark, name and version, one line about it, then four links. Nothing else. */
const AboutSettings = () => {
  const [version, setVersion] = useState("");
  const searching = Boolean(useContext(SettingsQuery));
  useEffect(() => { getVersion().then(setVersion).catch(() => {}); }, []);

  return (
    <SettingsSection>
      {!searching && (
        <div className="flex items-center gap-4 pt-4 pb-10">
          <Mark className="size-12 shrink-0"/>
          <div className="min-w-0">
            <p className="text-lg font-black tracking-tight">Dokusho</p>
            <p className="text-meta text-muted-foreground">
              A manga reader for your desktop{version && <span className="tabular-nums text-dim"> · Version {version}</span>}
            </p>
          </div>
        </div>
      )}
      <ul aria-label="Links" className="max-w-sm">
        <Link label="Report a problem" keywords="bug issue feedback" url={issueUrl("bug", version)}/>
        <Link label="Request a feature" keywords="idea feedback" url={issueUrl("feature", version)}/>
        <Link label="Source code" keywords="open source code" url={REPO}/>
        <Link label="Open-source notices" keywords="licences licenses" url={`${REPO}/blob/main/THIRD_PARTY_NOTICES.md`}/>
      </ul>
    </SettingsSection>
  );
};

export default AboutSettings;
