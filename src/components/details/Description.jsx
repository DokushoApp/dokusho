import React, {useLayoutEffect, useRef, useState} from "react";
import {cn} from "@/lib/utils";

const COLLAPSED = "6.5em"; // four lines at leading-relaxed

/** Four lines, then "More" grows it downward (height animates); the button shows only when the text overflows. */
const Description = ({text}) => {
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);

  return (
    <div className="max-w-[68ch]">
      <p
        ref={ref}
        style={{maxHeight: expanded ? ref.current?.scrollHeight : COLLAPSED}}
        className={cn(
          "overflow-hidden text-sm leading-relaxed whitespace-pre-line text-muted-foreground transition-[max-height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          overflows && !expanded && "[mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
        )}
      >
        {text}
      </p>
      {(overflows || expanded) && (
        <button type="button" onClick={() => setExpanded(e => !e)} aria-expanded={expanded}
                className="mt-1 text-sm font-bold underline-offset-4 hover:underline">
          {expanded ? 'Less' : 'More'}
        </button>
      )}
    </div>
  );
};

export default Description;
