import React from 'react';
import {atom, useAtom, useAtomValue} from 'jotai';
import {useDebounce} from '@uidotdev/usehooks';
import {Search} from 'lucide-react';

import {extensionsAtom, selectedExtensionAtom} from '@/store/extensions';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Skeleton} from '@/components/ui/skeleton';
import ExtensionSelector from '@/components/browse/ExtensionSelector';
import ExtensionEmptyState from '@/components/browse/ExtensionEmptyState';
import MangaCard from '@/components/base/MangaCard';
import ScreenHeader, {gridClass, Screen} from '@/components/base/ScreenHeader.jsx';
import UnderlineTabs from '@/components/base/UnderlineTabs.jsx';
import useFetchManga from '@/hooks/useFetchManga';

// Survive leaving the screen, so Back finds the same mode and search.
const queryAtom = atom('');
const modeAtom = atom('popular');

/** Browse the selected source: Popular / Latest, or search results. */
function Browse() {
  const extensions = useAtomValue(extensionsAtom);
  const sourceId = useAtomValue(selectedExtensionAtom);
  const [query, setQuery] = useAtom(queryAtom);
  const [mode, setMode] = useAtom(modeAtom);
  const search = useDebounce(query.trim(), 400);
  const {data: manga, loading, error, retry, loadMore, hasNextPage} = useFetchManga(search, mode);

  if (extensions.length === 0) return <ExtensionEmptyState/>;
  const source = extensions.find(e => e.id === sourceId);

  return (
    <Screen>
      <ScreenHeader title="Browse" meta={source && `from ${source.name}`}>
        <div className="relative w-56 max-sm:w-40">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim"/>
          <Input value={query} onChange={e => setQuery(e.target.value)} placeholder={`Search ${source?.name ?? 'source'}`}
                 aria-label="Search source" className="pl-9"/>
        </div>
        <ExtensionSelector/>
      </ScreenHeader>

      <UnderlineTabs
        label="Browse mode"
        value={search ? 'results' : mode}
        onChange={setMode}
        items={search
          ? [{id: 'results', label: `Results for “${search}”`}]
          : [{id: 'popular', label: 'Popular'}, {id: 'latest', label: 'Latest'}]}
      />

      {error ? (
        <div className="flex flex-col items-start gap-3 py-16">
          <h2 className="text-xl font-bold">{source?.name ?? 'The source'} didn’t answer</h2>
          <p className="max-w-lg text-sm break-words text-muted-foreground">{error}</p>
          <Button variant="outline" className="mt-2" onClick={retry}>Try again</Button>
        </div>
      ) : loading && manga.length === 0 ? (
        <div className={gridClass}>
          {Array.from({length: 12}).map((_, i) => (
            <div key={i} className="flex flex-col gap-2.5">
              <Skeleton className="aspect-[2/3] w-full rounded-md"/>
              <Skeleton className="h-3.5 w-4/5"/>
              <Skeleton className="h-3.5 w-1/2"/>
            </div>
          ))}
        </div>
      ) : manga.length === 0 ? (
        <p className="py-16 text-sm text-muted-foreground">
          {search ? `No results for “${search}”.` : 'This source has nothing to show right now.'}
        </p>
      ) : (
        <>
          <div className={gridClass}>
            {manga.map(item => <MangaCard key={item.id} manga={item}/>)}
          </div>
          {hasNextPage && (
            <div className="flex justify-center pt-4">
              <Button variant="outline" onClick={loadMore} disabled={loading}>{loading ? 'Loading…' : 'Load more'}</Button>
            </div>
          )}
        </>
      )}
    </Screen>
  );
}

export default Browse;
