import React from "react";
import {useAtom} from "jotai";
import {focusAtom} from "jotai-optics";
import {saveSettingsAtom, settingsAtom} from "@/store/settings";
import {Switch} from "@/components/ui/switch";
import SettingRow, {SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";
import ThemeSettings from "@/components/settings/ThemeSettings.jsx";
import {Choice} from "@/components/settings/LibrarySettings.jsx";
import {IS_MAC} from "@/lib/utils";

const themeAtom = focusAtom(settingsAtom, optic => optic.prop("theme"));
const glassAtom = focusAtom(settingsAtom, optic => optic.prop("frosted_glass"));
const coverSizeAtom = focusAtom(settingsAtom, optic => optic.prop("manga_card_size"));

const AppearanceSettings = () => {
  const [theme, setTheme] = useAtom(themeAtom);
  const [glass, setGlass] = useAtom(glassAtom);
  const [coverSize, setCoverSize] = useAtom(coverSizeAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const save = (setter) => (value) => { setter(value); saveSettings(); };

  return (
    <SettingsSection>
      <SettingsGroup title="Colours">
        <SettingRow label="Mode" description="Which version of the theme shows: follow your system, or always dark or light." htmlFor="theme">
          <Choice id="theme" value={theme} onChange={save(setTheme)}
                  options={[["system", "System"], ["dark", "Dark"], ["light", "Light"]]}/>
        </SettingRow>
        <ThemeSettings/>
      </SettingsGroup>

      {IS_MAC && (
        <SettingsGroup title="Window">
          <SettingRow label="Frosted glass" description="Let the desktop show through the window, blurred. The reader always stays solid." htmlFor="glass">
            <Switch id="glass" checked={glass} onCheckedChange={save(setGlass)}/>
          </SettingRow>
        </SettingsGroup>
      )}

      <SettingsGroup title="Covers">
        <SettingRow label="Cover size" description="How big covers are in Library and Browse. Smaller fits more in a row." htmlFor="coverSize">
          <Choice id="coverSize" value={coverSize === "medium" ? "default" : coverSize} onChange={save(setCoverSize)}
                  options={[["small", "Small"], ["default", "Medium"], ["large", "Large"]]}/>
        </SettingRow>
      </SettingsGroup>
    </SettingsSection>
  );
};

export default AppearanceSettings;
