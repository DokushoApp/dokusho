import React, {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/core";
import {useAtom, useSetAtom} from "jotai";
import {focusAtom} from "jotai-optics";
import {appDataDir, join} from "@tauri-apps/api/path";
import {revealItemInDir} from "@tauri-apps/plugin-opener";
import {FolderOpen} from "lucide-react";

import {Button} from "@/components/ui/button";
import {Switch} from "@/components/ui/switch";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Slider} from "@/components/ui/slider";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import SettingRow, {CONTROL, SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";
import {defaultSettings, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {IS_MAC} from "@/lib/utils";
import {clearAnswerCache} from "@/lib/queryClient.js";

const field = (name) => focusAtom(settingsAtom, optic => optic.prop(name));
const ATOMS = Object.fromEntries(
  ["reader_auto_detect", "reader_background", "reader_dim", "reader_click_turn", "reader_preload", "reader_padding", "reader_chrome_delay", "webtoon_width", "webtoon_gap"].map(n => [n, field(n)])
);

/** Reader options that apply to every series (not per-series prefs): read, save, and a select for one of them. */
const useReaderOptions = () => {
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const values = Object.fromEntries(Object.entries(ATOMS).map(([k, a]) => [k, useAtom(a)])); // fixed list: hook order is stable
  const get = (k) => values[k][0];
  const set = (k) => (v) => { values[k][1](v); saveSettings(); };
  const choice = (id, k, options, parse = (v) => v) => (
    <Select value={String(get(k))} onValueChange={v => set(k)(parse(v))}>
      <SelectTrigger id={id} className={CONTROL}><SelectValue/></SelectTrigger>
      <SelectContent>{options.map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}</SelectContent>
    </Select>
  );
  return {get, set, choice};
};

/** The Reader tab's groups after its defaults. */
export const ReaderOptions = () => {
  const {get, set, choice} = useReaderOptions();
  return (
    <>
      <SettingsGroup title="Controls">
        <SettingRow label="Click to turn pages" htmlFor="clickTurn"
                    description="Click the left or right third of a page to turn it. Off: clicks only show or hide the controls.">
          <Switch id="clickTurn" checked={get("reader_click_turn")} onCheckedChange={set("reader_click_turn")}/>
        </SettingRow>
        <SettingRow label="Hide controls after" description="How long the reader's bars stay once the pointer stops moving." htmlFor="chromeDelay">
          {choice("chromeDelay", "reader_chrome_delay", [["1000", "1 second"], ["2000", "2 seconds"], ["4000", "4 seconds"]], Number)}
        </SettingRow>
      </SettingsGroup>

      <SettingsGroup title="Page">
        <SettingRow label="Page background" description="Around the pages, when they don't fill the window." htmlFor="background">
          {choice("background", "reader_background", [["theme", "Match theme"], ["black", "Black"], ["white", "White"]])}
        </SettingRow>
        <SettingRow label="Space around pages" description="A margin between the pages and the window's edges, in the paged modes.">
          <div className={`flex ${CONTROL} items-center gap-3`}>
            <Slider min={0} max={48} step={8} value={[get("reader_padding")]}
                    onValueChange={([v]) => set("reader_padding")(v)} aria-label="Space around pages"/>
            <span className="w-11 text-right text-meta tabular-nums text-muted-foreground">{get("reader_padding")} px</span>
          </div>
        </SettingRow>
        <SettingRow label="Dim pages" description="Draws pages darker, for reading at night.">
          <div className={`flex ${CONTROL} items-center gap-3`}>
            <Slider min={0} max={60} step={5} value={[Math.round(get("reader_dim") * 100)]}
                    onValueChange={([v]) => set("reader_dim")(v / 100)} aria-label="Dim pages"/>
            <span className="w-11 text-right text-meta tabular-nums text-muted-foreground">{Math.round(get("reader_dim") * 100)}%</span>
          </div>
        </SettingRow>
      </SettingsGroup>

      <SettingsGroup title="Webtoon">
        <SettingRow label="Strip width" description="How wide a webtoon strip is drawn, before zoom. Vertical sizes each page to the window's height." htmlFor="webtoonWidth">
          {choice("webtoonWidth", "webtoon_width", [["600", "Narrow"], ["720", "Medium"], ["960", "Wide"], ["full", "Full window"]])}
        </SettingRow>
        <SettingRow label="Space between pages" htmlFor="webtoonGap" description="A small gap where one image ends and the next begins.">
          <Switch id="webtoonGap" checked={get("webtoon_gap")} onCheckedChange={set("webtoon_gap")}/>
        </SettingRow>
      </SettingsGroup>
    </>
  );
};

// What a reset keeps: things the user made or typed, not preferences.
const KEEP = ["categories", "default_category", "library_tab_order", "custom_themes", "extension_repos", "community_sources", "series_reader"];

export const megabytes = (n) => `${Math.round(n / 1048576)} MB`;

/** Covers and pages kept on disk (src-tauri/src/image_cache.rs): its size, and a way to empty it. */
const ImageCacheRow = () => {
  const [size, setSize] = useState(null);
  useEffect(() => { invoke("image_cache_size").then(setSize).catch(() => {}); }, []);
  return (
    <SettingRow label="Image cache" keywords="storage disk space covers pages clear"
                description={`Covers and pages you've seen, kept so they open at once. Up to 512 MB; the oldest go first.${size != null ? ` Now ${megabytes(size)}.` : ""}`}>
      <Button size="sm" variant="outline" disabled={!size} onClick={() => invoke("image_cache_clear").then(() => setSize(0))}>Clear</Button>
    </SettingRow>
  );
};

/** Series pages, chapter lists and Explore lists kept in cache.redb (lib/queryClient.js): its size, and a way to empty it. */
const AnswerCacheRow = () => {
  const [size, setSize] = useState(null);
  useEffect(() => { invoke("cache_size").then(setSize).catch(() => {}); }, []);
  return (
    <SettingRow label="Data cache" keywords="storage disk space series chapters explore lists clear refresh"
                description={`Series pages, chapter lists and Explore lists, kept so they open at once and fetched again when old. Kept up to 7 days.${size != null ? ` Now ${megabytes(size)}.` : ""}`}>
      <Button size="sm" variant="outline" disabled={!size} onClick={() => clearAnswerCache().then(() => invoke("cache_size")).then(setSize)}>Clear</Button>
    </SettingRow>
  );
};

/** Data: open the folder with dokusho.db (library, settings, history); put preferences back to their defaults. */
const DataRows = () => {
  const setSettings = useSetAtom(settingsAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(null);

  const openFolder = async () => {
    setError(null);
    try { await revealItemInDir(await join(await appDataDir(), "dokusho.db")); }
    catch (err) { setError(`Couldn't open the folder. (${err})`); }
  };
  const reset = () => {
    setSettings(s => ({...defaultSettings, ...Object.fromEntries(KEEP.filter(k => k in s).map(k => [k, s[k]]))}));
    saveSettings();
    setAsking(false);
  };

  return (
    <>
      <SettingRow label="Data folder" description="Where your library, settings and history are saved. Copy it to back them up.">
        <Button size="sm" variant="outline" onClick={openFolder}><FolderOpen/>{IS_MAC ? "Show in Finder" : "Show folder"}</Button>
      </SettingRow>
      {error && <p role="alert" className="pt-2 text-meta text-destructive">{error}</p>}
      <ImageCacheRow/>
      <AnswerCacheRow/>
      <SettingRow label="Reset settings" description="Puts every preference back to how it started. Your library, shelves, themes you made, repos and per-series reader choices stay.">
        <Button size="sm" variant="outline" className="hover:text-destructive" onClick={() => setAsking(true)}>Reset…</Button>
      </SettingRow>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset settings?</DialogTitle>
            <DialogDescription>Appearance, Library tabs, reader defaults and the other preferences go back to how they started. Your library, shelves, themes you made, repos and per-series reader choices stay.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsking(false)}>Cancel</Button>
            <Button variant="destructive" onClick={reset}>Reset settings</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

const AdvancedSettings = () => {
  const {get, set, choice} = useReaderOptions();
  return (
    <SettingsSection>
      <SettingsGroup title="Reader">
        <SettingRow label="Detect reading mode" htmlFor="autoDetect"
                    description="Open webtoons in vertical scrolling and manga right to left by themselves, until you pick a mode for a series.">
          <Switch id="autoDetect" checked={get("reader_auto_detect")} onCheckedChange={set("reader_auto_detect")}/>
        </SettingRow>
        <SettingRow label="Pages to load ahead" description="More makes turning faster on slow sources, and uses more data." htmlFor="preload">
          {choice("preload", "reader_preload", [["2", "2 pages"], ["4", "4 pages"], ["8", "8 pages"]], Number)}
        </SettingRow>
      </SettingsGroup>

      <SettingsGroup title="Data">
        <DataRows/>
      </SettingsGroup>
    </SettingsSection>
  );
};

export default AdvancedSettings;
