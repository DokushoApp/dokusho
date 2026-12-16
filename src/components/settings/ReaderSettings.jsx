import React from "react";
import {useAtom} from "jotai";
import {readerFitAtom, readerPageLayoutAtom, readerZoomAtom, readingModeAtom, saveSettingsAtom} from "@/store/settings";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Slider} from "@/components/ui/slider";
import SettingRow, {SettingsSection} from "@/components/settings/SettingRow.jsx";

const ReaderSettings = () => {
  const [mode, setMode] = useAtom(readingModeAtom);
  const [layout, setLayout] = useAtom(readerPageLayoutAtom);
  const [fit, setFit] = useAtom(readerFitAtom);
  const [zoom, setZoom] = useAtom(readerZoomAtom); // multiplier, 0.5–2
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const save = (setter) => (value) => { setter(value); setTimeout(() => saveSettings(), 0); };

  return (
    <SettingsSection>
      <SettingRow label="Reading direction" description="Right to left for most manga; webtoon scrolls vertically." htmlFor="mode">
        <Select value={mode} onValueChange={save(setMode)}>
          <SelectTrigger id="mode" className="w-44"><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="right-to-left">Right to left</SelectItem>
            <SelectItem value="left-to-right">Left to right</SelectItem>
            <SelectItem value="webtoon">Webtoon</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Pages per screen" description="Two pages side by side suits wide windows." htmlFor="layout">
        <Select value={layout === "double" ? "double" : "one-page"} onValueChange={save(setLayout)}>
          <SelectTrigger id="layout" className="w-44"><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="one-page">One page</SelectItem>
            <SelectItem value="double">Two pages</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Fit" description="Also F in the reader." htmlFor="fit">
        <Select value={fit} onValueChange={save(setFit)}>
          <SelectTrigger id="fit" className="w-44"><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="height">Whole page</SelectItem>
            <SelectItem value="width">Fill the width</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Zoom" description="Also + and − in the reader; 0 resets.">
        <div className="flex w-56 items-center gap-3">
          <Slider min={50} max={200} step={10} value={[Math.round(zoom * 100)]}
                  onValueChange={([v]) => save(setZoom)(v / 100)} aria-label="Zoom"/>
          <span className="w-11 text-right text-meta tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
        </div>
      </SettingRow>
    </SettingsSection>
  );
};

export default ReaderSettings;
