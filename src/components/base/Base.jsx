import React, {useEffect, useState} from 'react';
import {Outlet, useLocation, useNavigate} from 'react-router';
import {logEvent} from '@/lib/events.js';
import {initializeExploreAtom} from '@/store/explore.js';
import {initializeTrackingAtom} from '@/store/tracking.js';
import {initializeDownloadsAtom} from '@/store/downloads.js';
import {useAtom, useAtomValue} from "jotai";
import {focusAtom} from "jotai-optics";
import {useMediaQuery} from "@uidotdev/usehooks";
import {AppSidebar} from './AppSidebar.jsx';
import {SidebarProvider} from "@/components/ui/sidebar.jsx";
import {TopStrip} from "./TopStrip.jsx";
import {initializeLibraryAtom} from "@/store/library.js";
import {initializeHistoryAtom} from "@/store/history.js";
import {initializeSessionsAtom} from "@/store/sessions.js";
import {initializeReadsAtom} from "@/store/reads.js";
import {initializeSettingsAtom, saveSettingsAtom, settingsAtom} from "@/store/settings.js";
import {loadExtensionsAtom} from "@/store/extensions.js";
import {BUILT_IN, resolveTheme, themeTokens} from "@/lib/themes.js";
import {IS_MAC} from "@/lib/utils";
import {getCurrentWindow} from "@tauri-apps/api/window";
import {invoke} from "@tauri-apps/api/core";

const themeAtom = focusAtom(settingsAtom, optic => optic.prop("theme"));
const sidebarCollapsedAtom = focusAtom(settingsAtom, optic => optic.prop("sidebar_collapsed"));

const Base = () => {
  const theme = useAtomValue(themeAtom);
  const {theme_id: themeId, custom_themes: custom = [], frosted_glass: frosted, download_limit_gb: limitGb} = useAtomValue(settingsAtom);
  // Only macOS draws the blur behind the window (vibrancy); elsewhere a see-through window would show the raw desktop.
  const glass = frosted && IS_MAC;
  const [collapsed, setCollapsed] = useAtom(sidebarCollapsedAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [, initializeLibrary] = useAtom(initializeLibraryAtom);
  const [, initializeSettings] = useAtom(initializeSettingsAtom);
  const [, initializeExtensions] = useAtom(loadExtensionsAtom);
  const [, initializeHistory] = useAtom(initializeHistoryAtom);
  const [, initializeSessions] = useAtom(initializeSessionsAtom);
  const [, initializeReads] = useAtom(initializeReadsAtom);
  const [, initializeExplore] = useAtom(initializeExploreAtom);
  const [, initializeTracking] = useAtom(initializeTrackingAtom);
  const [, initializeDownloads] = useAtom(initializeDownloadsAtom);
  // Narrow windows (split view) get the icon rail; wide ones follow the user's choice.
  const wide = useMediaQuery("(min-width: 1024px)");
  const {pathname} = useLocation();
  const navigate = useNavigate();
  const [settingsReady, setSettingsReady] = useState(false);

  useEffect(() => {
    initializeLibrary();
    initializeSettings().finally(() => setSettingsReady(true));
    initializeExtensions();
    initializeHistory();
    initializeSessions().catch(err => console.error('sessions', err));
    initializeReads();
    initializeExplore();
    initializeTracking();
    initializeDownloads().catch(() => {});
  }, []);
  useEffect(() => logEvent("screen", {value: pathname}), [pathname]);
  useEffect(() => {
    if (settingsReady) invoke("download_set_limit", {bytes: Math.round((limitGb || 0) * 1024 ** 3)}).catch(() => {});
  }, [settingsReady, limitGb]);

  // ⌘[ / Ctrl+[ goes back, like every Mac app
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "[" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); navigate(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  useEffect(() => {
    const root = window.document.documentElement;
    // Until settings.json is read, keep what theme-boot.js applied instead of flashing the defaults.
    if (!settingsReady) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const active = resolveTheme([...BUILT_IN, ...custom], themeId);
    const tokens = {dark: themeTokens(active.dark, 'dark'), light: themeTokens(active.light, 'light')};
    localStorage.setItem('dokusho-theme', JSON.stringify({mode: theme, glass, ...tokens}));
    const apply = () => {
      const base = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      root.classList.remove('light', 'dark');
      root.classList.add(base);
      root.classList.toggle('glass', glass);
      for (const [k, v] of Object.entries(tokens[base])) root.style.setProperty(k, v);
      root.style.colorScheme = base;
      // The window's own appearance (title bar, glass) follows the app's mode, not the system's.
      try { getCurrentWindow().setTheme(base).catch(() => {}); } catch { /* not in Tauri (plain browser) */ }
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settingsReady, theme, themeId, custom, glass]);

  const setOpen = (open) => {
    setCollapsed(!open);
    saveSettings();
  };

  return (
    // Window chrome (DESIGN.md): the top strip across the window and the sidebar share the frame material; the
    // content is the page ground (frosted too, a little more solid).
    <SidebarProvider open={wide && !collapsed} onOpenChange={setOpen} className="h-screen flex-col">
      <TopStrip>
        <div className="flex min-h-0 flex-1">
          <AppSidebar/>
          <main className="page-ground relative min-w-0 flex-1 overflow-hidden">
            <div key={pathname} className="h-full animate-screen-in">
              <Outlet/>
            </div>
          </main>
        </div>
      </TopStrip>
    </SidebarProvider>
  );
};

export default Base;
