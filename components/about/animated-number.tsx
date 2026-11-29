"use client";

import { useInView, useReducedMotionConfig, useSpring, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { type ReactElement, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { numberText } from "@/lib/animated-number";

// A count that rolls from 0 to `value` once, when it first comes into view. It is the one place the page shows a figure
// rolling, so it takes longer than the app's 0.25 s number spring. The server's HTML holds the final value, so a page
// that never gets its script still reads right; once hydrated, the number drops to 0 and waits to be seen. Under
// reduced motion it stays on the final value.
const ROLL = { bounce: 0, visualDuration: 1.4 } as const;

export function AnimatedNumber({ value, locale = "en-IN", className }: { value: number; locale?: string; className?: string }): ReactElement {
  const ref = useRef<HTMLSpanElement>(null);
  const armed = useRef(false);
  const reduce = useReducedMotionConfig();
  const seen = useInView(ref, { once: true, amount: 0.8 });
  const text = useMemo(() => numberText("count", locale), [locale]);
  const spring = useSpring(value, ROLL);
  const display = useTransform(spring, text);

  // Before paint where it can: back to 0, once, so the final value waits to be rolled to.
  useLayoutEffect(() => {
    if (reduce || armed.current) return;
    armed.current = true;
    spring.jump(0);
  }, [reduce, spring]);

  useEffect(() => {
    if (reduce) spring.jump(value);
    else if (seen) spring.set(value);
  }, [reduce, seen, value, spring]);

  return <m.span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>{display}</m.span>;
}
