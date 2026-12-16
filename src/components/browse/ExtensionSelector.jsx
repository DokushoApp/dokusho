import React from 'react';
import {useAtom, useAtomValue} from 'jotai';
import {extensionsAtom, selectedExtensionAtom} from '@/store/extensions';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';

/** Source picker for Browse. */
const ExtensionSelector = () => {
  const extensions = useAtomValue(extensionsAtom);
  const [selected, setSelected] = useAtom(selectedExtensionAtom);
  return (
    <Select value={selected || ''} onValueChange={v => v && setSelected(v)}>
      <SelectTrigger className="w-40" aria-label="Source"><SelectValue placeholder="Source"/></SelectTrigger>
      <SelectContent align="end">
        {extensions.map(ext => (
          <SelectItem key={ext.id} value={ext.id}>
            {ext.name}{ext.nsfw && <span className="ml-1 text-xs text-shu">18+</span>}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default ExtensionSelector;
