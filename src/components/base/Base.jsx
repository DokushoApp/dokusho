import React, {useEffect} from 'react';
import {Outlet, useLocation, useNavigate} from 'react-router';
import {useAtom, useAtomValue} from "jotai";
import {focusAtom} from "jotai-optics";
import {useMediaQuery} from "@uidotdev/usehooks";
import {AppSidebar} from './AppSidebar.jsx';
import {SidebarInset, SidebarProvider} from "@/components/ui/sidebar.jsx";
import {initializeLibraryAtom} from "@/store/library.js";
import {initializeSettingsAtom, saveSettingsAtom, settingsAtom} from "@/store/settings.js";
import {loadExtensionsAtom} from "@/store/extensions.js";

const themeAtom = focusAtom(settingsAtom, optic => optic.prop("theme"));
const sidebarCollapsedAtom = focusAtom(settingsAtom, optic => optic.prop("sidebar_collapsed"));

const Base = () => {
  const theme = useAtomValue(themeAtom);
  const [collapsed, setCollapsed] = useAtom(sidebarCollapsedAtom);
  const [, saveSettings] = useAtom(saveSettingsAtom);
  const [, initializeLibrary] = useAtom(initializeLibraryAtom);
  const [, initializeSettings] = useAtom(initializeSettingsAtom);
  const [, initializeExtensions] = useAtom(loadExtensionsAtom);
  // Narrow windows (split view) get the icon rail; wide ones follow the user's choice.
  const wide = useMediaQuery("(min-width: 1024px)");
  const {pathname} = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    initializeLibrary();
    initializeSettings();
    initializeExtensions();
  }, []);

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
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      root.classList.remove('light', 'dark');
      root.classList.add(theme === 'system' ? (media.matches ? 'dark' : 'light') : theme);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const setOpen = (open) => {
    setCollapsed(!open);
    setTimeout(() => saveSettings(), 0);
  };

  return (
    <SidebarProvider open={wide && !collapsed} onOpenChange={setOpen} className="h-screen">
      <AppSidebar/>
      <SidebarInset className="min-w-0 overflow-hidden">
        <div key={pathname} className="h-full animate-screen-in">
          <Outlet/>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default Base;
