import React, {useEffect} from "react";
import {getCurrentWindow} from "@tauri-apps/api/window";
import {BrowserRouter, Routes, Route} from "react-router";
import {Provider} from "jotai";
import {QueryClientProvider} from "@tanstack/react-query";
import {queryClient} from "@/lib/queryClient.js";
import Library from '@/screens/Library.jsx';
import Browse from "@/screens/Browse.jsx";
import History from "@/screens/History.jsx";
import Settings from "@/screens/Settings.jsx";
import Reader from "@/screens/Reader.jsx";
import Manga from "@/screens/MangaDetails.jsx"; // Import the new Manga screen
import SeriesInfo from "@/screens/SeriesInfo.jsx";
import Downloads from "@/screens/Downloads.jsx";
import Base from "@/components/base/Base.jsx";
import {IS_MAC} from "@/lib/utils";


/** macOS: html.mac / html.fullscreen drive --titlebar and --toggle-x (global.css): no window buttons in full screen. */
function useTitlebar() {
  useEffect(() => {
    if (!IS_MAC) return;
    const root = document.documentElement;
    root.classList.add('mac');
    let win;
    try { win = getCurrentWindow(); } catch { return; } // plain browser
    const check = () => win.isFullscreen().then(full => root.classList.toggle('fullscreen', full)).catch(() => {});
    check();
    const stop = win.onResized(check);
    return () => { stop.then(f => f()).catch(() => {}); };
  }, []);
}

export function App() {
  useTitlebar();
  return (
    <QueryClientProvider client={queryClient}>
    <Provider>
      <BrowserRouter>
        <Routes>
          <Route element={<Base/>}>
            <Route path={"/"} element={<Library/>}/>
            <Route path={"/browse"} element={<Browse/>}/>
            <Route path={"/history"} element={<History/>}/>
            <Route path={"/downloads"} element={<Downloads/>}/>
            <Route path={"/settings"} element={<Settings/>}/>
            <Route path={"/manga"} element={<Manga/>}/>
            <Route path={"/info"} element={<SeriesInfo/>}/>
          </Route>

          <Route path={"/reader"} element={<Reader/>}/>
        </Routes>
      </BrowserRouter>
    </Provider>
    </QueryClientProvider>
  );
}

export default App;