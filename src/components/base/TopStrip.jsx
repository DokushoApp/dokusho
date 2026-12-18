import React, {createContext, useContext, useEffect, useState} from "react";
import {createPortal} from "react-dom";
import {PanelLeft} from "lucide-react";
import {useMediaQuery} from "@uidotdev/usehooks";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {Button} from "@/components/ui/button";
import {useSidebar} from "@/components/ui/sidebar.jsx";
import {RAIL, WIDE} from "@/components/base/AppSidebar.jsx";

const SlotContext = createContext(null);

/**
 * The window's top strip (DESIGN.md → Window chrome): 52px across the whole window, in the frame material shared
 * with the sidebar. It holds the macOS window buttons, the sidebar toggle (never moves) and a slot that screens fill
 * through <TopBar>; the slot starts where the content does and follows the sidebar's width.
 */
export function TopStrip({children}) {
  const {state, toggleSidebar} = useSidebar();
  const canExpand = useMediaQuery("(min-width: 1024px)"); // narrower windows always get the rail
  const expanded = state === "expanded";
  const [slot, setSlot] = useState(null);
  const label = expanded ? "Hide sidebar" : "Show sidebar";
  return (
    <SlotContext.Provider value={slot}>
      <div data-tauri-drag-region className="chrome relative h-13 shrink-0 select-none">
        {canExpand && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={toggleSidebar} aria-label={label}
                      className="absolute top-3 left-(--toggle-x) size-7 text-muted-foreground hover:text-foreground [&_svg]:size-4">
                <PanelLeft/>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{label}<kbd className="ml-1.5 opacity-70">⌘B</kbd></TooltipContent>
          </Tooltip>
        )}
        <div ref={setSlot} data-tauri-drag-region
             className="absolute inset-y-0 right-4 flex min-w-0 items-center gap-2.5 text-[13px] transition-[left] duration-[240ms]"
             style={{left: `calc(max(${expanded ? WIDE : RAIL}px, var(--toggle-end)) + 20px)`}}/>
      </div>
      {children}
    </SlotContext.Provider>
  );
}

/** Puts its children in the top strip's slot while the screen is shown. */
export function TopBar({children}) {
  const slot = useContext(SlotContext);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready && slot ? createPortal(children, slot) : null;
}

