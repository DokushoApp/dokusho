import React, {useMemo} from "react";
import {useNavigate} from "react-router";
import {useAtomValue, useSetAtom} from "jotai";
import ChapterList from "@/components/details/ChapterList.jsx";
import useFetchMangaChapters from "@/hooks/useFetchMangaChapters";
import {historyAtom, lastReadOf} from "@/store/history.js";
import {markReadAtom, preferGroupAtom, readsAtom, readsOf} from "@/store/reads.js";
import {cancelDownload, downloadChapters, removeDownloadsAtom, useDownloadState, useIsDownloaded} from "@/store/downloads.js";
import {openExternal} from "@/lib/sources";

const NO_READS = new Set();

/**
 * The chapter list of one source's copy of a series (Explore's info page), wired like the series page's:
 * read marks, last read from history, downloads, opening the reader.
 */
const SourceChapters = ({manga}) => {
  const navigate = useNavigate();
  const marks = readsOf(useAtomValue(readsAtom), manga);
  const read = useMemo(() => marks ? new Set(marks.read) : NO_READS, [marks]);
  const lastRead = lastReadOf(useAtomValue(historyAtom), manga)?.chapter;
  const markRead = useSetAtom(markReadAtom);
  const preferGroup = useSetAtom(preferGroupAtom);
  const removeDownloads = useSetAtom(removeDownloadsAtom);
  const downloadState = useDownloadState(manga);
  const isDownloaded = useIsDownloaded(manga);
  const {chapters, loading, error} = useFetchMangaChapters(manga);
  const open = (chapter) => chapter.externalUrl ? openExternal(chapter.externalUrl) : navigate('/reader', {state: {manga, chapter}});
  const onDownload = (list, action) => action === 'add' ? downloadChapters(manga, list)
    : action === 'cancel' ? Promise.all(list.map(c => cancelDownload(manga, c)))
    : removeDownloads({manga, chapters: list});
  return (
    <ChapterList chapters={chapters} loading={loading} error={error} sortable={manga.source_id !== 'local'}
                 read={read} lastRead={lastRead} preferredGroup={marks?.group} onRead={open}
                 onMark={(keys, value) => markRead({manga, keys, read: value})}
                 onPreferGroup={(group) => preferGroup({manga, group})} onOpenUrl={openExternal}
                 downloadState={downloadState} isDownloaded={isDownloaded} onDownload={manga.source_id === 'local' ? null : onDownload}/>
  );
};

export default SourceChapters;
