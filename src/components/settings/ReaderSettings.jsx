import React from "react";
import {useGlobalReaderPrefs} from "@/hooks/useReaderPrefs.js";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Slider} from "@/components/ui/slider";
import SettingRow, {CONTROL} from "@/components/settings/SettingRow.jsx";

/** Reader rows. Without `prefs` they edit the defaults; the reader passes one series' prefs. */
const ReaderSettings = ({prefs}) => {
  const defaults = useGlobalReaderPrefs();
  const {mode, layout, fit, zoom, set} = prefs ?? defaults; // zoom: multiplier, 0.5–2
  const save = (field) => (value) => set(field, value);

  return (
    <>
      <SettingRow label="Reading direction" description="Right to left for most manga; webtoon scrolls vertically." htmlFor="mode">
        <Select value={mode} onValueChange={save('mode')}>
          <SelectTrigger id="mode" className={CONTROL}><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="right-to-left">Right to left</SelectItem>
            <SelectItem value="left-to-right">Left to right</SelectItem>
            <SelectItem value="webtoon">Webtoon</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Pages per screen" description="Two pages side by side suits wide windows." htmlFor="layout">
        <Select value={layout === "double" ? "double" : "one-page"} onValueChange={save('layout')}>
          <SelectTrigger id="layout" className={CONTROL}><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="one-page">One page</SelectItem>
            <SelectItem value="double">Two pages</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Fit" description="Whole page, or the page as wide as the window. F switches it while reading." htmlFor="fit">
        <Select value={fit} onValueChange={save('fit')}>
          <SelectTrigger id="fit" className={CONTROL}><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="height">Whole page</SelectItem>
            <SelectItem value="width">Fill the width</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Zoom" description="+ and − change it while reading; 0 resets.">
        <div className={`flex ${CONTROL} items-center gap-3`}>
          <Slider min={50} max={200} step={10} value={[Math.round(zoom * 100)]}
                  onValueChange={([v]) => save('zoom')(v / 100)} aria-label="Zoom"/>
          <span className="w-11 text-right text-meta tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
        </div>
      </SettingRow>
    </>
  );
};

export default ReaderSettings;
