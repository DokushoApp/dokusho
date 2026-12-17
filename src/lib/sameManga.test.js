// Run: node --test src/lib/sameManga.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sameManga} from './sameManga.js';

test('the same id from two sources is two series', () => {
  assert.equal(sameManga({id: 'solo-leveling', source_id: 'a'}, {id: 'solo-leveling', source_id: 'b'}), false);
  assert.equal(sameManga({id: 'solo-leveling', source_id: 'a'}, {id: 'solo-leveling', source_id: 'a'}), true);
  assert.equal(sameManga({id: 'x', source_id: 'a'}, {id: 'y', source_id: 'a'}), false);
  assert.equal(sameManga(null, {id: 'x'}), false);
});
