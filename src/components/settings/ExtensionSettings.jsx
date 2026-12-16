import React, {useCallback, useEffect, useMemo, useState} from "react";
import {useAtom} from "jotai";
import {invoke} from "@tauri-apps/api/core";
import {Plus, RefreshCw, Trash2} from "lucide-react";

import {Switch} from "@/components/ui/switch";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import UnderlineTabs from "@/components/base/UnderlineTabs.jsx";
import SettingRow, {SettingsSection} from "@/components/settings/SettingRow.jsx";
import {extensionReposAtom, saveSettingsAtom, showNsfwAtom} from "@/store/settings";
import {loadExtensionsAtom} from "@/store/extensions";

const ExtensionSettings = () => {
  const [repos, setRepos] = useAtom(extensionReposAtom);
  const [showNsfw, setShowNsfw] = useAtom(showNsfwAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [installed, reloadInstalled] = useAtom(loadExtensionsAtom);

  const [available, setAvailable] = useState([]); // repo entries, each with .repo
  const [repoErrors, setRepoErrors] = useState([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [busy, setBusy] = useState(null); // id being installed/removed
  const [error, setError] = useState(null);
  const [newRepo, setNewRepo] = useState("");
  const [tab, setTab] = useState(null);

  const save = (setter, value) => {
    setter(value);
    setTimeout(() => saveSettings(), 0);
  };

  const refreshRepos = useCallback(async () => {
    setLoadingRepos(true);
    const results = await Promise.allSettled(repos.map(url => invoke("fetch_repo", {url})));
    setAvailable(results.flatMap((r, i) =>
      r.status === "fulfilled" ? r.value.sources.map(s => ({...s, repo: repos[i]})) : []));
    setRepoErrors(results.flatMap((r, i) => r.status === "rejected" ? [`${repos[i]}: ${r.reason}`] : []));
    setLoadingRepos(false);
  }, [repos]);

  useEffect(() => {
    reloadInstalled();
    refreshRepos();
  }, [refreshRepos, reloadInstalled]);

  const installedById = useMemo(() => Object.fromEntries(installed.map(e => [e.id, e])), [installed]);
  // shortcut: any version difference counts as an update; compare semver if repos ever ship older versions.
  const updates = available.filter(s => installedById[s.id] && installedById[s.id].version !== s.version);
  const visible = available.filter(s => showNsfw || !s.nsfw);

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
  const remove = (id) => run(id, () => invoke("remove_extension", {extensionId: id}));

  const addRepo = () => {
    const url = newRepo.trim();
    if (!/^https?:\/\/.+/.test(url) || repos.includes(url)) return;
    save(setRepos, [...repos, url]);
    setNewRepo("");
  };

  const activeTab = tab ?? (installed.length ? "installed" : "available");
  const list = {installed, available: visible, updates}[activeTab];
  const emptyText = {
    installed: "No sources installed yet. Pick one from Available.",
    available: loadingRepos ? "Loading repos…" : "No sources in your repos.",
    updates: "Everything is up to date.",
  }[activeTab];

  const action = (s) => {
    const mine = installedById[s.id];
    const update = updates.find(u => u.id === s.id);
    if (activeTab !== "available" || mine) {
      return (
        <div className="flex gap-2">
          {update && <Button size="sm" onClick={() => install(update)} disabled={busy === s.id}>Update to {update.version}</Button>}
          {activeTab === "available"
            ? !update && <span className="text-meta text-dim">Installed</span>
            : <Button size="sm" variant="ghost" onClick={() => remove(s.id)} disabled={busy === s.id} aria-label={`Uninstall ${s.name}`}><Trash2/></Button>}
        </div>
      );
    }
    return <Button size="sm" variant="outline" onClick={() => install(s)} disabled={busy === s.id}>{busy === s.id ? "Installing…" : "Install"}</Button>;
  };

  return (
    <SettingsSection>
      {error && <p className="mb-4 rounded-lg border border-destructive/40 px-3 py-2 text-sm text-destructive">{error}</p>}

      <div className="flex items-end gap-4">
        <div className="min-w-0 flex-1">
          <UnderlineTabs
            label="Sources"
            value={activeTab}
            onChange={setTab}
            items={[
              {id: "installed", label: "Installed", count: installed.length},
              {id: "available", label: "Available"},
              {id: "updates", label: "Updates", count: updates.length || null},
            ]}
          />
        </div>
        <Button variant="ghost" size="icon" className="mb-1.5" onClick={refreshRepos} disabled={loadingRepos} aria-label="Refresh repos">
          <RefreshCw className={loadingRepos ? "animate-spin" : ""}/>
        </Button>
      </div>

      {activeTab === "available" && repoErrors.map(e => <p key={e} className="pt-3 text-meta break-words text-destructive">{e}</p>)}
      {list.length === 0 && <p className="py-8 text-sm text-muted-foreground">{emptyText}</p>}
      {list.map(s => (
        <div key={`${s.repo}:${s.id}`} className="flex items-center gap-3 border-b py-3.5">
          {/* shortcut: repo icons are remote and blocked by CSP; letter tile until icons are bundled or proxied */}
          <div aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg border bg-card text-sm font-black">{s.name[0]}</div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-sm font-bold">{s.name}</span>
              <span className="text-xs tabular-nums text-dim">v{s.version}</span>
              {s.lang && <span className="text-xs text-dim uppercase">{s.lang}</span>}
              {s.nsfw && <span className="text-xs font-bold text-shu">18+</span>}
            </div>
            {s.description && <p className="truncate text-meta text-muted-foreground">{s.description}</p>}
          </div>
          {action(s)}
        </div>
      ))}

      <h2 className="mt-10 text-xl font-bold">Repos</h2>
      <p className="mt-1 mb-2 text-meta text-muted-foreground">Links to index.json files that list sources. Only add repos you trust: their sources run inside Dokusho.</p>
      {repos.map(url => (
        <div key={url} className="flex items-center gap-2 border-b py-2.5">
          <span className="min-w-0 flex-1 truncate text-meta text-muted-foreground">{url}</span>
          <Button size="icon" variant="ghost" onClick={() => save(setRepos, repos.filter(r => r !== url))} aria-label="Remove repo"><Trash2/></Button>
        </div>
      ))}
      <div className="mt-3 flex gap-2">
        <Input placeholder="https://…/index.json" value={newRepo} aria-label="Repo URL"
               onChange={e => setNewRepo(e.target.value)} onKeyDown={e => e.key === "Enter" && addRepo()}/>
        <Button variant="outline" onClick={addRepo}><Plus/>Add repo</Button>
      </div>

      <div className="mt-8">
        <SettingRow label="Show 18+ sources" description="Lists adult sources in Available." htmlFor="show-nsfw">
          <Switch id="show-nsfw" checked={showNsfw} onCheckedChange={v => save(setShowNsfw, v)}/>
        </SettingRow>
      </div>
    </SettingsSection>
  );
};

export default ExtensionSettings;
