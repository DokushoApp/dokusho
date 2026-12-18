import React, {useState} from "react";
import {useAtom, useAtomValue, useSetAtom} from "jotai";
import {focusAtom} from "jotai-optics";
import {categoriesAtom, libraryLandingAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {historyAtom, removeHistoryAtom} from "@/store/history";
import {Button} from "@/components/ui/button";
import {Switch} from "@/components/ui/switch";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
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

/** Empties the History screen after asking. Read marks and the library are separate files and stay. */
const ClearHistory = () => {
  const count = useAtomValue(historyAtom).length;
  const clear = useSetAtom(removeHistoryAtom);
  const [asking, setAsking] = useState(false);
  return (
    <SettingRow label="Clear reading history" description="Empties the History screen. Chapters stay marked as read and your library doesn't change.">
      <Button size="sm" variant="outline" className="hover:text-destructive" disabled={!count} onClick={() => setAsking(true)}>
        {count ? "Clear history" : "History is empty"}
      </Button>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear reading history?</DialogTitle>
            <DialogDescription>All {count} entries leave the History screen. Read marks, places in chapters and your library stay.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsking(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { clear(); setAsking(false); }}>Clear history</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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

      <SettingsGroup title="History">
        <ClearHistory/>
      </SettingsGroup>
    </SettingsSection>
  );
};

export default LibrarySettings;
