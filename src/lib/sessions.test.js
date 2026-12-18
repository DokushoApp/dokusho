import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BREAK_MS, chapterLine, chapterRange, finish, newSession, reach, spend, stoppedAt, timeRead} from './sessions.js';

const manga = {id: 's1', source_id: 'md', title: 'Solo'};
const ch = (n) => ({id: `c${n}`, number: n, title: ''});

test('reading time goes to the chapter in view; a long gap is a break', () => {
  let s = newSession(manga, 0);
  s = reach(s, ch(18), 0);
  s = spend(s, 'c18', 0, 60_000);
  s = spend(s, 'c18', 60_000, 60_000 + BREAK_MS + 1);
  assert.equal(s.active_ms, 60_000);
  assert.equal(s.break_ms, BREAK_MS + 1);
  assert.equal(s.chapters[0].active_ms, 60_000);
  assert.equal(s.chapters[0].breaks, 1);
  assert.equal(s.ended, 60_000 + BREAK_MS + 1);
});

test('chapters join once, keep their last page, and say where you stopped', () => {
  let s = newSession(manga, 0);
  s = reach(s, ch(18), 3);
  s = reach(s, ch(19), 0);
  s = reach(s, ch(18), 19);
  s = finish(s, ch(18));
  assert.deepEqual(s.chapters.map(c => c.id), ['c18', 'c19']);
  assert.equal(stoppedAt(s), 'Finished ch 18');
  s = reach(s, ch(25), 11);
  assert.equal(chapterRange(s), 'Ch 18 → 25');
  assert.equal(stoppedAt(s), 'Stopped at ch 25, p 12');
  assert.equal(chapterLine(s.chapters[0]), 'Ch 18 finished');
  s = finish(s, ch(30)); // crossed before its position was saved
  assert.equal(s.chapters.at(-1).finished, true);
  assert.equal(s.last.id, 'c25');
});

test('sessions from the old history have no time', () => {
  const s = {chapters: [{id: 'a', number: 88, page: 29}], last: {id: 'a', page: 29}, active_ms: null};
  assert.equal(timeRead(s), null);
  assert.equal(chapterRange(s), 'Ch 88');
  assert.equal(stoppedAt(s), 'Stopped at ch 88, p 30');
});
