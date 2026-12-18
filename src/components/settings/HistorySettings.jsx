import React, {useState} from "react";
import {useAtom, useAtomValue, useSetAtom} from "jotai";
import {saveSettingsAtom, settingsAtom} from "@/store/settings";
import {removeHistoryAtom} from "@/store/history";
import {removeSessionsAtom, sessionsAtom} from "@/store/sessions";
import {Button} from "@/components/ui/button";
import {Switch} from "@/components/ui/switch";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import SettingRow, {SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";

const FIELDS = [
  ["history_show_chapters", "Chapters", "Ch 18 → 25 · 8 chapters"],
  ["history_show_time", "Time read", "42 min read. Breaks of 2 minutes or more aren't counted."],
  ["history_show_when", "When", "The time the session ended, like 21:40"],
  ["history_show_stopped", "Where you stopped", "Stopped at ch 25, p 12"],
];

/** Empties History after asking: every session and its reading data. Read marks and the library stay. */
const ClearHistory = () => {
  const sessions = useAtomValue(sessionsAtom);
  const removeSessions = useSetAtom(removeSessionsAtom);
  const clearLastRead = useSetAtom(removeHistoryAtom);
  const [asking, setAsking] = useState(false);
  const clear = async () => {
    setAsking(false);
    await removeSessions(sessions.map(s => s.id));
    await clearLastRead();
  };
  return (
    <SettingRow label="Clear history" description="Every session and its reading data. Chapters stay marked as read and your library doesn't change.">
      <Button size="sm" variant="outline" className="hover:text-destructive" disabled={!sessions.length} onClick={() => setAsking(true)}>
        {sessions.length ? "Clear history…" : "History is empty"}
      </Button>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear history?</DialogTitle>
            <DialogDescription>All {sessions.length} sessions leave History, with their reading time and events. Read marks and your library stay.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsking(false)}>Cancel</Button>
            <Button variant="destructive" onClick={clear}>Clear history</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingRow>
  );
};

const HistorySettings = () => {
  const [settings, setSettings] = useAtom(settingsAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  return (
    <SettingsSection>
      <SettingsGroup title="Each session shows">
        {FIELDS.map(([key, label, description]) => (
          <SettingRow key={key} label={label} description={description} htmlFor={key} keywords="history session row">
            <Switch id={key} checked={settings[key]} onCheckedChange={v => { setSettings(s => ({...s, [key]: v})); saveSettings(); }}/>
          </SettingRow>
        ))}
      </SettingsGroup>
      <SettingsGroup title="Remove" description="Sessions are removed only here, behind a row's ⋯ menu or right-click, and in Select. Every remove asks first.">
        <ClearHistory/>
      </SettingsGroup>
    </SettingsSection>
  );
};

export default HistorySettings;
