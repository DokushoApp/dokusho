import React, {useState} from "react";
import {useAtom} from "jotai";
import {Check, Copy, Pencil, Plus} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import Segmented from "@/components/base/Segmented.jsx";
import {saveSettingsAtom, settingsAtom} from "@/store/settings";
import {useSettingMatch} from "@/components/settings/SettingRow.jsx";
import {BUILT_IN, COLOR_FIELDS, contrast, isHex, resolveTheme} from "@/lib/themes.js";
import {cn} from "@/lib/utils";

/** A small drawing of the theme: its ground, a raised surface, text lines and the accent. */
const Swatch = ({t}) => (
  <div aria-hidden className="relative h-16 overflow-hidden rounded-md border" style={{background: t.background, borderColor: t.surface}}>
    <div className="absolute inset-y-2 left-2 w-1/3 rounded-sm" style={{background: t.surface}}/>
    <div className="absolute top-3 right-3 left-[45%] h-1.5 rounded-full" style={{background: t.text}}/>
    <div className="absolute top-6 right-8 left-[45%] h-1.5 rounded-full" style={{background: t.muted}}/>
    <div className="absolute right-3 bottom-2.5 h-1.5 w-6 rounded-full" style={{background: t.accent}}/>
  </div>
);

const ColorField = ({id, label, value, onChange}) => {
  const [draft, setDraft] = useState(value);
  if (isHex(value) && draft !== value && isHex(draft)) setDraft(value); // follow outside changes
  return (
    <div className="flex items-center justify-between gap-3 border-b py-2.5">
      <Label htmlFor={id} className="text-sm font-bold">{label}</Label>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label} colour`} value={value} onChange={e => { setDraft(e.target.value); onChange(e.target.value); }}
               className="size-9 cursor-pointer rounded-lg border bg-card p-1"/>
        <Input id={id} value={draft} spellCheck={false} aria-invalid={!isHex(draft)} className="h-9 w-28 font-mono text-meta uppercase"
               onChange={e => { setDraft(e.target.value); if (isHex(e.target.value)) onChange(e.target.value.toLowerCase()); }}/>
      </div>
    </div>
  );
};

/** Edits one custom theme in place; every change shows at once. Each version (dark, light) has its own colours. */
const ThemeEditor = ({theme, onChange, onDelete, onDone}) => {
  const [base, setBase] = useState(document.documentElement.classList.contains("light") ? "light" : "dark");
  const c = theme[base];
  const warnings = [
    contrast(c.text, c.background) < 4.5 && "Text is hard to read on the background.",
    contrast(c.muted, c.background) < 4.5 && "Secondary text is hard to read on the background.",
    contrast(c.accent, c.background) < 4.5 && "The accent is hard to read on the background.",
  ].filter(Boolean);
  return (
    <section aria-label={`Edit ${theme.name}`} className="mt-4 rounded-lg border p-4">
      <div className="flex flex-wrap items-end gap-3 pb-2">
        <div className="min-w-48 flex-1">
          <Label htmlFor="theme-name" className="text-sm font-bold">Name</Label>
          <Input id="theme-name" value={theme.name} className="mt-1.5" onChange={e => onChange({...theme, name: e.target.value})}/>
        </div>
        <Segmented label="Version" value={base} onChange={setBase}
                   items={[{id: "dark", label: "Dark"}, {id: "light", label: "Light"}]}/>
      </div>
      {COLOR_FIELDS.map(([key, label]) => (
        <ColorField key={`${base}-${key}`} id={`theme-${key}`} label={label} value={c[key]}
                    onChange={v => onChange({...theme, [base]: {...c, [key]: v}})}/>
      ))}
      {warnings.map(w => <p key={w} className="pt-2 text-meta text-destructive">{w} Aim for 4.5:1 or more.</p>)}
      <div className="flex justify-between gap-2 pt-4">
        <Button variant="destructive" size="sm" onClick={onDelete}>Delete theme</Button>
        <Button size="sm" onClick={onDone}>Done</Button>
      </div>
    </section>
  );
};

/** Pick, copy and edit colour themes. Each theme has a dark and a light version; Mode picks which one shows. */
const ThemeSettings = () => {
  const [settings, setSettings] = useAtom(settingsAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [editing, setEditing] = useState(null); // id of the custom theme being edited
  const custom = settings.custom_themes ?? [];
  const all = [...BUILT_IN, ...custom];
  const inUse = resolveTheme(all, settings.theme_id).id;

  const update = (patch) => { setSettings(s => ({...s, ...patch})); saveSettings(); };
  const copy = (t) => {
    const id = `custom-${Date.now().toString(36)}`;
    update({custom_themes: [...custom, {id, name: `${t.name} copy`, dark: t.dark, light: t.light}], theme_id: id});
    setEditing(id);
  };
  const change = (t) => update({custom_themes: custom.map(c => c.id === t.id ? t : c)});
  const remove = (t) => {
    setEditing(null);
    update({custom_themes: custom.filter(c => c.id !== t.id)}); // falls back to Lacquer if it was in use
  };
  const editingTheme = custom.find(c => c.id === editing);
  const shown = useSettingMatch("Theme colours palette accent custom new theme", ...all.map(t => t.name));
  if (!shown) return null;

  return (
    <div data-setting className="border-b py-4">
      <div className="flex items-end justify-between gap-4 pb-3">
        <div>
          <p className="text-sm font-bold">Theme</p>
          <p className="mt-0.5 text-meta text-muted-foreground">Each theme has a dark and a light version. Customise any theme to make your own.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => copy(resolveTheme(all, inUse))}><Plus/>New theme</Button>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3" aria-label="Themes">
        {all.map(t => {
          const active = inUse === t.id;
          const isCustom = !BUILT_IN.includes(t);
          return (
            <li key={t.id} className="group relative">
              <button type="button" onClick={() => update({theme_id: t.id})} aria-pressed={active}
                      className={cn("flex w-full flex-col gap-2 rounded-lg border p-2 text-left transition-colors hover:bg-accent",
                        active && "border-shu")}>
                <span className="grid grid-cols-2 gap-1.5"><Swatch t={t.dark}/><Swatch t={t.light}/></span>
                <span className="flex items-center gap-1.5 px-0.5">
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{t.name}</span>
                  {active && <Check className="size-4 shrink-0 text-shu"/>}
                </span>
              </button>
              <div className="absolute top-3 right-3 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                {isCustom && (
                  <Button size="icon" variant="secondary" className="size-7" onClick={() => setEditing(t.id)} aria-label={`Edit ${t.name}`}><Pencil className="size-3.5"/></Button>
                )}
                <Button size="icon" variant="secondary" className="size-7" onClick={() => copy(t)} aria-label={`Customise a copy of ${t.name}`}><Copy className="size-3.5"/></Button>
              </div>
            </li>
          );
        })}
      </ul>
      {editingTheme && <ThemeEditor key={editingTheme.id} theme={editingTheme} onChange={change} onDelete={() => remove(editingTheme)} onDone={() => setEditing(null)}/>}
    </div>
  );
};

export default ThemeSettings;
