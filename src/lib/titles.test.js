import test from 'node:test';
import assert from 'node:assert/strict';
import {normal, titleMatch, titleQueries} from './titles.js';

test('normal folds case, accents, punctuation and ×', () => {
  assert.equal(normal('SPY×FAMILY'), normal('Spy x Family'));
  assert.equal(normal('Pokémon Adventures'), 'pokemon adventures');
  assert.equal(normal("Frieren: Beyond Journey's End"), 'frieren beyond journey s end');
});

test('queries: each title as written, then cleaned, then subtitles cut, no repeats', () => {
  assert.deepEqual(titleQueries(['SPY×FAMILY', 'Spy x Family', 'スパイファミリー']), ['SPY×FAMILY', 'SPY x FAMILY', 'スパイファミリー']);
  assert.deepEqual(titleQueries(["Frieren: Beyond Journey's End", 'Sousou no Frieren']),
    ["Frieren: Beyond Journey's End", 'Frieren Beyond Journeys End', 'Sousou no Frieren', 'Frieren']);
  assert.deepEqual(titleQueries(['2.5 Dimensional Seduction']), ['2.5 Dimensional Seduction']);
  assert.equal(titleQueries(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(x => x.repeat(3)), 6).length, 6);
});

test('match: exact on any title, close on whole words, nothing for short or partial words', () => {
  const titles = ["Frieren: Beyond Journey's End", 'Sousou no Frieren'];
  assert.equal(titleMatch('Sousou no Frieren', titles), 'exact');
  assert.equal(titleMatch('Frieren', titles), 'close');
  assert.equal(titleMatch('Sousou no Frieren (Official)', titles), 'close');
  assert.equal(titleMatch('Spy', ['Spy x Family']), null);
  assert.equal(titleMatch('One Punch-Man', ['One Piece']), null);
  assert.equal(titleMatch('Pieces', ['One Piece']), null);
});
