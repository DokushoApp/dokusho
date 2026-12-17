import React, {useState} from "react";
import {useAtom} from "jotai";
import {focusAtom} from "jotai-optics";
import {Plus, RefreshCw, Trash2} from "lucide-react";

import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import {Slider} from "@/components/ui/slider";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import SettingRow, {CONTROL, SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";
import {communitySourcesAtom, extensionReposAtom, saveSettingsAtom, settingsAtom} from "@/store/settings";
import {DEFAULT_REPO} from "@/lib/sources";
import useRepoSources from "@/hooks/useRepoSources.js";

const field = (name) => focusAtom(settingsAtom, optic => optic.prop(name));
const ATOMS = Object.fromEntries(
  ["reader_auto_detect", "reader_background", "reader_dim", "reader_click_turn", "reader_preload", "webtoon_width", "webtoon_gap"].map(n => [n, field(n)])
);

/** The user's own repos: name and size, or why one didn't load; add and remove. */
const RepoList = () => {
  const [repos, setRepos] = useAtom(extensionReposAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const {results, loading, refresh} = useRepoSources(repos);
  const [newRepo, setNewRepo] = useState("");
  const [invalid, setInvalid] = useState(null);

  const save = (next) => { setRepos(next); setTimeout(() => saveSettings(), 0); };
  const add = () => {
    const url = newRepo.trim().replace(/[.,;]+$/, ""); // a URL pasted from a sentence often keeps its period
    if (!/^https?:\/\/.+/.test(url)) return setInvalid("Enter the full address, starting with https://");
    if (repos.includes(url)) return setInvalid("That repo is already added.");
    save([...repos, url]);
    setNewRepo("");
    setInvalid(null);
  };

  return (
    <>
      <ul aria-label="Repos">
        {repos.map(url => {
          const r = results.find(x => x.url === url);
          return (
            <li key={url} className="flex min-h-16 items-center gap-3 border-b py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">
                  {r?.name ?? (r?.error ? "Didn't load" : "Loading…")}
                  {url === DEFAULT_REPO && <span className="ml-2 text-meta font-medium text-muted-foreground">Official</span>}
                </p>
                <p className="truncate text-meta text-muted-foreground" title={url}>{url}</p>
                {r?.error
                  ? <p className="text-meta break-words text-destructive">Check the address, then load it again. ({r.error})</p>
                  : r && <p className="text-meta tabular-nums text-dim">{r.sources.length} {r.sources.length === 1 ? "source" : "sources"}</p>}
              </div>
              <Button size="icon" variant="ghost" className="hover:text-destructive" onClick={() => save(repos.filter(x => x !== url))} aria-label={`Remove repo ${url}`}>
                <Trash2/>
              </Button>
            </li>
          );
        })}
      </ul>
      <form className="border-b py-3" onSubmit={e => { e.preventDefault(); add(); }}>
        <div className="flex gap-2">
          <Input placeholder="https://…/index.json" value={newRepo} aria-label="Repo address" aria-invalid={!!invalid}
                 onChange={e => { setNewRepo(e.target.value); setInvalid(null); }}/>
          <Button type="submit" variant="outline" disabled={!newRepo.trim()}><Plus/>Add repo</Button>
          {repos.length > 0 && (
            <Button type="button" size="icon" variant="ghost" onClick={() => refresh()} disabled={loading} aria-label="Load repos again">
              <RefreshCw className={loading ? "animate-spin" : ""}/>
            </Button>
          )}
        </div>
        {invalid && <p role="alert" className="mt-2 text-meta text-destructive">{invalid}</p>}
      </form>
    </>
  );
};

const AdvancedSettings = () => {
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [community, setCommunity] = useAtom(communitySourcesAtom);
  const values = Object.fromEntries(Object.entries(ATOMS).map(([k, a]) => [k, useAtom(a)])); // fixed list: hook order is stable
  const get = (k) => values[k][0];
  const set = (k) => (v) => { values[k][1](v); setTimeout(() => saveSettings(), 0); };

  const choice = (id, k, options, parse = (v) => v) => (
    <Select value={String(get(k))} onValueChange={v => set(k)(parse(v))}>
      <SelectTrigger id={id} className={CONTROL}><SelectValue/></SelectTrigger>
      <SelectContent>{options.map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}</SelectContent>
    </Select>
  );

  return (
    <SettingsSection>
      <SettingsGroup title="Community sources">
        <SettingRow label="Use community repos" htmlFor="community"
                    description="Add source lists made by others, such as the .aix community repos. Their sources run inside Dokusho, so only add repos you trust.">
          <Switch id="community" checked={community} onCheckedChange={v => { setCommunity(v); setTimeout(() => saveSettings(), 0); }}/>
        </SettingRow>
        {community && <RepoList/>}
      </SettingsGroup>

      <SettingsGroup title="Reader" description="These apply to every series.">
        <SettingRow label="Detect reading mode" htmlFor="autoDetect"
                    description="Open webtoons in vertical scrolling and manga right to left by themselves, until you pick a mode for a series.">
          <Switch id="autoDetect" checked={get("reader_auto_detect")} onCheckedChange={set("reader_auto_detect")}/>
        </SettingRow>
        <SettingRow label="Page background" description="Around the pages, when they don't fill the window." htmlFor="background">
          {choice("background", "reader_background", [["theme", "Match theme"], ["black", "Black"], ["white", "White"]])}
        </SettingRow>
        <SettingRow label="Dim pages" description="Draws pages darker, for reading at night.">
          <div className={`flex ${CONTROL} items-center gap-3`}>
            <Slider min={0} max={60} step={5} value={[Math.round(get("reader_dim") * 100)]}
                    onValueChange={([v]) => set("reader_dim")(v / 100)} aria-label="Dim pages"/>
            <span className="w-11 text-right text-meta tabular-nums text-muted-foreground">{Math.round(get("reader_dim") * 100)}%</span>
          </div>
        </SettingRow>
        <SettingRow label="Click to turn pages" htmlFor="clickTurn"
                    description="Click the left or right third of a page to turn it. Off: clicks only show or hide the controls.">
          <Switch id="clickTurn" checked={get("reader_click_turn")} onCheckedChange={set("reader_click_turn")}/>
        </SettingRow>
        <SettingRow label="Pages to load ahead" description="More makes turning faster on slow sources, and uses more data." htmlFor="preload">
          {choice("preload", "reader_preload", [["2", "2 pages"], ["4", "4 pages"], ["8", "8 pages"]], Number)}
        </SettingRow>
        <SettingRow label="Webtoon width" description="How wide a vertical strip is drawn, before zoom." htmlFor="webtoonWidth">
          {choice("webtoonWidth", "webtoon_width", [["600", "Narrow"], ["720", "Medium"], ["960", "Wide"], ["full", "Full window"]])}
        </SettingRow>
        <SettingRow label="Space between webtoon pages" htmlFor="webtoonGap" description="A small gap where one image ends and the next begins.">
          <Switch id="webtoonGap" checked={get("webtoon_gap")} onCheckedChange={set("webtoon_gap")}/>
        </SettingRow>
      </SettingsGroup>
    </SettingsSection>
  );
};

export default AdvancedSettings;
