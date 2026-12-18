import React, {useState} from "react";
import {useAtom, useAtomValue} from "jotai";
import {invoke} from "@tauri-apps/api/core";
import {Plus, RefreshCw, Trash2} from "lucide-react";

import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import SettingRow, {SettingsGroup, SettingsSection, useSettingMatch} from "@/components/settings/SettingRow.jsx";
import {communitySourcesAtom, extensionReposAtom, saveSettingsAtom} from "@/store/settings";
import {DEFAULT_REPO} from "@/lib/sources";
import useRepoSources from "@/hooks/useRepoSources.js";
import {extensionsAtom} from "@/store/extensions";
import {repoProblem, shortRepoUrl} from "@/lib/repos.js";

const same = (a, b) => a.replace(/\/+$/, "") === b.replace(/\/+$/, "");

/** The user's repos, as they really are: name, sources, installed, languages, or in plain words why one didn't load.
 *  A new repo is loaded before it's added, so the list only holds repos that worked once. */
const RepoList = () => {
  const [repos, setRepos] = useAtom(extensionReposAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const installed = useAtomValue(extensionsAtom);
  const {results, loading, refresh} = useRepoSources(repos);
  const [newRepo, setNewRepo] = useState("");
  const [invalid, setInvalid] = useState(null);
  const [checking, setChecking] = useState(false);
  const shown = useSettingMatch("Repos repo address add remove reload", ...repos);

  const save = (next) => { setRepos(next); saveSettings(); };
  const add = async () => {
    const url = newRepo.trim().replace(/[.,;]+$/, ""); // a URL pasted from a sentence often keeps its period
    if (!/^https?:\/\/.+/.test(url)) return setInvalid("Enter the full address, starting with https://");
    if (repos.some(r => same(r, url))) return setInvalid("That repo is already added.");
    setChecking(true);
    setInvalid(null);
    try {
      await invoke("fetch_repo", {url});
      save([...repos, url]);
      setNewRepo("");
    } catch (err) {
      setInvalid(repoProblem(err));
    } finally {
      setChecking(false);
    }
  };

  if (!shown) return null;
  return (
    <div data-setting>
      <ul aria-label="Repos">
        {repos.map(url => {
          const r = results.find(x => x.url === url);
          const mine = installed.filter(e => e.repo && same(e.repo, url)).length;
          const languages = r ? new Set(r.sources.map(s => s.lang).filter(Boolean)).size : 0;
          const facts = r && !r.error && [
            `${r.sources.length} ${r.sources.length === 1 ? "source" : "sources"}`,
            mine > 0 && `${mine} installed`,
            languages > 1 && `${languages} languages`,
          ].filter(Boolean).join(" · ");
          return (
            <li key={url} className="flex min-h-16 items-center gap-3 border-b py-3">
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate text-sm font-bold">{r?.name ?? shortRepoUrl(url)}</span>
                  {url === DEFAULT_REPO && <span className="text-meta font-medium text-muted-foreground">Official</span>}
                </p>
                <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta text-muted-foreground">
                  {!r ? "Loading…" : r.error ? (
                    <>
                      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-destructive"/>
                      <span className="truncate" title={r.error}>{repoProblem(r.error)}</span>
                    </>
                  ) : <span className="truncate tabular-nums">{facts}</span>}
                </p>
                {r?.name && <p className="truncate text-meta text-dim" title={url}>{shortRepoUrl(url)}</p>}
              </div>
              <Button size="icon" variant="ghost" className="hover:text-destructive" onClick={() => save(repos.filter(x => x !== url))}
                      aria-label={`Remove repo ${r?.name ?? shortRepoUrl(url)}`}>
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
          <Button type="submit" variant="outline" disabled={!newRepo.trim() || checking}>
            {checking ? <><RefreshCw className="animate-spin"/>Checking…</> : <><Plus/>Add repo</>}
          </Button>
          {repos.length > 0 && (
            <Button type="button" size="icon" variant="ghost" onClick={() => refresh()} disabled={loading} aria-label="Load repos again">
              <RefreshCw className={loading ? "animate-spin" : ""}/>
            </Button>
          )}
        </div>
        {invalid && <p role="alert" className="mt-2 text-meta text-destructive">{invalid}</p>}
      </form>
    </div>
  );
};

const RepoSettings = () => {
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [community, setCommunity] = useAtom(communitySourcesAtom);

  return (
    <SettingsSection>
      <SettingsGroup>
        <SettingRow label="Use community repos" htmlFor="community"
                    description="Add source lists made by others, such as the .aix community repos. Their sources run inside Dokusho, so only add repos you trust.">
          <Switch id="community" checked={community} onCheckedChange={v => { setCommunity(v); saveSettings(); }}/>
        </SettingRow>
        {community && <RepoList/>}
      </SettingsGroup>
    </SettingsSection>
  );
};

export default RepoSettings;
