import React, {useLayoutEffect, useRef, useState} from "react";
import {ChevronDown, Search} from "lucide-react";
import {useLocation} from "react-router";
import AppearanceSettings from "@/components/settings/AppearanceSettings";
import LibrarySettings, {DefaultShelf} from "@/components/settings/LibrarySettings";
import ShelfList from "@/components/settings/ShelfList";
import ReaderSettings, {BetweenChapters} from "@/components/settings/ReaderSettings";
import ExtensionSettings, {AdultSourcesRow} from "@/components/settings/ExtensionSettings";
import RepoSettings from "@/components/settings/RepoSettings";
import TrackingSettings, {LaterTrackersRow} from "@/components/settings/TrackingSettings";
import {ClearHistory, HistoryRows} from "@/components/settings/HistorySettings";
import {DetectModeRow, ReaderOptions} from "@/components/settings/AdvancedSettings";
import StorageSettings from "@/components/settings/StorageSettings";
import AboutSettings from "@/components/settings/AboutSettings";
import ScreenHeader, {Screen} from "@/components/base/ScreenHeader.jsx";
import UnderlineTabs from "@/components/base/UnderlineTabs.jsx";
import {Button} from "@/components/ui/button";
import SearchField from "@/components/base/SearchField.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import SettingRow, {MoreOptions, SettingsGroup, SettingsQuery, SettingsSection} from "@/components/settings/SettingRow.jsx";

// The reader's in-page panel shows the same rows, so the group lives here, not in ReaderSettings.
const ReaderTab = () => (
  <SettingsSection>
    <SettingsGroup title="New series start with" description="Every series starts with these. Changes made in the reader apply to that series only, and webtoons switch to vertical scrolling by themselves.">
      <ReaderSettings/>
      <DetectModeRow/>
    </SettingsGroup>
    <SettingsGroup title="Between chapters" description="Chapters run on into each other. Changes made in the reader apply to that series only.">
      <BetweenChapters/>
    </SettingsGroup>
    <ReaderOptions/>
  </SettingsSection>
);

const LibraryTab = () => (
  <SettingsSection>
    <LibrarySettings/>
    <SettingsGroup title="Shelves" description="Drag to reorder. Click a name to rename it.">
      <DefaultShelf/>
      <ShelfList/>
    </SettingsGroup>
    <SettingsGroup title="History" description="Sessions are removed only here, behind a row's ⋯ menu or right-click, and in Select. Every remove asks first.">
      <ClearHistory/>
    </SettingsGroup>
    <MoreOptions><HistoryRows/></MoreOptions>
  </SettingsSection>
);

/** Sources after the source list; search shows these without the list. */
const SourcesRest = () => (
  <>
    <TrackingSettings/>
    <RepoSettings/>
    <MoreOptions>
      <AdultSourcesRow/>
      <LaterTrackersRow/>
    </MoreOptions>
  </>
);

const SourcesTab = () => (
  <>
    <ExtensionSettings/>
    <div className="mt-10 flex flex-col"><SourcesRest/></div>
  </>
);

const TABS = [
  {id: "appearance", label: "Appearance", Panel: AppearanceSettings},
  {id: "library", label: "Library", Panel: LibraryTab},
  {id: "reader", label: "Reader", Panel: ReaderTab},
  {id: "sources", label: "Sources", Panel: SourcesTab},
  {id: "storage", label: "Storage", Panel: StorageSettings},
  {id: "about", label: "About", Panel: AboutSettings},
];

/** Every tab's matching rows, live, under the tab's name. A tab whose name matches shows whole (Sources: its
 *  options and a way in, not its list). Tabs and groups with no match hide (SettingRow.jsx). */
const SearchResults = ({query, go}) => (
  <div className="mx-auto flex w-full max-w-[clamp(56rem,80cqw,72rem)] flex-col gap-10 [&:not(:has([data-setting]))_[data-empty]]:block">
    {TABS.map(({id, label, Panel}) => (
      <section key={id} className="flex flex-col [&:not(:has([data-setting]))]:hidden">
        <h2 className="text-xs font-bold tracking-[0.14em] text-dim uppercase">{label}</h2>
        <SettingsQuery.Provider value={id !== "sources" && label.toLowerCase().includes(query) ? "" : query}>
          {id === "sources" ? (
            <SettingsSection>
              <SettingRow label="Manage sources" description="Install, update or remove sources." keywords="sources extensions install update remove">
                <Button size="sm" variant="outline" onClick={() => go("sources")}>Open Sources</Button>
              </SettingRow>
              <div className="mt-10 flex flex-col"><SourcesRest/></div>
            </SettingsSection>
          ) : <Panel/>}
        </SettingsQuery.Provider>
      </section>
    ))}
    <p data-empty className="hidden text-sm text-muted-foreground">No settings match “{query}”. Try another word.</p>
  </div>
);

