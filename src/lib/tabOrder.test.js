// Run: node --test src/lib/tabOrder.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moveTab, orderTabs} from './tabOrder.js';

const fixed = ['continue', 'favourites'];

test('default order: fixed tabs first, then shelves', () => {
  assert.deepEqual(orderTabs(fixed, ['a', 'b']), ['continue', 'favourites', 'a', 'b']);
});

test('fixed tabs keep their saved places; shelves follow their own order', () => {
  const saved = ['a', 'continue', 'b', 'favourites'];
  assert.deepEqual(orderTabs(fixed, ['a', 'b'], saved), ['a', 'continue', 'b', 'favourites']);
  assert.deepEqual(orderTabs(fixed, ['b', 'a'], saved), ['b', 'continue', 'a', 'favourites']); // reordered in Settings
  assert.deepEqual(orderTabs(fixed, ['a', 'c'], saved), ['a', 'continue', 'favourites', 'c']); // b deleted, c new: to the end
});

test('moving a tab returns the new order and the shelves in order', () => {
  const order = ['continue', 'favourites', 'a', 'b'];
  assert.deepEqual(moveTab(order, 'b', 'continue', ['a', 'b']), {order: ['b', 'continue', 'favourites', 'a'], shelves: ['b', 'a']});
  assert.deepEqual(moveTab(order, 'continue', 'b', ['a', 'b']), {order: ['favourites', 'a', 'b', 'continue'], shelves: ['a', 'b']});
});
