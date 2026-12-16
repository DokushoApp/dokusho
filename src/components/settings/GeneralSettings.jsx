import React from "react";
import {useAtom} from "jotai";
import {focusAtom} from "jotai-optics";
import {libraryLandingAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import SettingRow, {SettingsSection} from "@/components/settings/SettingRow.jsx";

const themeAtom = focusAtom(settingsAtom, optic => optic.prop("theme"));

const GeneralSettings = () => {
  const [theme, setTheme] = useAtom(themeAtom);
  const [landing, setLanding] = useAtom(libraryLandingAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const save = (setter) => (value) => { setter(value); setTimeout(() => saveSettings(), 0); };

  return (
    <SettingsSection>
      <SettingRow label="Theme" description="Follow your system, or keep Dokusho light or dark." htmlFor="theme">
        <Select value={theme} onValueChange={save(setTheme)}>
          <SelectTrigger id="theme" className="w-44"><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="system">System</SelectItem>
            <SelectItem value="dark">Dark</SelectItem>
            <SelectItem value="light">Light</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Library opens on" description="Your default shelf, or the series you're in the middle of." htmlFor="landing">
        <Select value={landing} onValueChange={save(setLanding)}>
          <SelectTrigger id="landing" className="w-44"><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="shelf">Default shelf</SelectItem>
            <SelectItem value="continue">Continue reading</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
    </SettingsSection>
  );
};

export default GeneralSettings;
