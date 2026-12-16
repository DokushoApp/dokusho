import React from "react";

/** The series cover: a fixed-width 2:3 frame that never stretches with the text beside it. */
const Cover = ({src}) => (
  <div className="aspect-[2/3] w-36 shrink-0 self-start overflow-hidden rounded-md bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent),0_14px_26px_-16px_rgba(0,0,0,.7)] sm:w-52">
    {src && <img src={src} alt="" className="size-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}/>}
  </div>
);

export default Cover;
