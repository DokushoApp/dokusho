// Run: node --test src/lib/themes.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BUILT_IN, contrast, migrateThemes, mix, resolveTheme, themeTokens} from './themes.js';

test('contrast matches known WCAG values', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
});

test('every built-in theme keeps body and secondary text at 4.5:1 or more', () => {
  for (const theme of BUILT_IN) for (const base of ['dark', 'light']) {
    const t = theme[base], name = `${theme.name} ${base}`;
    assert.ok(contrast(t.text, t.background) >= 4.5, `${name} text`);
    assert.ok(contrast(t.muted, t.background) >= 4.5, `${name} secondary`);
    assert.ok(contrast(t.muted, t.surface) >= 4.5, `${name} secondary on surface`);
    assert.ok(contrast(t.accent, t.background) >= 4.5, `${name} accent`);
  }
});

test('every built-in theme passes WCAG on its derived tokens too', () => {
  for (const theme of BUILT_IN) for (const base of ['dark', 'light']) {
    const t = themeTokens(theme[base], base), name = `${theme.name} ${base}`;
    const bg = t['--background'];
    const pairs = [
      ['meta text', t['--dim'], bg, 4.5],
      ['accent text', t['--shu'], bg, 4.5],
      ['text on accent', t['--shu-foreground'], t['--shu'], 4.5],
      ['primary (soft accent)', t['--primary-foreground'], t['--primary'], 4.5],
      ['secondary on raised', t['--muted-foreground'], t['--muted'], 4.5],
      ['danger', t['--destructive'], bg, 4.5],
      ['field edge', t['--input'], bg, 3],
    ];
    for (const [what, fg, back, min] of pairs) assert.ok(contrast(fg, back) >= min, `${name} ${what}: ${contrast(fg, back).toFixed(2)}`);
  }
});

test('mix is OKLab and returns hex', () => {
  assert.equal(mix('#000000', '#ffffff', 100), '#000000');
  assert.equal(mix('#000000', '#ffffff', 0), '#ffffff');
  assert.match(mix('#D25837', '#0E0C0B', 20), /^#[0-9a-f]{6}$/);
});

test('tokens cover what global.css defines and follow the theme', () => {
  const tokens = themeTokens(BUILT_IN[0].dark, 'dark');
  for (const k of ['--background', '--foreground', '--card', '--border', '--input', '--shu', '--ring', '--dim']) assert.ok(k in tokens, k);
  assert.equal(tokens['--shu'], BUILT_IN[0].dark.accent);
});

test('resolveTheme falls back to Lacquer', () => {
  assert.equal(resolveTheme(BUILT_IN, 'sepia').id, 'sepia');
  assert.equal(resolveTheme(BUILT_IN, 'gone').id, 'lacquer');
});

test('old one-base settings migrate to two-version themes', () => {
  const mine = {id: 'custom-a', name: 'Mine', base: 'light', background: '#ffffff', surface: '#eeeeee', text: '#000000', muted: '#555555', accent: '#aa3300'};
  const m = migrateThemes({theme: 'light', theme_light: 'custom-a', theme_dark: 'ink', custom_themes: [mine]});
  assert.equal(m.theme_id, 'custom-a');
  assert.equal(m.custom_themes[0].light.background, '#ffffff');
  assert.equal(m.custom_themes[0].dark.background, BUILT_IN[0].dark.background);
  assert.equal(migrateThemes({theme: 'system', theme_dark: 'lacquer', theme_light: 'paper'}).theme_id, 'lacquer');
  assert.deepEqual(migrateThemes({theme_id: 'ink'}), {});
});
