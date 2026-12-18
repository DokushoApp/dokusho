// Run: node --test src/lib/chapters.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapterRows, filterRows, groups, pickToDownload, previousKeys, readKey, sortRows} from './chapters.js';

// Newest first, as sources send them. Ch. 2 has two versions.
const chapters = [
  {id: 'c3', number: 3, title: 'Three', scanlator: 'Alpha', date: '2024-03-01'},
  {id: 'c2a', number: 2, title: 'Two', scanlator: 'Alpha', date: '2024-02-01'},
  {id: 'c2b', number: 2, title: 'Two', scanlator: 'Beta', date: '2024-02-03'},
  {id: 'x', number: null, title: 'Extra', scanlator: 'Beta'},
  {id: 'c1', number: 1, title: 'One', scanlator: 'Beta', date: '2024-01-01'},
];

test('versions of a chapter share one row and one read key', () => {
  const rows = chapterRows(chapters);
  assert.deepEqual(rows.map(r => r.key), ['n:3', 'n:2', 'id:x', 'n:1']);
  assert.equal(rows[1].versions.length, 2);
  assert.equal(rows[1].chapter.id, 'c2a'); // first listed
  assert.equal(chapterRows(chapters, 'Beta')[1].chapter.id, 'c2b'); // preferred group
  assert.equal(chapterRows(chapters, 'Alpha', c => c.id === 'c2b')[1].chapter.id, 'c2b'); // a downloaded version wins
  assert.equal(readKey(chapters[2]), readKey(chapters[1]));
});

test('groups are listed by how many chapters they have', () => {
  assert.deepEqual(groups(chapters), ['Beta', 'Alpha']);
});

test('sorting by number and date puts rows without a value last', () => {
  const rows = chapterRows(chapters);
  assert.deepEqual(sortRows(rows, 'number', 'asc').map(r => r.key), ['n:1', 'n:2', 'n:3', 'id:x']);
  assert.deepEqual(sortRows(rows, 'number', 'desc').map(r => r.key), ['n:3', 'n:2', 'n:1', 'id:x']);
  assert.deepEqual(sortRows(rows, 'date', 'desc').map(r => r.key), ['n:3', 'n:2', 'n:1', 'id:x']);
  assert.deepEqual(sortRows(rows, 'source', 'asc').map(r => r.key), ['n:1', 'id:x', 'n:2', 'n:3']);
});

test('search matches number, title or group', () => {
  const rows = chapterRows(chapters);
  assert.deepEqual(filterRows(rows, 'ch 2').map(r => r.key), ['n:2']);
  assert.deepEqual(filterRows(rows, 'extra').map(r => r.key), ['id:x']);
  assert.deepEqual(filterRows(rows, 'alpha').map(r => r.key), ['n:3', 'n:2']);
  assert.equal(filterRows(rows, '  '), rows);
});

test('previous chapters are the lower numbers', () => {
  const rows = chapterRows(chapters);
  assert.deepEqual(previousKeys(rows, rows[0]).sort(), ['n:1', 'n:2']);
  assert.deepEqual(previousKeys(rows, rows[3]), []);
});

test('download picks: oldest first, unread only, downloaded skipped', () => {
  const rows = chapterRows(chapters);
  const ids = (list) => list.map(c => c.id);
  assert.deepEqual(ids(pickToDownload(rows, new Set(['n:1']), 'unread')), ['x', 'c2a', 'c3']);
  assert.deepEqual(ids(pickToDownload(rows, new Set(), 'all', c => c.id === 'c3')), ['c1', 'x', 'c2a']);
  const many = chapterRows(Array.from({length: 8}, (_, i) => ({id: `k${8 - i}`, number: 8 - i})));
  assert.deepEqual(ids(pickToDownload(many, new Set(['n:1', 'n:2']), 'next')), ['k3', 'k4', 'k5', 'k6', 'k7']);
});
