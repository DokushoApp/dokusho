import React from "react";
import {useAtom, useAtomValue} from "jotai";
import {focusAtom} from "jotai-optics";
import {categoriesAtom, libraryLandingAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {Switch} from "@/components/ui/switch";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import SettingRow, {CONTROL, SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";

const defaultShelfAtom = focusAtom(settingsAtom, optic => optic.prop("default_category"));
const showContinueAtom = focusAtom(settingsAtom, optic => optic.prop("show_continue"));
const showFavouritesAtom = focusAtom(settingsAtom, optic => optic.prop("show_favourites"));

export const Choice = ({id, value, onChange, options}) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger id={id} className={CONTROL}><SelectValue/></SelectTrigger>
    <SelectContent>
      {options.map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
    </SelectContent>
  </Select>
);

/** Shown in the Shelves tab, above the list. */
export const DefaultShelf = () => {
  const [defaultShelf, setDefaultShelf] = useAtom(defaultShelfAtom);
  const shelves = useAtomValue(categoriesAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  return (
    <SettingRow label="Default shelf" description="New series and imported folders go here. It can't be deleted." htmlFor="defaultShelf">
      <Choice id="defaultShelf" value={defaultShelf} onChange={v => { setDefaultShelf(v); saveSettings(); }}
              options={shelves.map(s => [s.id, s.name])}/>
    </SettingRow>
  );
};

const LibrarySettings = () => {
  const [landing, setLanding] = useAtom(libraryLandingAtom);
  const [showContinue, setShowContinue] = useAtom(showContinueAtom);
  const [showFavourites, setShowFavourites] = useAtom(showFavouritesAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const save = (setter) => (value) => { setter(value); saveSettings(); };

  return (
    <SettingsSection>
      <SettingsGroup title="Tabs">
        <SettingRow label="Continue" description="A Library tab with the series you're in the middle of, last read first." htmlFor="showContinue">
          <Switch id="showContinue" checked={showContinue} onCheckedChange={save(setShowContinue)}/>
        </SettingRow>
        <SettingRow label="Favourites" description="A Library tab with the series you marked with the heart, whatever shelf they're on." htmlFor="showFavourites">
          <Switch id="showFavourites" checked={showFavourites} onCheckedChange={save(setShowFavourites)}/>
        </SettingRow>
        {showContinue && (
          <SettingRow label="Opens on" description="The default shelf, or the series you're in the middle of." htmlFor="landing">
            <Choice id="landing" value={landing} onChange={save(setLanding)}
                    options={[["shelf", "Default shelf"], ["continue", "Continue reading"]]}/>
          </SettingRow>
        )}
      </SettingsGroup>
    </SettingsSection>
  );
};

export default LibrarySettings;
