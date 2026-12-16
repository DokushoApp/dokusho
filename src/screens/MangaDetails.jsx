import React from 'react';
import {useLocation, useNavigate} from 'react-router';
import {useAtomValue} from 'jotai';
import {ChevronLeft} from 'lucide-react';

import useFetchMangaDetails from "@/hooks/useFetchMangaDetails";
import useFetchMangaChapters from "@/hooks/useFetchMangaChapters";
import {useMangaLibrary} from "@/hooks/useMangaLibrary.js";
import {mangaListAtom} from "@/store/library.js";
import {categoriesAtom} from "@/store/settings.js";
import {imageUrl, openExternal} from "@/lib/sources";
import {Button} from '@/components/ui/button';
import {Screen} from "@/components/base/ScreenHeader.jsx";
import Cover from "@/components/details/Cover.jsx";
import Info from "@/components/details/Info.jsx";
import ChapterList from "@/components/details/ChapterList.jsx";

const MangaDetails = () => {
  const {state} = useLocation();
  const navigate = useNavigate();
  const categories = useAtomValue(categoriesAtom);
  const mangaList = useAtomValue(mangaListAtom);
  const {addMangaToLibrary, updateMangaCategory} = useMangaLibrary();
  const passed = state?.manga;
  // Prefer the library entry: it carries reading progress.
  const entry = mangaList.find(m => m.id === passed?.id && m.source_id === passed?.source_id);
  const manga = entry || passed;

  const {data: details, loading: detailsLoading} = useFetchMangaDetails(manga);
  const {chapters, error: chaptersError, loading: chaptersLoading} = useFetchMangaChapters(manga);

  if (!manga) {
    return (
      <Screen>
        <h1 className="text-display">Not found</h1>
        <p className="text-sm text-muted-foreground">This series couldn’t be opened.</p>
        <Button className="w-fit" onClick={() => navigate('/')}>Back to Library</Button>
      </Screen>
    );
  }

  const status = details?.status && details.status[0].toUpperCase() + details.status.slice(1);
  const cover = manga.cover || details?.cover;
  // External chapters (official site only) open in the browser; the reader gets the rest.
  const read = (chapter) => chapter.externalUrl ? openExternal(chapter.externalUrl) : navigate('/reader', {state: {manga, chapter}});
  const readable = chapters.filter(c => !c.externalUrl);
  const externalOnly = readable.length === 0 && chapters.length > 0;
  const startFrom = externalOnly ? chapters : readable; // newest first: the oldest is last

  return (
    <Screen className="gap-8">
      <button type="button" onClick={() => navigate(-1)}
              className="-ml-1 flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        <ChevronLeft className="size-4"/>Back
      </button>

      <section className="flex flex-col gap-8 sm:flex-row">
        <Cover src={cover && imageUrl(manga.source_id, cover)}/>
        <Info
          title={manga.title || details?.title}
          meta={[details?.authors?.join(', '), status, details?.year].filter(Boolean)}
          tags={details?.tags}
          description={details?.description || manga.description}
          loading={detailsLoading}
          lastRead={entry?.last_read}
          canRead={!chaptersLoading && chapters.length > 0}
          externalOnly={externalOnly}
          onRead={() => read(entry?.last_read || startFrom[startFrom.length - 1])}
          categories={categories}
          shelfId={entry?.category}
          onShelf={(id) => entry ? updateMangaCategory(manga, id) : addMangaToLibrary(manga, id)}
        />
      </section>

      <ChapterList
        chapters={chapters}
        loading={chaptersLoading}
        error={chaptersError}
        sortable={manga.source_id !== 'local'}
        lastReadId={entry?.last_read?.id}
        readCount={entry?.chapters_read}
        onRead={read}
      />
    </Screen>
  );
};

export default MangaDetails;
