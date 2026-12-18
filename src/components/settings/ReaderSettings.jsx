import React from "react";
import {useGlobalReaderPrefs} from "@/hooks/useReaderPrefs.js";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Slider} from "@/components/ui/slider";
import SettingRow, {CONTROL} from "@/components/settings/SettingRow.jsx";
import {isStrip} from "@/lib/readingMode.js";

/** Reader rows. Without `prefs` they edit the defaults; the reader passes one series' prefs. */
const ReaderSettings = ({prefs}) => {
  const defaults = useGlobalReaderPrefs();
  const {mode, layout, fit, zoom, set} = prefs ?? defaults; // zoom: multiplier, 0.5–2
  const save = (field) => (value) => set(field, value);

  return (
    <>
      <SettingRow label="Reading direction" description="Right to left for most manga; webtoon scrolls vertically. Vertical scrolls manga pages, one under another." htmlFor="mode">
        <Select value={mode} onValueChange={save('mode')}>
          <SelectTrigger id="mode" className={CONTROL}><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="right-to-left">Right to left</SelectItem>
            <SelectItem value="left-to-right">Left to right</SelectItem>
            <SelectItem value="webtoon">Webtoon</SelectItem>
            <SelectItem value="vertical">Vertical</SelectItem>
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

const STRIP = [["label", "Label"], ["half", "Half screen"], ["full", "Full screen"], ["none", "Nothing"]];
const PAGED = [["label", "Label"], ["page", "Full page"], ["none", "Nothing"]];

/** What sits between one chapter and the next. Without `mode` both rows show (Settings); the reader passes its mode
 *  and shows only that mode's row. A gap or a missing chapter always shows, whatever is chosen. */
export const BetweenChapters = ({prefs, mode}) => {
  const defaults = useGlobalReaderPrefs();
  const {stripDivider, pagedDivider, set} = prefs ?? defaults;
  const row = (field, label, description, value, options) => (
    <SettingRow key={field} label={label} description={description} htmlFor={field}>
      <Select value={value} onValueChange={(v) => set(field, v)}>
        <SelectTrigger id={field} className={CONTROL}><SelectValue/></SelectTrigger>
        <SelectContent>{options.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}</SelectContent>
      </Select>
    </SettingRow>
  );
  return (
    <>
      {(!mode || isStrip(mode)) && row("stripDivider", mode ? "Between chapters" : "Webtoon and vertical",
        "In the scrolling strip: a one-line label, a card half or a whole window tall, or nothing.", stripDivider, STRIP)}
      {(!mode || !isStrip(mode)) && row("pagedDivider", mode ? "Between chapters" : "Paged manga",
        "Label: no stop, the chapter's name shows on its first page. Full page: a page that names the next chapter.", pagedDivider, PAGED)}
    </>
  );
};

export default ReaderSettings;
