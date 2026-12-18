import {useEffect, useRef} from 'react';

const KEYS = {
  ' ': 'next', ArrowDown: 'down', ArrowUp: 'up',
  '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut', '0': 'zoomReset',
  f: 'fit', d: 'layout', s: 'settings', '?': 'help',
};

/** Reader shortcuts (DESIGN.md → Interaction → Keyboard): calls `actions[name]` for the key pressed. */
export default function useReaderKeys(rtl, actions) {
  const latest = useRef(actions);
  latest.current = actions;

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return; // an open menu took it, or an app shortcut
      if (e.key === 'Escape') return latest.current.escape();
      // A focused control keeps the keys it uses itself.
      if (e.target.closest?.('input, textarea, [role=slider]')) return;
      if (e.target.closest?.('button, a') && [' ', 'Enter', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      const name = e.shiftKey && e.key === 'ArrowDown' ? 'nextChapter'
        : e.shiftKey && e.key === 'ArrowUp' ? 'prevChapter'
        : e.key === 'ArrowRight' ? (rtl ? 'prev' : 'next')
        : e.key === 'ArrowLeft' ? (rtl ? 'next' : 'prev')
        : e.key === ' ' && e.shiftKey ? 'prev'
        : KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!name) return;
      e.preventDefault();
      latest.current[name]();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rtl]);
}
