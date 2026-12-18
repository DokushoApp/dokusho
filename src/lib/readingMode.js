// Guesses a series' reading mode when the reader hasn't picked one. Pure: no imports, so `node --test` runs it.

// The modes detection may pick; "vertical" (manga pages as a strip) is only ever chosen by the reader.
export const MODES = ['right-to-left', 'left-to-right', 'webtoon'];

/** Webtoon and vertical scroll as one strip; the others turn pages. */
export const isStrip = (mode) => mode === 'webtoon' || mode === 'vertical';

const WEBTOON_TAGS = ['long strip', 'webtoon', 'manhwa', 'manhua'];
const RTL_TAGS = ['manga'];
// A page this many times taller than wide is a vertical strip, not a printed page.
const STRIP_RATIO = 2.2;

/** From what the source says: its readingMode and its tags. Any webtoon signal wins, since some sources
 *  report right to left for everything. Returns {mode, reason} or null. */
export function modeFromDetails(details) {
  const source = MODES.includes(details?.readingMode) ? {mode: details.readingMode, reason: 'source'} : null;
  const tags = (details?.tags ?? []).map(t => String(t).trim().toLowerCase());
  if (source?.mode === 'webtoon') return source;
  if (tags.some(t => WEBTOON_TAGS.includes(t))) return {mode: 'webtoon', reason: 'tags'};
  if (source) return source;
  if (tags.some(t => RTL_TAGS.includes(t))) return {mode: 'right-to-left', reason: 'tags'};
  return null;
}

/** Combine both: a source or tag saying webtoon is trusted; tall pages overrule a left/right answer
 *  (some sources report right to left for everything). */
export function pickMode(fromDetails, fromPages) {
  if (fromDetails?.mode === 'webtoon') return fromDetails;
  return fromPages ?? fromDetails;
}

/** From page shapes ({width, height}[]): tall strips mean webtoon. Shapes can't tell left from right, so else null. */
export function modeFromPages(sizes) {
  const ratios = sizes.filter(s => s.width > 0 && s.height > 0).map(s => s.height / s.width).sort((a, b) => a - b);
  if (ratios.length === 0) return null;
  const median = ratios[Math.floor(ratios.length / 2)];
  return median >= STRIP_RATIO ? {mode: 'webtoon', reason: 'pages'} : null;
}
