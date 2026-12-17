// Find a series in other installed sources, by title (series page → Migrate).
import {callSource} from "@/lib/sources";

const normal = (t) => (t || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Search each source for `title`: up to 4 likely matches per source (same title, or one title containing the
 * other), exact titles first. A source that fails is skipped. Results carry source_id and sourceName.
 */
export async function findInSources(sources, title) {
  const want = normal(title);
  const settled = await Promise.allSettled(sources.map(s => callSource(s.id, 'search', title, 1)));
  return settled.flatMap((r, i) => {
    if (r.status !== 'fulfilled') return [];
    return (r.value?.manga || [])
      .map(m => ({...m, source_id: sources[i].id, sourceName: sources[i].name, exact: normal(m.title) === want}))
      .filter(m => m.exact || normal(m.title).includes(want) || want.includes(normal(m.title)))
      .slice(0, 4);
  }).sort((a, b) => b.exact - a.exact);
}
