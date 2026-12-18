// Scroll bars show only while something scrolls (styles/global.css → [data-scrolling]): every scroll marks the
// scrolled element, and the mark goes 900ms after the last scroll. Dragging the bar scrolls too, so it stays shown.
const timers = new WeakMap();

document.addEventListener('scroll', (e) => {
  const el = e.target === document ? document.documentElement : e.target;
  if (!(el instanceof Element)) return;
  el.setAttribute('data-scrolling', '');
  clearTimeout(timers.get(el));
  timers.set(el, setTimeout(() => el.removeAttribute('data-scrolling'), 900));
}, {capture: true, passive: true});