const SettingsScreen = () => {
  const {state} = useLocation();
  const [tab, setTab] = useState(state?.tab ?? "appearance");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const {Panel} = TABS.find(t => t.id === tab) ?? TABS[0];
  const [searchOpen, setSearchOpen] = useState(false); // when the field doesn't fit, it takes the whole row
  const current = TABS.find(t => t.id === tab) ?? TABS[0];
  const go = (id) => { setQuery(""); setSearchOpen(false); setTab(id); };
  const closeSearch = () => { setQuery(""); setSearchOpen(false); };

  // The row's layout comes from the real width of the tab labels, not a guessed breakpoint, so no tab is ever cut
  // off: "wide" = tabs + the open field fit; "tabs" = tabs + the search button fit; "menu" = not even the tabs fit.
  const rowRef = useRef(null);
  const labelsRef = useRef(null);
  const [fit, setFit] = useState("wide");
  useLayoutEffect(() => {
    const row = rowRef.current, labels = labelsRef.current;
    const update = () => {
      const need = labels.scrollWidth + 4 + 16; // the labels (all bold, as the chosen one is), a little air, the gap
      setFit(row.clientWidth >= need + 192 ? "wide" : row.clientWidth >= need + 36 ? "tabs" : "menu");
    };
    update();
    const ro = new ResizeObserver(update); // the row resizes with the window and sidebar; labels when fonts load
    ro.observe(row);
    ro.observe(labels);
    return () => ro.disconnect();
  }, []);
  const fieldRow = (searchOpen || Boolean(query)) && fit !== "wide"; // typed text stays in view if the row narrows

  return (
    <Screen>
      {/* Redo A "Tabs that adapt" (DESIGN.md → Settings screen). The search button swaps the row for a full-width
          field with Cancel. Nothing overlaps or hides. */}
      <ScreenHeader title="Settings" barClassName="pt-3">
        <div ref={rowRef} className="relative mx-auto flex w-full max-w-[clamp(56rem,80cqw,72rem)] items-end gap-4">
          <div ref={labelsRef} aria-hidden className="invisible absolute top-0 left-0 flex w-max gap-5 text-sm font-bold whitespace-nowrap">
            {TABS.map(t => <span key={t.id}>{t.label}</span>)}
          </div>
          {fieldRow ? (
            <div className="flex flex-1 items-center gap-2 pb-2">
              <SearchField className="flex-1" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search settings"
                           label="Search settings" autoFocus onKeyDown={e => e.key === "Escape" && closeSearch()}/>
              <Button variant="ghost" onClick={closeSearch}>Cancel</Button>
            </div>
          ) : (
            <>
              {fit === "menu" ? (
                <div className="flex-1 pb-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="secondary" className="rounded-full font-bold">{q ? "Search results" : current.label}<ChevronDown/></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-52">
                      <DropdownMenuRadioGroup value={q ? "" : tab} onValueChange={go}>
                        {TABS.map(t => <DropdownMenuRadioItem key={t.id} value={t.id}>{t.label}</DropdownMenuRadioItem>)}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                <div className="min-w-0 flex-1">
                  <UnderlineTabs label="Settings sections" className="gap-5" items={TABS} value={q ? null : tab} onChange={go}/>
                </div>
              )}
              {fit === "wide" ? (
                <SearchField className="mb-2 w-48" value={query} onChange={e => setQuery(e.target.value)}
                             placeholder="Search settings" label="Search settings" onKeyDown={e => e.key === "Escape" && setQuery("")}/>
              ) : (
                <Button size="icon" variant="ghost" className="mb-2 rounded-full" onClick={() => setSearchOpen(true)} aria-label="Search settings">
                  <Search/>
                </Button>
              )}
            </>
          )}
        </div>
      </ScreenHeader>
      {q ? <SearchResults query={q} go={go}/> : <div className="mx-auto w-full max-w-[clamp(56rem,80cqw,72rem)]"><Panel/></div>}
    </Screen>
  );
};

export default SettingsScreen;
