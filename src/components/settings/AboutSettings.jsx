import React, {useEffect, useState} from "react";
import {getVersion} from "@tauri-apps/api/app";
import {openUrl} from "@tauri-apps/plugin-opener";
import {Mark} from "@/components/base/AppSidebar.jsx";
import SettingRow, {SettingsSection} from "@/components/settings/SettingRow.jsx";

const LINKS = [
  {label: "Source code", url: "https://github.com/uday-samsani/dokusho"},
  {label: "Website", url: "https://dokusho.app"},
];

const AboutSettings = () => {
  const [version, setVersion] = useState("");
  useEffect(() => { getVersion().then(setVersion).catch(() => {}); }, []);

  return (
    <SettingsSection>
      <div className="flex items-center gap-4 border-b py-5">
        <Mark className="size-11"/>
        <div>
          <p className="text-xl font-black tracking-tight">Dokusho <span className="font-medium text-dim">読書</span></p>
          <p className="text-meta text-muted-foreground">A manga reader for your desktop{version && ` · version ${version}`}</p>
        </div>
      </div>
      {LINKS.map(link => (
        <SettingRow key={link.url} label={link.label}>
          <button type="button" onClick={() => openUrl(link.url)} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {link.url.replace("https://", "")}
          </button>
        </SettingRow>
      ))}
    </SettingsSection>
  );
};

export default AboutSettings;
