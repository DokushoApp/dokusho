import React from 'react';
import {X} from 'lucide-react';
import {Button} from '@/components/ui/button.jsx';
import ReaderSettings, {BetweenChapters} from '@/components/settings/ReaderSettings.jsx';

const Key = ({children}) => <kbd className="rounded-sm border px-1.5 py-0.5 font-sans text-meta whitespace-nowrap">{children}</kbd>;

const shortcuts = (rtl) => [
  [rtl ? '← / →' : '→ / ←', 'Next / previous page'],
  ['Space / ⇧ Space', 'Next / previous page'],
  ['↑ / ↓', 'Scroll'],
  ['⇧ ↓ / ⇧ ↑', 'Next / previous chapter'],
  ['+ / − / 0', 'Zoom in / out / reset'],
  ['F', 'Fit width / height'],
  ['D', 'One / two pages'],
  ['S', 'Settings'],
  ['?', 'Shortcuts'],
  ['Esc', 'Leave the reader'],
];

const DETECTED_BY = {source: 'the source', tags: 'its tags', pages: 'its page shapes'};
const MODE_NAMES = {'right-to-left': 'Right to left', 'left-to-right': 'Left to right', webtoon: 'Webtoon'};

/** Settings or shortcuts, over the page edge so the page stays visible and live (not a dialog).
 *  Settings edit this series only (`prefs` from useSeriesReaderPrefs); Settings → Reader holds the defaults. */
const ReaderPanel = ({kind, rtl, prefs, series, onKind, onClose}) => (
  <section aria-label={kind === 'help' ? 'Shortcuts' : 'Reader settings'}
           className="absolute top-16 right-3 z-30 max-h-[calc(100%-5rem)] w-80 max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-md border bg-popover px-4 pb-4 text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 slide-in-from-top-2">
    <header className="flex items-center justify-between pt-2">
      <h2 className="text-sm font-bold">{kind === 'help' ? 'Shortcuts' : 'Reader'}</h2>
      <Button onClick={onClose} size="icon" variant="ghost" aria-label="Close"><X/></Button>
    </header>

    {kind === 'help' ? (
      <>
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-2.5 pt-2 text-sm">
          {shortcuts(rtl).map(([keys, action]) => (
            <React.Fragment key={keys}>
              <dt><Key>{keys}</Key></dt>
              <dd className="text-muted-foreground">{action}</dd>
            </React.Fragment>
          ))}
        </dl>
        <p className="mt-4 text-meta text-dim">Click the left or right third of the page to turn it, the middle to show or hide the controls.</p>
      </>
    ) : (
      <>
        <p className="text-meta text-muted-foreground">
          For {series} only.
          {prefs.detected && prefs.mode === prefs.detected && ` ${MODE_NAMES[prefs.detected]} was picked from ${DETECTED_BY[prefs.detectedBy] ?? 'the series'}.`}
        </p>
        {prefs.custom && (
          <Button onClick={prefs.reset} size="sm" variant="link" className="h-auto px-0 py-1">Reset this series</Button>
        )}
        <ReaderSettings prefs={prefs}/>
        <BetweenChapters prefs={prefs} mode={prefs.mode}/>
        <Button onClick={() => onKind('help')} size="sm" variant="ghost" className="mt-3 -ml-2.5">Shortcuts <Key>?</Key></Button>
      </>
    )}
  </section>
);

export default ReaderPanel;
