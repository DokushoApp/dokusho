// Run: node --test src/lib/migrate.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {migrateList} from './migrate.js';

const old = {id: 'a1', source_id: 'mangadex', title: 'Old', cover: 'old.jpg', category: 'reading', favourite: true,
  last_read: {id: 'md-12', number: 12, page: 7, at: '2026-01-01'}, created_at: '2025-01-01'};
const other = {id: 'b', source_id: 'mangadex', title: 'Other', category: 'done'};
const target = {id: 'p-77', source_id: 'phenix', title: 'New', cover: 'new.jpg'};
const chapters = [{id: 'p12', number: 12}, {id: 'p12b', number: 12}, {id: 'p11', number: 11}, {id: 'ext', number: 13, externalUrl: 'x'}];

test('the entry moves in place and keeps shelf, favourite and dates', () => {
  const list = migrateList([old, other], old, target, chapters, 'now');
  assert.equal(list.length, 2);
  const [m] = list;
  assert.deepEqual([m.id, m.source_id, m.title, m.cover, m.category, m.favourite, m.created_at], ['p-77', 'phenix', 'New', 'new.jpg', 'reading', true, '2025-01-01']);
  assert.deepEqual([m.last_read.id, m.last_read.page], ['p12', 0]);
  assert.equal(m.chapters_total, 2); // versions merged, external left out
  assert.equal(list[1], other);
});

test('an unmatched last chapter is dropped; an existing target merges', () => {
  const [m] = migrateList([old], old, target, [{id: 'p1', number: 1}]);
  assert.equal(m.last_read, null);
  const merged = migrateList([old, {...target, category: 'x', favourite: false}], old, target, chapters);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].category, 'reading');
});

test('a series not in the library leaves it unchanged', () => {
  const list = [other];
  assert.equal(migrateList(list, old, target, chapters), list);
});
