import React, {useEffect, useRef} from 'react';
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

  // Infinite scroll: the next page loads while the end is still ~2 screens away. Re-observing after each page
  // fires again at once if the end is still that close, so a short page fills the screen by itself.
  const end = useRef(null);
  useEffect(() => {
    const el = end.current;
    if (!el || !hasNextPage || loading || error) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && loadMore(),
      {root: el.closest('[data-scroller]'), rootMargin: '0px 0px 1600px 0px'});
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, loading, error, loadMore, manga.length]);

  if (extensions.length === 0) return <ExtensionEmptyState/>;
  const source = extensions.find(e => e.id === sourceId);

  return (
    <Screen>
      <ScreenHeader title="Browse" meta={source && `from ${source.name}`}>
        <div className="relative w-56 @max-3xl:w-40">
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

      {error && manga.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-16">
          <h2 className="text-xl font-bold">{source?.name ?? 'The source'} didn’t answer</h2>
          <p className="max-w-lg text-sm break-words text-muted-foreground">{error}</p>
          <Button variant="outline" className="mt-2" onClick={retry}>Try again</Button>
        </div>
      ) : loading && manga.length === 0 ? (
        <div className={gridClass}>
          {Array.from({length: 12}).map((_, i) => (
            <Skeleton key={i} className="aspect-[2/3] w-full rounded-md"/>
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
          {error ? (
            <div className="flex items-center gap-3 pt-8 text-sm text-muted-foreground">
              Couldn’t load more from {source?.name ?? 'the source'}.
              <Button variant="outline" size="sm" onClick={retry}>Try again</Button>
            </div>
          ) : hasNextPage && (
            <div ref={end} className={`${gridClass} pt-8`} aria-busy={loading}>
              {loading && Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="aspect-[2/3] w-full rounded-md"/>)}
            </div>
          )}
        </>
      )}
    </Screen>
  );
}

export default Browse;
