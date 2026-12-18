import React, {useEffect, useMemo, useState} from "react";
import {invoke} from "@tauri-apps/api/core";
import {useAtom, useAtomValue} from "jotai";
import {useNavigate} from "react-router";
import {saveSettingsAtom, settingsAtom} from "@/store/settings";
import {downloadedSeries, downloadsAtom} from "@/store/downloads.js";
import {Button} from "@/components/ui/button";
import {Switch} from "@/components/ui/switch";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import SettingRow, {CONTROL, MoreOptions, SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";
import {AnswerCacheRow, DataRows, ImageCacheRow, megabytes} from "@/components/settings/AdvancedSettings.jsx";

/** "1.2 GB" past a gigabyte, else megabytes. */
export const size = (n) => n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : megabytes(n);
const LIMITS = [0, 1, 2, 5, 10, 20, 50];

/** The download limit (settings.download_limit_gb, sent to downloads.rs by Base). `used`: bytes downloads take now. */
export const DownloadLimit = ({used}) => {
  const [settings, setSettings] = useAtom(settingsAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const gb = settings.download_limit_gb || 0;
  return (
    <SettingRow label="Download limit" htmlFor="downloadLimit" keywords="storage space disk downloads limit full"
                description={`When downloads reach it, new chapters wait and say so. Nothing is deleted for you.${gb && used != null ? ` Now ${size(used)} of ${gb} GB.` : ""}`}>
      <Select value={String(gb)} onValueChange={v => { setSettings(s => ({...s, download_limit_gb: Number(v)})); saveSettings(); }}>
        <SelectTrigger id="downloadLimit" className={CONTROL}><SelectValue/></SelectTrigger>
        <SelectContent>{LIMITS.map(n => <SelectItem key={n} value={String(n)}>{n ? `${n} GB` : "No limit"}</SelectItem>)}</SelectContent>
      </Select>
    </SettingRow>
  );
};

/** What Dokusho keeps on this computer: one bar for downloads, the image cache and the data cache. */
const Overview = ({downloads, limitGb}) => {
  const [images, setImages] = useState(null);
  const [data, setData] = useState(null);
  useEffect(() => {
    invoke("image_cache_size").then(setImages).catch(() => {});
    invoke("cache_size").then(setData).catch(() => {});
  }, []);
  const parts = [["Downloads", downloads, "bg-primary-foreground"], ["Image cache", images ?? 0, "bg-muted-foreground"], ["Data cache", data ?? 0, "bg-dim"]];
  const total = parts.reduce((n, [, b]) => n + b, 0);
  return (
    <div data-setting className="flex flex-col gap-3 border-b py-4">
      <div className="flex items-baseline gap-4">
        <span className="flex-1 text-sm font-bold">This computer</span>
        <span className="text-meta tabular-nums text-muted-foreground">{size(total)} used{limitGb ? ` · downloads limited to ${limitGb} GB` : ""}</span>
      </div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" role="img"
           aria-label={parts.map(([n, b]) => `${n} ${size(b)}`).join(", ")}>
        {total > 0 && parts.map(([n, b, c]) => <div key={n} className={c} style={{width: `${b / total * 100}%`}}/>)}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-meta">
        {parts.map(([n, b, c]) => (
          <span key={n} className="inline-flex items-center gap-1.5">
            <i aria-hidden className={`size-2.5 rounded-[3px] ${c}`}/>{n} <span className="tabular-nums text-muted-foreground">{size(b)}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

/** Settings → Storage (DESIGN.md → Design decisions, "Downloads: where they live", C). */
const StorageSettings = () => {
  const navigate = useNavigate();
  const [settings, setSettings] = useAtom(settingsAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const {done} = useAtomValue(downloadsAtom);
  const series = useMemo(() => downloadedSeries(done), [done]);
  const used = series.reduce((n, s) => n + s.bytes, 0);
  return (
    <SettingsSection>
      <Overview downloads={used} limitGb={settings.download_limit_gb}/>
      <SettingsGroup title="Downloads">
        <DownloadLimit used={used}/>
        <SettingRow label="Delete chapters after reading" htmlFor="deleteRead" keywords="downloads storage space read remove"
                    description="A downloaded chapter is deleted when it's marked read, by finishing it or by hand.">
          <Switch id="deleteRead" checked={Boolean(settings.download_delete_read)}
                  onCheckedChange={v => { setSettings(s => ({...s, download_delete_read: v})); saveSettings(); }}/>
        </SettingRow>
        <SettingRow label="Downloaded series" keywords="downloads storage delete" description={`${series.length} series, ${size(used)}. See, open or delete them on the Downloads screen.`}>
          <Button size="sm" variant="outline" onClick={() => navigate("/downloads")}>Open Downloads</Button>
        </SettingRow>
      </SettingsGroup>
      <SettingsGroup title="Caches">
        <ImageCacheRow/>
        <AnswerCacheRow/>
      </SettingsGroup>
      <MoreOptions>
        <DataRows/>
      </MoreOptions>
    </SettingsSection>
  );
};

export default StorageSettings;
