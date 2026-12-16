import React from 'react';
import {useLocation, useNavigate} from 'react-router';
import {Button} from '@/components/ui/button.jsx';
import MangaReader from '@/components/reader/MangaReader.jsx';
import useFetchMangaPages from "@/hooks/useFetchMangaPages.js";
import useFetchMangaChapters from "@/hooks/useFetchMangaChapters";
import {useMangaLibrary} from "@/hooks/useMangaLibrary.js";

const Notice = ({title, children}) => (
  <div className="flex h-screen w-screen animate-screen-in flex-col items-center justify-center gap-3 bg-background px-6 text-center">
    <h2 className="text-xl font-bold">{title}</h2>
    {children}
  </div>
);

const Reader = () => {
  const {state} = useLocation();
  const navigate = useNavigate();
  const {manga, chapter} = state || {};
  const {pages, loading, error, retry} = useFetchMangaPages(manga, chapter);
  const {chapters, loading: chaptersLoading} = useFetchMangaChapters(manga);
  const {markChapterRead} = useMangaLibrary();

  // Official-site-only chapters can't be read here: skip them in navigation and progress. Newest first.
  const readable = chapters.filter(c => !c.externalUrl);
  const at = readable.findIndex(c => c.id === chapter?.id);
  const back = () => navigate(-1);
  const open = (c) => navigate('/reader', {state: {manga, chapter: c}, replace: true});

  if (!manga || !chapter) {
    return <Notice title="Nothing to read"><Button variant="outline" onClick={back}>Back</Button></Notice>;
  }
  if (error) {
    return (
      <Notice title="This chapter didn’t load">
        <p className="max-w-lg text-sm break-words text-muted-foreground">{error}</p>
        <div className="mt-2 flex gap-2">
          <Button variant="outline" onClick={retry}>Try again</Button>
          <Button variant="ghost" onClick={back}>Back</Button>
        </div>
      </Notice>
    );
  }
  if (loading || chaptersLoading) {
    return (
      <div className="flex h-screen w-screen animate-screen-in items-center justify-center bg-background text-sm text-dim">
        Opening chapter…
      </div>
    );
  }
  if (pages.pages.length === 0) {
    return <Notice title="This chapter has no pages"><Button variant="outline" onClick={back}>Back</Button></Notice>;
  }

  return (
    <div className="h-screen w-screen animate-screen-in">
      <MangaReader
        key={chapter.id}
        pages={pages.pages}
        manga={manga}
        chapter={chapter}
        initialPage={chapter.page ?? 0} // Continue passes last_read, which carries the saved page
        prevChapter={at === -1 ? null : readable[at + 1] ?? null}
        nextChapter={at > 0 ? readable[at - 1] : null}
        onOpenChapter={open}
        onClose={back}
        onProgress={(page) => markChapterRead(manga, chapter, readable, page)}
      />
    </div>
  );
};

export default Reader;
