// Colour themes. A theme has a dark and a light version, five colours each; every other token is derived from them.
// Pure: no imports, so `node --test src/lib/themes.test.js` runs it.

const lacquer = {
  dark: {background: '#0E0C0B', surface: '#161311', text: '#EDE7DF', muted: '#A39B91', accent: '#D25837'},
  light: {background: '#F6F5F2', surface: '#FFFFFF', text: '#171412', muted: '#5F5851', accent: '#BD4A2B'},
};
// Each theme has its own accent hue; all pairs are checked in themes.test.js (canvas: DESIGN.md → Design decisions).
export const BUILT_IN = [
  {id: 'lacquer', name: 'Lacquer', ...lacquer},
  {id: 'ink', name: 'Ink',
    dark: {background: '#0A0A0B', surface: '#141416', text: '#F2F2F3', muted: '#A1A1A6', accent: '#6E9BFF'},
    light: {background: '#FFFFFF', surface: '#F4F4F5', text: '#0B0B0C', muted: '#5C5C63', accent: '#2456D6'}},
  {id: 'dusk', name: 'Dusk',
    dark: {background: '#0F1218', surface: '#161B23', text: '#E5E9F0', muted: '#9AA4B2', accent: '#A99BFF'},
    light: {background: '#EEF1F6', surface: '#F8FAFC', text: '#131A24', muted: '#4C5765', accent: '#5B45D8'}},
  {id: 'sepia', name: 'Sepia',
    dark: {background: '#19140E', surface: '#221B13', text: '#EADFCB', muted: '#A8987F', accent: '#E0A84E'},
    light: {background: '#F4EBD8', surface: '#FBF5E8', text: '#2E241A', muted: '#614F3C', accent: '#8A5710'}},
  {id: 'matcha', name: 'Matcha',
    dark: {background: '#0D120F', surface: '#141B16', text: '#E3EBE5', muted: '#96A69B', accent: '#6CC48A'},
    light: {background: '#F1F5F0', surface: '#FAFCF9', text: '#142019', muted: '#4C5D51', accent: '#2A7444'}},
  {id: 'sakura', name: 'Sakura',
    dark: {background: '#140E11', surface: '#1D1418', text: '#F0E4E9', muted: '#AE979F', accent: '#F28AB0'},
    light: {background: '#FBF2F5', surface: '#FFFFFF', text: '#2A161E', muted: '#6E5560', accent: '#B5376A'}},
];

export const COLOR_FIELDS = [
  ['background', 'Background'],
  ['surface', 'Surface'],
  ['text', 'Text'],
  ['muted', 'Secondary text'],
  ['accent', 'Accent'],
];

// sRGB <-> OKLab, so derived colours are plain hex (testable, and the same as CSS color-mix(in oklab)).
const toLinear = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const toSrgb = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const rgb = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const toOklab = (hex) => {
  const [r, g, b] = rgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
};
const fromOklab = ([L, A, B]) => {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s]
    .map(c => Math.round(Math.min(255, Math.max(0, toSrgb(c)))).toString(16).padStart(2, '0')).join('');
};
/** `pct`% of `a` in `b`, mixed in OKLab, as #rrggbb. */
export const mix = (a, b, pct) => { const x = toOklab(a), y = toOklab(b); return fromOklab(x.map((v, i) => v * pct / 100 + y[i] * (1 - pct / 100))); };

/** CSS custom properties for one version (`base` = 'dark' | 'light') of a theme, named as in global.css. */
export function themeTokens(t, base) {
  const raised = mix(t.text, t.background, 7);
  // Soft accent (user's choice): selected and primary marks are a pale accent wash with deep accent text.
  const soft = base === 'dark' ? mix(t.accent, t.background, 20) : mix(t.accent, t.background, 14);
  const softText = base === 'dark' ? mix(t.accent, t.text, 55) : mix(t.accent, t.text, 72);
  return {
    '--background': t.background,
    '--foreground': t.text,
    '--card': t.surface,
    '--card-foreground': t.text,
    '--popover': mix(t.text, t.surface, 3),
    '--popover-foreground': t.text,
    '--primary': soft,
    '--primary-foreground': softText,
    '--secondary': raised,
    '--secondary-foreground': t.text,
    '--muted': raised,
    '--muted-foreground': t.muted,
    '--dim': mix(t.muted, t.background, 88),
    '--accent': raised,
    '--accent-foreground': t.text,
    '--destructive': base === 'dark' ? '#FF6B5E' : '#C42B2B',
    '--border': mix(t.text, t.background, 13),
    '--input': mix(t.text, t.background, 50), // field edges, switches off, scrollbar thumb: 3:1 or more
    '--ring': t.accent,
    '--shu': t.accent,
    // Text and marks on a solid accent fill: the ground or white, whichever reads better.
    '--shu-foreground': contrast(t.background, t.accent) > contrast('#ffffff', t.accent) ? t.background : '#ffffff',
  };
}

const luminance = (hex) => {
  const [r, g, b] = rgb(hex.replace('#', '').padEnd(6, '0').replace(/^/, '#')).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio of two #rrggbb colours, 1–21. */
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v);

/** The chosen theme, else Lacquer. */
export const resolveTheme = (themes, id) => themes.find(t => t.id === id) ?? BUILT_IN[0];

/**
 * Settings from before themes had both versions: custom themes had one `base`, and dark and light modes each picked
 * a theme. Custom themes borrow Lacquer's other version; the theme of the mode in use (dark for system) is kept.
 */
export function migrateThemes(s) {
  if (s.theme_id) return {};
  const custom = (s.custom_themes ?? []).map(({id, name, base, ...colors}) =>
    base ? {id, name, ...lacquer, [base]: {background: colors.background, surface: colors.surface, text: colors.text, muted: colors.muted, accent: colors.accent}} : {id, name, ...colors});
  const old = s.theme === 'light' ? s.theme_light : s.theme_dark;
  return {custom_themes: custom, theme_id: old === 'paper' || !old ? 'lacquer' : old};
}
