import {useEffect, useRef, useState} from 'react';

/**
 * For a sticky bar: put the returned ref on an empty element right before the bar. `stuck` is true once that marker
 * has scrolled above `offset` px from the top of the screen's scroller, i.e. when content is passing under the bar.
 */
export default function useStuck(offset = 0) {
  const ref = useRef(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0) + offset + 1),
      {root: el.closest('[data-scroller]'), rootMargin: `-${offset}px 0px 0px 0px`});
    io.observe(el);
    return () => io.disconnect();
  }, [offset]);
  return [ref, stuck];
}
