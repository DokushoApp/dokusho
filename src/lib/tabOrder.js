// Library tab order. Pure: `node --test src/lib/tabOrder.test.js` runs it.

/**
 * The tabs in order. `fixed` tabs (Continue, Favourites) keep the places saved in `saved`; shelves fill the
 * other places in `shelves` order, so reordering shelves in Settings still shows here. Unknown ids are dropped,
 * new ones go to the end.
 */
export function orderTabs(fixed, shelves, saved = []) {
  const known = new Set([...fixed, ...shelves]);
  const order = saved.filter(id => known.has(id));
  for (const id of [...fixed, ...shelves]) if (!order.includes(id)) order.push(id);
  const queue = [...shelves];
  return order.map(id => (shelves.includes(id) ? queue.shift() : id));
}

/** Move tab `from` to `to`'s place: the new saved order, and the shelves in their new order. */
export function moveTab(order, from, to, shelves) {
  const next = [...order];
  const [moved] = next.splice(next.indexOf(from), 1);
  next.splice(order.indexOf(to), 0, moved);
  return {order: next, shelves: next.filter(id => shelves.includes(id))};
}
