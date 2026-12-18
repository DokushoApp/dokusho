import {useQuery} from '@tanstack/react-query';
import {sourceQuery} from '@/lib/queryClient.js';

/** A series page from its source, through the answer cache (lib/queryClient.js): a revisit renders at once. */
const useFetchMangaDetails = (manga) => {
  const remote = Boolean(manga?.source_id) && manga.source_id !== 'local';
  const {data, isLoading, error, refetch} = useQuery({...sourceQuery(manga?.source_id, 'getDetails', manga?.id), enabled: remote});
  return {data: data || {}, loading: isLoading, error: error ? String(error) : null, refetch};
};

export default useFetchMangaDetails;
