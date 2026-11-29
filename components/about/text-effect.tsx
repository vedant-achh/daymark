"use client";

import { useInView, useReducedMotionConfig, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { type ReactElement, useRef } from "react";
import { useMounted } from "./use-mounted";

// motion-primitives' text-effect, cut down to the one preset the About page uses: a whole word at a time, each rising a
// little as it fades in, once, when the text first comes into view. Words are split on spaces, which every script this
// page is written in (Devanagari and Latin) uses between words. Only transform and opacity move. The server's HTML and
// the hydrating render are plain, visible text; the animation arms only after mount, and only when the phone doesn't
// ask for reduced motion, which is read after mount so the first client render matches the server's.
const line: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06 } },
};

const word: Variants = {
  hidden: { opacity: 0, transform: "translateY(0.4em)" },
  shown: { opacity: 1, transform: "translateY(0em)", transition: { duration: 0.45, ease: [0.23, 1, 0.32, 1] } },
};

// Mounted only once the effect is armed, so its ref exists when useInView starts watching.
function Words({ text }: { text: string }): ReactElement {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  return (
    <m.span ref={ref} variants={line} initial="hidden" animate={seen ? "shown" : "hidden"}>
      {text.split(" ").map((w, i) => (
        // The words never reorder, so the index is a stable key. Each is inline-block so it can rise on its own.
        <span key={i}>
          {i > 0 && " "}
          <m.span variants={word} className="about-word">{w}</m.span>
        </span>
      ))}
    </m.span>
  );
}

export function TextEffect({ text }: { text: string }): ReactElement {
  const mounted = useMounted();
  const reduce = useReducedMotionConfig();
  return mounted && !reduce ? <Words text={text} /> : <span>{text}</span>;
}
