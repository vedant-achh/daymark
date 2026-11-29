"use client";

import { useReducedMotionConfig, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { type ReactElement, type ReactNode, useId, useRef } from "react";
import { useMounted } from "./use-mounted";

// A worker's spoken line running along an SVG path, shown a little at a time as the reader scrolls. The path is
// drawn for a 400 by 440 box (`d` is in those units) and the box keeps its shape at any width, so the line reads in
// order from the top of the path down. What hides the line is a plain panel the colour of the page, which slides
// down off the box as the box crosses the screen: only transform moves, and nothing is redrawn. Under reduced motion
// there is no panel, so the line is static text. `ends` are the marks at the path's two ends, placed by the page.
const TEXT_PATH_BOX = { width: 400, height: 440 } as const;

export function TextPath({ text, d, ends }: { text: string; d: string; ends?: ReactNode }): ReactElement {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  // The panel is added only after mount, so the server's HTML shows the line, and only without reduced motion, which is
  // read after mount so the first client render matches the server's.
  const mounted = useMounted();
  const reduced = useReducedMotionConfig();
  const armed = mounted && !reduced;
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 85%", "end 45%"] });
  const cover = useTransform(scrollYProgress, [0, 1], ["translateY(0%)", "translateY(100%)"]);
  return (
    <div ref={box} className="about-path" style={{ aspectRatio: `${TEXT_PATH_BOX.width} / ${TEXT_PATH_BOX.height}` }}>
      <svg viewBox={`0 0 ${TEXT_PATH_BOX.width} ${TEXT_PATH_BOX.height}`} role="img" aria-label={text} className="about-path-svg">
        <path id={id} d={d} fill="none" className="about-path-line" />
        <text className="about-path-text" aria-hidden>
          <textPath href={`#${id}`} startOffset="9%">{text}</textPath>
        </text>
      </svg>
      {ends}
      {armed && <m.div className="about-path-cover" style={{ transform: cover }} aria-hidden />}
    </div>
  );
}
