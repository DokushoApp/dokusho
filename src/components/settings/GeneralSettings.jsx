import React from "react";
import {useAtom, useAtomValue} from "jotai";
import {focusAtom} from "jotai-optics";
import {categoriesAtom, libraryLandingAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {Switch} from "@/components/ui/switch";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import SettingRow, {CONTROL, SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";
import ShelfList from "@/components/settings/ShelfList.jsx";
import ThemeSettings from "@/components/settings/ThemeSettings.jsx";
import {IS_MAC} from "@/lib/utils";

const themeAtom = focusAtom(settingsAtom, optic => optic.prop("theme"));
const defaultShelfAtom = focusAtom(settingsAtom, optic => optic.prop("default_category"));
const glassAtom = focusAtom(settingsAtom, optic => optic.prop("frosted_glass"));
const showContinueAtom = focusAtom(settingsAtom, optic => optic.prop("show_continue"));
const showFavouritesAtom = focusAtom(settingsAtom, optic => optic.prop("show_favourites"));

const Choice = ({id, value, onChange, options}) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger id={id} className={CONTROL}><SelectValue/></SelectTrigger>
    <SelectContent>
      {options.map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
    </SelectContent>
  </Select>
);

const GeneralSettings = () => {
  const [theme, setTheme] = useAtom(themeAtom);
  const [landing, setLanding] = useAtom(libraryLandingAtom);
  const [defaultShelf, setDefaultShelf] = useAtom(defaultShelfAtom);
  const [glass, setGlass] = useAtom(glassAtom);
  const [showContinue, setShowContinue] = useAtom(showContinueAtom);
  const [showFavourites, setShowFavourites] = useAtom(showFavouritesAtom);
  const shelves = useAtomValue(categoriesAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const save = (setter) => (value) => { setter(value); setTimeout(() => saveSettings(), 0); };

  return (
    <SettingsSection>
      <SettingsGroup title="Appearance">
        <SettingRow label="Mode" description="Which version of the theme shows: follow your system, or always dark or light." htmlFor="theme">
          <Choice id="theme" value={theme} onChange={save(setTheme)}
                  options={[["system", "System"], ["dark", "Dark"], ["light", "Light"]]}/>
        </SettingRow>
        <ThemeSettings/>
        {IS_MAC && (
          <SettingRow label="Frosted glass" description="Let the desktop show through the window, blurred. The reader always stays solid." htmlFor="glass">
            <Switch id="glass" checked={glass} onCheckedChange={save(setGlass)}/>
          </SettingRow>
        )}
      </SettingsGroup>

      <SettingsGroup title="Library">
        {showContinue && (
          <SettingRow label="Opens on" description="The default shelf, or the series you're in the middle of." htmlFor="landing">
            <Choice id="landing" value={landing} onChange={save(setLanding)}
                    options={[["shelf", "Default shelf"], ["continue", "Continue reading"]]}/>
          </SettingRow>
        )}
        <SettingRow label="Default shelf" description="New series and imported folders go here." htmlFor="defaultShelf">
          <Choice id="defaultShelf" value={defaultShelf} onChange={save(setDefaultShelf)}
                  options={shelves.map(s => [s.id, s.name])}/>
        </SettingRow>
        <SettingRow label="Continue tab" description="A Library tab with the series you're in the middle of, last read first." htmlFor="showContinue">
          <Switch id="showContinue" checked={showContinue} onCheckedChange={save(setShowContinue)}/>
        </SettingRow>
        <SettingRow label="Favourites tab" description="A Library tab with the series you marked with the heart, whatever shelf they're on." htmlFor="showFavourites">
          <Switch id="showFavourites" checked={showFavourites} onCheckedChange={save(setShowFavourites)}/>
        </SettingRow>
      </SettingsGroup>

      <SettingsGroup title="Shelves" description="Drag to reorder. Click a name to rename it.">
        <ShelfList/>
      </SettingsGroup>
    </SettingsSection>
  );
};

export default GeneralSettings;
