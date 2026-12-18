import {useQuery} from '@tanstack/react-query';
import {sourceQuery} from '@/lib/queryClient.js';

const LOCAL = [{id: 'local', number: 1, title: '', volume: 'Local'}];
const NONE = [];

/** All chapters of `manga`, newest first, as the source returns them, through the answer cache (lib/queryClient.js). */
const useFetchMangaChapters = (manga) => {
  const local = manga?.source_id === 'local';
  const remote = Boolean(manga?.source_id) && !local;
  const {data, isLoading, error, isFetching, dataUpdatedAt, refetch} = useQuery({...sourceQuery(manga?.source_id, 'getChapters', manga?.id), enabled: remote});
  return {chapters: local ? LOCAL : data || NONE, loading: isLoading, error: error ? String(error) : null,
    checking: remote && isFetching, checkedAt: dataUpdatedAt, check: remote ? refetch : null};
};

export default useFetchMangaChapters;
