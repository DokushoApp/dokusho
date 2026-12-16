import React, {useState} from "react";
import {useAtom, useAtomValue} from "jotai";
import {focusAtom} from "jotai-optics";
import {categoriesAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {Button} from "@/components/ui/button";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import CategoryManager from "@/components/settings/CategoryManager";
import SettingRow, {SettingsSection} from "@/components/settings/SettingRow.jsx";

const defaultCategoryAtom = focusAtom(settingsAtom, optic => optic.prop("default_category"));

const LibrarySettings = () => {
  const [managerOpen, setManagerOpen] = useState(false);
  const categories = useAtomValue(categoriesAtom);
  const [defaultCategory, setDefaultCategory] = useAtom(defaultCategoryAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);

  return (
    <SettingsSection>
      <SettingRow label="Shelves" description={`${categories.length} shelves. Add, rename, reorder or delete them.`}>
        <Button variant="outline" onClick={() => setManagerOpen(true)}>Manage shelves</Button>
      </SettingRow>
      <SettingRow label="Default shelf" description="Where new series and imports go, and the shelf the library opens on." htmlFor="defaultShelf">
        <Select value={defaultCategory} onValueChange={(v) => { setDefaultCategory(v); setTimeout(() => saveSettings(), 0); }}>
          <SelectTrigger id="defaultShelf" className="w-44"><SelectValue/></SelectTrigger>
          <SelectContent>
            {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </SettingRow>
      <CategoryManager open={managerOpen} onClose={() => setManagerOpen(false)}/>
    </SettingsSection>
  );
};

export default LibrarySettings;
