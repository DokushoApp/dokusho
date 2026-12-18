import React, {useState} from "react";
import {useAtomValue, useSetAtom} from "jotai";
import {invoke} from "@tauri-apps/api/core";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import SettingRow, {SettingsGroup} from "@/components/settings/SettingRow.jsx";
import {ExploreDatabaseRow} from "@/components/settings/ExtensionSettings.jsx";
import {linkTrackersAtom, trackingAtom, updateTrackingAtom} from "@/store/tracking.js";
import {mangaListAtom} from "@/store/library.js";
import {seriesKey} from "@/store/reads.js";
import {TRACKERS, trackerOf} from "@/lib/trackers.js";

/** Username/email + password → Rust logs in and keeps the token in the keychain; only {name, user_id} comes back. */
const LoginDialog = ({tracker, onClose}) => {
  const update = useSetAtom(updateTrackingAtom);
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState({}); // {busy} | {error}
  const submit = async (e) => {
    e.preventDefault();
    setState({busy: true});
    try {
      const account = await invoke("tracker_login", {tracker: tracker.id, username: user.trim(), password});
      await update(t => ({...t, accounts: {...t.accounts, [tracker.id]: account}}));
      onClose();
    } catch (err) {
      setState({error: String(err)});
    }
  };
  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>Log in to {tracker.name}</DialogTitle>
            <DialogDescription>Your password goes to {tracker.name} only. Dokusho keeps the login in the system keychain.</DialogDescription>
          </DialogHeader>
          <Input autoFocus value={user} onChange={e => setUser(e.target.value)} placeholder={tracker.login} aria-label={tracker.login} autoComplete="username"/>
          <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" aria-label="Password" autoComplete="current-password"/>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={state.busy || !user.trim() || !password}>{state.busy ? "Logging in…" : "Log in"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

/** Pick a series' entry on a tracker (search by title, editable). */
const LinkDialog = ({tracker, series, onClose}) => {
  const linkTrackers = useSetAtom(linkTrackersAtom);
  const [query, setQuery] = useState(series.title);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const search = (e) => {
    e?.preventDefault();
    setResults(null); setError(null);
    tracker.search(query.trim()).then(setResults).catch(err => setError(String(err)));
  };
  React.useEffect(search, []);
  const pick = (r) => { linkTrackers({key: seriesKey(series), entries: {[tracker.id]: {id: r.id, title: r.title}}}); onClose(); };
  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="flex max-h-[80vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{series.title} on {tracker.name}</DialogTitle>
          <DialogDescription>Pick its entry. Reading progress goes there from now on.</DialogDescription>
        </DialogHeader>
        <form onSubmit={search} className="flex gap-2">
          <Input value={query} onChange={e => setQuery(e.target.value)} aria-label="Title to search for" className="flex-1"/>
          <Button type="submit" variant="outline">Search</Button>
        </form>
        <ul className="-mx-6 min-h-24 overflow-y-auto px-6">
          {error ? <li className="py-4 text-sm text-muted-foreground">{error}</li>
            : results === null ? <li className="py-4 text-sm text-muted-foreground">Searching…</li>
            : results.length === 0 ? <li className="py-4 text-sm text-muted-foreground">Nothing found. Try another title.</li>
            : results.map(r => (
              <li key={r.id}>
                <button type="button" onClick={() => pick(r)} className="flex w-full items-baseline justify-between gap-3 border-b py-2.5 text-left text-sm hover:bg-accent/50">
                  <span className="truncate font-bold">{r.title}</span><span className="shrink-0 text-meta text-muted-foreground">{r.year}</span>
                </button>
              </li>
            ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
};

/** Settings → Tracking: tracker accounts, and library series whose last sync failed or isn't linked. */
/** Sources → More options. */
export const LaterTrackersRow = () => (
  <SettingRow label="AniList and MyAnimeList" description="Explore reads them already. Syncing needs an app registration with each site; it comes later." keywords="tracker sync">
    <span className="text-sm text-dim">Read-only</span>
  </SettingRow>
);

export default function TrackingSettings() {
  const tracking = useAtomValue(trackingAtom);
  const update = useSetAtom(updateTrackingAtom);
  const library = useAtomValue(mangaListAtom);
  const [login, setLogin] = useState(null);
  const [linking, setLinking] = useState(null); // {tracker, series}

  const logout = async (id) => {
    await invoke("tracker_logout", {tracker: id}).catch(() => {});
    update(t => { const {[id]: _, ...accounts} = t.accounts; return {...t, accounts}; });
  };
  const problems = library.flatMap(series => Object.entries(tracking.last[seriesKey(series)] ?? {})
    .filter(([id, r]) => r.error && tracking.accounts[id])
    .map(([id, r]) => ({series, tracker: trackerOf(id), error: r.error})));

  return (
    <>
      <SettingsGroup title="Explore and tracking" description="Explore lists series from open databases. Logged in to one, Dokusho moves your progress forward there when you finish a chapter of a series in your library.">
        <ExploreDatabaseRow/>
        {TRACKERS.map(t => {
          const account = tracking.accounts[t.id];
          return (
            <SettingRow key={t.id} label={t.name} description={account ? `Logged in as ${account.name}` : "Not logged in"} keywords="tracker sync login">
              {account
                ? <Button variant="outline" onClick={() => logout(t.id)}>Log out</Button>
                : <Button variant="outline" onClick={() => setLogin(t)}>Log in</Button>}
            </SettingRow>
          );
        })}
      </SettingsGroup>

      {problems.length > 0 && (
        <SettingsGroup title="Needs attention" description="These series didn’t sync last time.">
          {problems.map(({series, tracker, error}) => (
            <SettingRow key={`${seriesKey(series)}-${tracker.id}`} label={series.title} description={`${tracker.name}: ${error}`}>
              <Button variant="outline" onClick={() => setLinking({tracker, series})}>
                {tracking.links[seriesKey(series)]?.[tracker.id] ? "Change entry" : "Link…"}
              </Button>
            </SettingRow>
          ))}
        </SettingsGroup>
      )}

      {login && <LoginDialog tracker={login} onClose={() => setLogin(null)}/>}
      {linking && <LinkDialog {...linking} onClose={() => setLinking(null)}/>}
    </>
  );
}
