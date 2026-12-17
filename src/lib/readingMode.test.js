// Run: node --test src/lib/readingMode.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modeFromDetails, modeFromPages, pickMode} from './readingMode.js';

test('a webtoon tag beats a left/right source; otherwise the source beats tags', () => {
  assert.deepEqual(modeFromDetails({readingMode: 'right-to-left', tags: ['Manhua']}), {mode: 'webtoon', reason: 'tags'});
  assert.deepEqual(modeFromDetails({readingMode: 'left-to-right', tags: ['Manga']}), {mode: 'left-to-right', reason: 'source'});
});

test('tags: long strip and manhwa read as webtoon, manga right to left', () => {
  assert.equal(modeFromDetails({tags: ['Action', 'Long Strip']}).mode, 'webtoon');
  assert.equal(modeFromDetails({tags: [' Manhwa ']}).mode, 'webtoon');
  assert.equal(modeFromDetails({tags: ['Manga', 'Drama']}).mode, 'right-to-left');
});

test('no signal gives null', () => {
  assert.equal(modeFromDetails({tags: ['Web Comic', 'Full Color']}), null);
  assert.equal(modeFromDetails({readingMode: 'sideways'}), null);
  assert.equal(modeFromDetails(undefined), null);
});

test('pages: tall strips are webtoon, printed pages say nothing', () => {
  assert.equal(modeFromPages([{width: 800, height: 12000}, {width: 800, height: 9000}, {width: 800, height: 1200}]).mode, 'webtoon');
  assert.equal(modeFromPages([{width: 1000, height: 1500}, {width: 1000, height: 1400}]), null);
  assert.equal(modeFromPages([{width: 0, height: 0}]), null);
});

test('tall pages overrule a source that says right to left; a webtoon answer stands', () => {
  const strips = {mode: 'webtoon', reason: 'pages'};
  assert.equal(pickMode({mode: 'right-to-left', reason: 'source'}, strips), strips);
  assert.equal(pickMode({mode: 'right-to-left', reason: 'source'}, null).mode, 'right-to-left');
  assert.equal(pickMode({mode: 'webtoon', reason: 'tags'}, null).mode, 'webtoon');
  assert.equal(pickMode(null, null), null);
});
