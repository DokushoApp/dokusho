import React from 'react';
import {Button} from '@/components/ui/button.jsx';
import {chapterLabel} from '@/components/base/MangaCard.jsx';

/** At either end of a chapter: names the next (or previous) chapter; never jumps on its own. */
const EndPanel = ({kind, chapter, target, autoFocus, onOpen, onClose}) => (
  <div className="mx-auto flex max-w-sm flex-col items-center gap-2 px-6 py-16 text-center">
    <p className="text-meta text-dim">{kind === 'next' ? 'Finished' : 'Start of'} {chapterLabel(chapter)}</p>
    <h2 className="text-xl font-bold">
      {target ? `${kind === 'next' ? 'Next' : 'Previous'}: ${chapterLabel(target)}` : 'You’re caught up'}
    </h2>
    {target
      ? target.title && <p className="text-sm text-muted-foreground">{target.title}</p>
      : <p className="text-sm text-muted-foreground">There’s no newer chapter yet.</p>}
    <div className="mt-4 flex gap-2">
      {target && <Button autoFocus={autoFocus} onClick={() => onOpen(target)}>Read {chapterLabel(target)}</Button>}
      <Button autoFocus={autoFocus && !target} variant={target ? 'ghost' : 'default'} onClick={onClose}>Back</Button>
    </div>
  </div>
);

export default EndPanel;
