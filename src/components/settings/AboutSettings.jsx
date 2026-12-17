import React, {useEffect, useState} from "react";
import {getVersion} from "@tauri-apps/api/app";
import {openUrl} from "@tauri-apps/plugin-opener";
import {ExternalLink} from "lucide-react";
import {Mark} from "@/components/base/AppSidebar.jsx";
import {Button} from "@/components/ui/button";
import SettingRow, {SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";

const REPO = "https://github.com/DokushoApp/dokusho";

const issueUrl = (kind, version) => {
  const body = kind === "bug"
    ? `Dokusho ${version || "?"}\n\nWhat happened:\n\nWhat you expected:\n\nSteps to make it happen again:\n1. `
    : `Dokusho ${version || "?"}\n\nWhat you'd like:\n\nWhy it would help your reading:\n`;
  const params = new URLSearchParams({labels: kind === "bug" ? "bug" : "enhancement", body});
  return `${REPO}/issues/new?${params}`;
};

const LinkRow = ({label, description, action, url}) => (
  <SettingRow label={label} description={description}>
    <Button size="sm" variant="outline" onClick={() => openUrl(url)}>{action}<ExternalLink/></Button>
  </SettingRow>
);

const AboutSettings = () => {
  const [version, setVersion] = useState("");
  useEffect(() => { getVersion().then(setVersion).catch(() => {}); }, []);

  return (
    <SettingsSection>
      <div className="flex items-start gap-4 pb-10">
        <Mark className="size-11 shrink-0"/>
        <div className="min-w-0">
          <p className="text-xl font-black tracking-tight">Dokusho <span className="font-medium text-dim">読書</span></p>
          <p className="mt-1 max-w-[52ch] text-sm text-muted-foreground">
            A manga reader for your desktop: local files and online sources in one library, and a reader that stays out of the way.
          </p>
          {version && <p className="mt-2 text-meta tabular-nums text-dim">Version {version}</p>}
        </div>
      </div>

      <SettingsGroup title="Help and feedback" description="Dokusho is open source. Reports and ideas go to its GitHub page.">
        <LinkRow label="Report a problem" description="Say what went wrong and how to make it happen again." action="Report" url={issueUrl("bug", version)}/>
        <LinkRow label="Request a feature" description="Something that would make reading better." action="Request" url={issueUrl("feature", version)}/>
        <LinkRow label="Issue tracker" description="See what's already reported and planned." action="Open" url={`${REPO}/issues`}/>
      </SettingsGroup>

      <SettingsGroup title="Project">
        <LinkRow label="Source code" description="Read the code, or build Dokusho yourself." action="View" url={REPO}/>
        <LinkRow label="Open-source notices" description="Licences of the code Dokusho includes." action="View" url={`${REPO}/blob/main/THIRD_PARTY_NOTICES.md`}/>
      </SettingsGroup>
    </SettingsSection>
  );
};

export default AboutSettings;
