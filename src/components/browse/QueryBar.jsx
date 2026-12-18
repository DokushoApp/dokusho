import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {Info, Search, SlidersHorizontal, X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {describe, parseTerm, terms} from '@/lib/query.js';
import {cn} from '@/lib/utils';

/** Move finished filters (`tag:x`) from the typed text into chips; plain words stay typed. */
export function commit(chips, draft) {
  const ts = terms(draft);
  const filters = ts.filter(t => parseTerm(t));
  const words = ts.filter(t => !parseTerm(t));
  return [[...chips, ...filters], words.join(' ')];
}

// The filter guide behind the ⓘ button: what to type, in plain words. Picking one types its key into the bar.
const GUIDE = [
  ['tag:', 'With a tag', 'tag:romance'],
  ['-tag:', 'Without a tag', '-tag:harem'],
  ['in:', 'Only some databases', 'in:anilist'],
  ['status:', 'Ongoing or finished', 'status:completed'],
  ['year:>', 'By year', 'year:>2019'],
  ['author:', 'By author or artist', 'author:oda'],
  ['is:', 'Read, unread, in library, new', '-is:read'],
  ['like:', 'Similar to a series', 'like:"Frieren"'],
  ['sort:', 'Best match, popular, latest, year, title', 'sort:latest'],
];

/**
 * Explore's query bar (board B), simple first: a search field with the lens's filters as chips in plain words
 * ("Not read"; the exact filter in a tooltip). The ⓘ button opens the filter guide, so nobody meets the syntax unasked. the query's filters as chips (click one to drop it), then a field for words and new
 * filters. A filter becomes a chip on space or Enter; Backspace in an empty field takes the last chip back to edit.
 * Reset / Save as lens show while the query differs from its lens. `onTaste` opens the tag sheet. Esc clears the typed text.
 */
const QueryBar = forwardRef(function QueryBar({chips, draft, onChange, edited, onReset, onSave, onDelete, onTaste, hint, nameOf, className}, ref) {
  const field = useRef(null);
  useImperativeHandle(ref, () => field.current);
  const insert = (key) => onChange(chips, (draft && !draft.endsWith(' ') ? `${draft} ` : draft) + key);
  const type = (value) => {
    const openQuote = (value.match(/"/g) ?? []).length % 2 === 1;
    if (/\s$/.test(value) && !openQuote) {
      const [c, d] = commit(chips, value);
      onChange(c, d ? `${d} ` : '');
    } else onChange(chips, value);
  };
  const keyDown = (e) => {
    if (e.key === 'Enter') onChange(...commit(chips, draft));
    if (e.key === 'Escape' && draft) { e.stopPropagation(); onChange(chips, ''); }
    if (e.key === 'Backspace' && !draft && chips.length) {
      e.preventDefault();
      onChange(chips.slice(0, -1), chips.at(-1));
    }
  };

  return (
    // Focus shows on the whole bar (DESIGN.md → focus on fields: shu border + soft ring), not on the bare input.
    <div className={cn('flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-transparent bg-muted py-1.5 pr-1.5 pl-3.5 transition-[border-color,box-shadow]',
      'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30', className)}>
      <Search aria-hidden className="mr-1 size-4 shrink-0 text-muted-foreground"/>
      {chips.map((chip, i) => (
        // Keyed by text + occurrence, so dropping one chip doesn't replay the others' entrance.
        <Tooltip key={`${chip}#${chips.slice(0, i).filter(c => c === chip).length}`}>
          <TooltipTrigger asChild>
            <button type="button" onClick={() => onChange(chips.filter((_, j) => j !== i), draft)}
                    aria-label={`Remove ${describe(chip, nameOf)}`}
                    className={cn('group inline-flex h-7 animate-tool-in items-center gap-1.5 rounded-full pr-2 pl-3 text-xs font-medium transition-colors',
                      chip.startsWith('-') ? 'bg-background/70 text-muted-foreground hover:text-foreground' : 'bg-primary text-primary-foreground')}>
              {describe(chip, nameOf)}<X aria-hidden className="size-3 opacity-50 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"/>
            </button>
          </TooltipTrigger>
          <TooltipContent className="font-mono">{chip}</TooltipContent>
        </Tooltip>
      ))}
      <input ref={field} value={draft} onChange={e => type(e.target.value)} onKeyDown={keyDown}
             aria-label="Search titles" placeholder="Search titles"
             className="h-7 min-w-40 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"/>
      {/* Actions keep to the right end, also when the chips wrap to a second line. */}
      <div className="ml-auto flex shrink-0 items-center gap-1">
        {hint && !draft && <kbd className="pointer-events-none mr-1 rounded border px-1.5 py-0.5 text-[11px] text-dim @max-3xl:hidden">{hint}</kbd>}
        {edited && <Button variant="ghost" size="sm" className="animate-tool-in rounded-full text-muted-foreground" onClick={onReset}>Reset</Button>}
        {edited && <Button variant="ghost" size="sm" className="animate-tool-in rounded-full bg-primary font-bold text-primary-foreground hover:bg-primary hover:text-primary-foreground" onClick={onSave}>Save as lens</Button>}
        {onDelete && <Button variant="ghost" size="sm" className="animate-tool-in rounded-full text-muted-foreground hover:text-destructive" onClick={onDelete}>Delete lens</Button>}
        {(edited || onDelete) && <span aria-hidden className="mx-1 h-5 w-px bg-border"/>}
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8 rounded-full text-muted-foreground" aria-label="Filters you can type"><Info/></Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>Filters you can type</TooltipContent>
          </Tooltip>
          {/* Focus goes back to the field, where the picked key was typed. */}
          <DropdownMenuContent align="end" className="w-80" onCloseAutoFocus={e => { e.preventDefault(); field.current?.focus(); }}>
            <DropdownMenuLabel className="font-normal text-muted-foreground">Type words to search titles. Add a filter to narrow:</DropdownMenuLabel>
            {GUIDE.map(([key, label, example]) => (
              <DropdownMenuItem key={key} onSelect={() => insert(key)} className="justify-between gap-4">
                <span>{label}</span>
                <span className="font-mono text-xs text-dim">{example}</span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator/>
            <p className="px-2 py-1.5 text-xs text-muted-foreground">Space or Enter turns a filter into a chip. Click a chip to remove it.</p>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground @max-3xl:px-2" onClick={onTaste} aria-label="Taste">
          <SlidersHorizontal/><span className="@max-3xl:hidden">Taste</span>
        </Button>
      </div>
    </div>
  );
});

export default QueryBar;
