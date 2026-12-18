// Run: node --test src/lib/chapterFlow.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flowItems, neighbour, readingOrder, spreads} from './chapterFlow.js';

// Newest first, as sources send them. 42 is only on the official site; 44 isn't listed at all.
const chapters = [
  {id: 'c45', number: 45},
  {id: 'c43', number: 43, title: 'Summit'},
  {id: 'c42', number: 42, externalUrl: 'https://example.com/42'},
  {id: 'c41b', number: 41, scanlator: 'Beta', externalUrl: 'https://example.com/41'},
  {id: 'c41a', number: 41, scanlator: 'Alpha'},
  {id: 'c40', number: 40},
];
const order = readingOrder(chapters, 'Beta');
const ch = (id) => order.find(r => r.chapter.id === id).chapter;
const ready = (id, n) => ({chapter: ch(id), pages: Array.from({length: n}, (_, i) => `${id}/${i}`), status: 'ready'});
const kinds = (list) => list.map(it => it.kind === 'page' ? `${it.chapter.number}:${it.page + 1}` : it.kind);

test('reading order is oldest first, with a readable version picked over the preferred site-only one', () => {
  assert.deepEqual(order.map(r => [r.chapter.id, r.external]), [['c40', false], ['c41a', false], ['c42', true], ['c43', false], ['c45', false]]);
});

test('neighbours step over site-only chapters and name them', () => {
  const next = neighbour(order, ch('c41a'), 1);
  assert.equal(next.chapter.id, 'c43');
  assert.deepEqual(next.skipped.map(c => c.id), ['c42']);
  assert.equal(neighbour(order, ch('c43'), -1).chapter.id, 'c41a');
  assert.equal(neighbour(order, ch('c45'), 1).chapter, null);
  assert.equal(neighbour(order, {id: 'gone', number: 99}, 1).chapter, null);
});

test('a divider sits between chapters; with dividers off only a gap or a skipped chapter keeps one', () => {
  const chain = [ready('c40', 2), ready('c41a', 1), ready('c43', 1), ready('c45', 1)];
  assert.deepEqual(kinds(flowItems(chain, order, true)), ['40:1', '40:2', 'divider', '41:1', 'divider', '43:1', 'divider', '45:1', 'end']);
  const quiet = flowItems(chain, order, false);
  assert.deepEqual(kinds(quiet), ['40:1', '40:2', '41:1', 'divider', '43:1', 'divider', '45:1', 'end']);
  assert.deepEqual(quiet[3].skipped.map(c => c.id), ['c42']);
  assert.equal(quiet[3].missing, null); // 42 is listed, only not readable here
  assert.deepEqual(quiet[5].missing, [44, 44]);
});

test('loading and failed chapters: one loading above shows nothing, at the end it shows, and a failure stops the flow', () => {
  const loading = (id) => ({chapter: ch(id), pages: [], status: 'loading'});
  assert.deepEqual(kinds(flowItems([loading('c40'), ready('c41a', 1), loading('c43')], order, true)), ['41:1', 'loading']);
  const failed = flowItems([ready('c41a', 1), {chapter: ch('c43'), pages: [], status: 'error', error: 'timeout'}], order, true);
  assert.deepEqual(kinds(failed), ['41:1', 'error']);
  assert.equal(failed[1].error, 'timeout');
});

test('item keys stay the same when a chapter loads above', () => {
  const before = flowItems([ready('c41a', 2)], order, true).map(it => it.key);
  const after = flowItems([ready('c40', 3), ready('c41a', 2)], order, true).map(it => it.key);
  assert.deepEqual(before, ['n:41#0', 'n:41#1']);
  assert.deepEqual(after.slice(-2), before);
});

// Spreads: 41 has 21 pages (odd) or 20 (even), then 43.
const chain = (n41, divider) => flowItems([ready('c41a', n41), ready('c43', 4)], order, divider);
const screens = (items) => spreads(items, items.findIndex(it => it.key === 'n:41#0')).map(kinds);

test('with a divider page, it takes the free pane beside an odd last page, else gets a screen of its own', () => {
  assert.deepEqual(screens(chain(21, true)).slice(-3), [['41:21', 'divider'], ['43:1', '43:2'], ['43:3', '43:4']]);
  assert.deepEqual(screens(chain(20, true)).slice(-4), [['41:19', '41:20'], ['divider'], ['43:1', '43:2'], ['43:3', '43:4']]);
});

test('with no divider page, an odd last page pairs with the next chapter\'s first page', () => {
  const items = flowItems([ready('c40', 3), ready('c41a', 3)], order, false);
  assert.deepEqual(spreads(items, items.findIndex(it => it.key === 'n:40#0')).map(kinds), [['40:1', '40:2'], ['40:3', '41:1'], ['41:2', '41:3']]);
});

test('a chapter loading above never moves the pairs from the opened chapter on', () => {
  const at = (items) => spreads(items, items.findIndex(it => it.key === 'n:41#0')).map(kinds);
  assert.deepEqual(at(flowItems([ready('c41a', 4)], order, false)), [['41:1', '41:2'], ['41:3', '41:4']]);
  assert.deepEqual(at(flowItems([ready('c40', 3), ready('c41a', 4)], order, false)),
    [['40:1'], ['40:2', '40:3'], ['41:1', '41:2'], ['41:3', '41:4']]);
});
