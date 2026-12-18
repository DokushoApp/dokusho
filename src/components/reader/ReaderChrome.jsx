import React from 'react';
import {ChevronLeft, Settings2} from 'lucide-react';
import {Button} from '@/components/ui/button.jsx';
import {cn, IS_MAC} from '@/lib/utils';

/** Top bar (recedes when not `visible`; keyboard focus brings it back). `data-reader-chrome`: the reader keeps it
 *  up while the pointer is on it. */
const ReaderChrome = ({visible, series, chapter, pageLabel, settingsOpen, onBack, onSettings}) => (
  <>
    <div data-tauri-drag-region data-reader-chrome
         className={cn(
           "absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-gradient-to-b from-background via-background/85 to-transparent px-3 pt-3 pb-6 transition-opacity duration-200 focus-within:pointer-events-auto focus-within:opacity-100",
           visible ? "opacity-100" : "pointer-events-none opacity-0",
           IS_MAC && "pt-[calc(0.75rem+var(--titlebar))]" // below the window buttons (window_buttons.rs)
         )}>
      <Button onClick={onBack} size="icon" variant="ghost" aria-label="Back">
        <ChevronLeft className="size-5"/>
      </Button>
      <p className="flex min-w-0 flex-1 items-baseline gap-2 text-sm">
        <span className="truncate text-muted-foreground">{series}</span>
        <span className="shrink-0 font-bold">{chapter}</span>
        <span className="shrink-0 tabular-nums text-dim">{pageLabel}</span>
      </p>
      <Button onClick={onSettings} size="icon" variant="ghost" aria-label="Reader settings" aria-expanded={settingsOpen}>
        <Settings2 className="size-5"/>
      </Button>
    </div>
  </>
);

export default ReaderChrome;
