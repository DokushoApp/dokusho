// Find a series in installed sources by title (series page → Migrate, Explore → where to read).
import {cachedSource} from "@/lib/queryClient.js";
import {titleMatch, titleQueries} from "@/lib/titles.js";

/**
 * Search every source for a series known by `titles` (one title or several: main first, then alternatives).
 * Each source tries the cleaned titles in turn until one gives a match, so a site that only knows the romaji
 * or chokes on punctuation still finds it. Up to 4 matches per source, exact titles first; a result matches
 * when its title equals or contains (whole words) any of the titles. Results carry source_id, sourceName,
 * exact. `onSource(source, matches | null)` reports each source as it finishes (null = it failed).
 */
export async function findInSources(sources, titles, onSource) {
  const all = [titles].flat().filter(Boolean);
  const queries = titleQueries(all);
  const perSource = await Promise.all(sources.map(async (s) => {
    let failed = 0;
    for (const q of queries) {
      try {
        const res = await cachedSource(s.id, 'search', q, 1);
        const found = (res?.manga || [])
          .map(m => ({m, match: titleMatch(m.title, all)}))
          .filter(x => x.match)
          .map(({m, match}) => ({...m, source_id: s.id, sourceName: s.name, exact: match === 'exact'}))
          .sort((a, b) => b.exact - a.exact)
          .slice(0, 4);
        if (found.length) { onSource?.(s, found); return found; }
      } catch {
        failed++;
      }
    }
    onSource?.(s, failed === queries.length ? null : []);
    return [];
  }));
  return perSource.flat().sort((a, b) => b.exact - a.exact);
}
