// Pure: `node --test src/lib/sameManga.test.js` runs it.

/** The same series: ids are only unique within a source (two sites can both call a series "solo-leveling"). */
export const sameManga = (a, b) => Boolean(a && b) && a.id === b.id && (a.source_id ?? 'local') === (b.source_id ?? 'local');
