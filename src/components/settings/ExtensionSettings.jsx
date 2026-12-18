import React, {useEffect, useMemo, useState} from "react";
import {useAtom, useAtomValue, useSetAtom} from "jotai";
import {invoke} from "@tauri-apps/api/core";
import {RefreshCw, Search, Trash2} from "lucide-react";

import {Switch} from "@/components/ui/switch";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Skeleton} from "@/components/ui/skeleton";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import SettingRow, {CONTROL, SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";
import Segmented from "@/components/base/Segmented.jsx";
import {activeReposAtom, communitySourcesAtom, saveSettingsAtom, showNsfwAtom} from "@/store/settings";
import {loadExtensionsAtom} from "@/store/extensions";
import {exploreAtom, updateExploreAtom} from "@/store/explore.js";
import {DATABASES} from "@/lib/opendata/index.js";
import useRepoSources, {siteOf} from "@/hooks/useRepoSources.js";

const languageNames = new Intl.DisplayNames(["en"], {type: "language"});
export const languageName = (code) => {
  if (!code) return "";
  if (code === "multi" || code === "all") return "Multiple languages";
  try { return languageNames.of(code) ?? code; } catch { return code; }
};

const ROW = "flex min-h-16 items-center gap-3 border-b py-2.5";

/** One source: letter tile, name, a meta line, and its actions on the right. */
const SourceRow = ({source, down, meta, children}) => (
  <li className={ROW}>
    {/* shortcut: repo icons are remote and blocked by CSP; letter tile until icons are bundled or proxied */}
    <div aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg border bg-card text-sm font-black">{source.name[0]}</div>
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-bold">{source.name}</p>
      <p className="truncate text-meta text-muted-foreground">
        <span className="tabular-nums">v{source.version}</span>
        {source.lang && ` · ${languageName(source.lang)}`}
        {meta}
        {source.nsfw && <span className="font-bold text-foreground"> · 18+</span>}
        {down && <span className="text-destructive"> · Site not responding (HTTP {down.status})</span>}
      </p>
    </div>
    <div className="flex shrink-0 items-center gap-1">{children}</div>
  </li>
);

/** Sources → Content; Settings search shows it too. */
export const SourceContent = () => {
  const [showNsfw, setShowNsfw] = useAtom(showNsfwAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const database = useAtomValue(exploreAtom).database ?? "all";
  const updateExplore = useSetAtom(updateExploreAtom);
  return (
    <SettingsGroup title="Content">
      <SettingRow label="Show 18+ sources" htmlFor="show-nsfw" keywords="nsfw adult mature"
                  description="List sources marked 18+ under Available. Installed ones always show.">
        <Switch id="show-nsfw" checked={showNsfw} onCheckedChange={v => { setShowNsfw(v); saveSettings(); }}/>
      </SettingRow>
      <SettingRow label="Explore lists series from" htmlFor="explore-db" keywords="explore databases anilist mangaupdates kitsu myanimelist mal"
                  description="Where Explore finds series to show. They're matched to your sources when you open them.">
        <Select value={database} onValueChange={v => updateExplore(x => ({...x, database: v}))}>
          <SelectTrigger id="explore-db" className={CONTROL}><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All databases</SelectItem>
            {DATABASES.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </SettingRow>
    </SettingsGroup>
  );
};

const Empty = ({children}) => <p className="border-b py-5 text-sm text-muted-foreground">{children}</p>;

const ExtensionSettings = ({go}) => {
  const repos = useAtomValue(activeReposAtom);
  const community = useAtomValue(communitySourcesAtom);
  const showNsfw = useAtomValue(showNsfwAtom);
  const [installed, reloadInstalled] = useAtom(loadExtensionsAtom);
  const {available, results, loading, refresh, sites, checking, checkSites} = useRepoSources(repos);

  const [page, setPage] = useState(null); // "installed" | "available"; null = Installed when there is something
  const [busy, setBusy] = useState(null); // id being installed/removed, or "all"
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState("any");
  const [showDown, setShowDown] = useState(false);

  useEffect(() => { reloadInstalled(); }, [reloadInstalled]);
  useEffect(() => { checkSites(installed); }, [installed, checkSites]);

  const downOf = (s) => { const r = sites.get(siteOf(s)); return r && !r.ok ? r : null; };
  const installedIds = useMemo(() => new Set(installed.map(e => e.id)), [installed]);
  // shortcut: any version difference counts as an update; compare semver if repos ever ship older versions.
  const updateFor = useMemo(() => Object.fromEntries(
    available.filter(s => installedIds.has(s.id) && installed.find(e => e.id === s.id)?.version !== s.version).map(s => [s.id, s])
  ), [available, installed, installedIds]);
  const updates = Object.values(updateFor);

  const current = page ?? (installed.length ? "installed" : "available");
  const catalogue = available.filter(s => !installedIds.has(s.id) && (showNsfw || !s.nsfw));
  const pool = current === "installed" ? installed : catalogue;
  const languages = [...new Set(pool.map(s => s.lang).filter(Boolean))].sort((a, b) => languageName(a).localeCompare(languageName(b)));
  const q = query.trim().toLowerCase();
  const matches = (s) => (lang === "any" || s.lang === lang) && (!q || s.name.toLowerCase().includes(q));
  const mine = installed.filter(matches);
  const found = catalogue.filter(matches);
  const down = found.filter(downOf);
  const shown = showDown ? found : found.filter(s => !downOf(s));
  const filtering = Boolean(q) || lang !== "any";
  const listed = catalogue.length - catalogue.filter(downOf).length;
  const failedRepos = results.filter(r => r.error).length;

  const run = async (id, action) => {
    setBusy(id);
    setError(null);
    try {
      await action();
      await reloadInstalled();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(null);
    }
  };
  const install = (s) => run(s.id, () => invoke("install_extension", {repoUrl: s.repo, id: s.id}));
  const updateAll = () => run("all", async () => { for (const s of updates) await invoke("install_extension", {repoUrl: s.repo, id: s.id}); });
  const remove = (s) => run(s.id, () => invoke("remove_extension", {extensionId: s.id}));
  const switchTo = (id) => { setPage(id); setLang("any"); setShowDown(false); };

  const status = current === "installed"
    ? `${installed.length} ${installed.length === 1 ? "source" : "sources"}, shown in Browse.${updates.length ? ` ${updates.length} can be updated.` : ""}`
    : loading ? "Loading your repos…"
    : [`${listed} sources whose site responds`, checking && "checking sites…", failedRepos && `${failedRepos} ${failedRepos === 1 ? "repo" : "repos"} didn't load`].filter(Boolean).join(" · ");

  return (
    <SettingsSection>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Sources" value={current} onChange={switchTo} items={[
          {id: "installed", label: "Installed", count: installed.length},
          {id: "available", label: "Available", count: loading ? null : listed},
        ]}/>
        <div className="ml-auto">
          {current === "installed" ? updates.length > 0 && (
            <Button size="sm" variant="outline" onClick={updateAll} disabled={!!busy}>
              {busy === "all" ? "Updating…" : `Update all (${updates.length})`}
            </Button>
          ) : (
            <Button size="icon" variant="ghost" onClick={() => refresh({recheck: true})} disabled={loading || checking} aria-label="Check repos and sites again">
              <RefreshCw className={loading || checking ? "animate-spin" : ""}/>
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim"/>
          <Input value={query} onChange={e => setQuery(e.target.value)} aria-label="Search sources"
                 placeholder={current === "installed" ? "Search installed sources" : "Search available sources"} className="pl-9"/>
        </div>
        <Select value={lang} onValueChange={setLang}>
          <SelectTrigger className={CONTROL} aria-label="Language"><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="any">All languages</SelectItem>
            {languages.map(l => <SelectItem key={l} value={l}>{languageName(l)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <p className="pt-5 pb-2 text-meta text-muted-foreground">{status}</p>
      {error && <p role="alert" className="pb-3 text-sm text-destructive">{error}</p>}

      {current === "installed" ? (
        installed.length === 0 ? (
          <Empty>No sources yet. <Button variant="link" className="h-auto px-0" onClick={() => switchTo("available")}>Browse available sources</Button></Empty>
        ) : mine.length === 0 ? <Empty>No installed source matches.</Empty> : (
          <ul aria-label="Installed sources">
            {mine.map(s => {
              const update = updateFor[s.id];
              return (
                <SourceRow key={s.id} source={s} down={downOf(s)}>
                  {update && (
                    <Button size="sm" variant="outline" onClick={() => install(update)} disabled={!!busy}>
                      {busy === s.id ? "Updating…" : `Update to v${update.version}`}
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" className="hover:text-destructive" onClick={() => remove(s)} disabled={!!busy} aria-label={`Remove ${s.name}`}>
                    <Trash2/>
                  </Button>
                </SourceRow>
              );
            })}
          </ul>
        )
      ) : loading && available.length === 0 ? (
        <div aria-hidden>
          {[0, 1, 2].map(i => (
            <div key={i} className={ROW}>
              <Skeleton className="size-9 rounded-lg"/>
              <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-40"/><Skeleton className="h-3 w-24"/></div>
            </div>
          ))}
        </div>
      ) : shown.length === 0 ? (
        <Empty>
          {repos.length === 0 ? (community
              ? <>No repos yet. <Button variant="link" className="h-auto px-0" onClick={() => go("repos")}>Add one in Repos</Button></>
              : <>Community sources are off. <Button variant="link" className="h-auto px-0" onClick={() => go("repos")}>Turn them on in Repos</Button></>)
            : failedRepos === repos.length ? (community
              ? "None of your repos could be loaded. Check the addresses in Repos, or try again."
              : <>The official source list couldn't be loaded. <Button variant="link" className="h-auto px-0" onClick={() => go("repos")}>Turn on community sources in Repos</Button> to add another repo.</>)
            : filtering ? "No sources match. Try another name or language."
            : down.length ? "Every other source's site isn't responding right now."
            : "Every source in your repos is installed."}
        </Empty>
      ) : (
        <ul aria-label="Available sources">
          {shown.map(s => (
            <SourceRow key={`${s.repo}:${s.id}`} source={s} down={downOf(s)} meta={repos.length > 1 && s.repoName ? ` · ${s.repoName}` : null}>
              <Button size="sm" variant="outline" onClick={() => install(s)} disabled={!!busy}>
                {busy === s.id ? "Installing…" : "Install"}
              </Button>
            </SourceRow>
          ))}
        </ul>
      )}
      {current === "available" && down.length > 0 && (
        <Button variant="link" size="sm" className="mt-2 self-start px-0" onClick={() => setShowDown(v => !v)}>
          {showDown ? `Hide ${down.length} not responding` : `Show ${down.length} whose site isn't responding`}
        </Button>
      )}

      <div className="mt-10"><SourceContent/></div>
    </SettingsSection>
  );
};

export default ExtensionSettings;
