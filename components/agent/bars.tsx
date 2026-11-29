"use client";

import { useEffect, useRef } from "react";

export type BarsState = "listening" | "speaking" | "thinking" | "off" | "still";
const COUNT = 13;

// DayStrip-styled bars. While a conversation is connected they read the SDK's level on each animation frame, and they
// pause when the tab is hidden. They never show the component's own "initializing" state, since no signal drives it.
// Under reduced motion the bars hold one still height per state (set in CSS by data-state), and the thinking sweep
// is a CSS animation that the same media query stops.
export function Bars({ state, read, live }: { state: BarsState; read: () => number; live: boolean }) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const driven = live && (state === "listening" || state === "speaking");

  useEffect(() => {
    const els = bars.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!driven || reduced.matches) return;
    let frame = 0;
    let level = 0;
    const tick = () => {
      if (!document.hidden) {
        // Eased, so a sudden level doesn't snap the bars. Each bar has its own shape, so they don't move as one.
        level += (Math.min(1, read() * 1.6) - level) * 0.35;
        const t = performance.now() / 260;
        els.forEach((el, i) => {
          if (!el) return;
          const shape = 0.55 + 0.45 * Math.sin(t + i * 0.9);
          const edge = 1 - Math.abs(i - (COUNT - 1) / 2) / COUNT;
          el.style.transform = `scaleY(${Math.max(0.12, level * shape * (0.4 + edge)).toFixed(3)})`;
        });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      for (const el of els) if (el) el.style.transform = "";
    };
  }, [driven, read]);

  return (
    <div className="dm-bars" data-state={state} aria-hidden="true">
      {Array.from({ length: COUNT }, (_, i) => (
        <span key={i} className="dm-bar" style={{ "--i": i } as React.CSSProperties}
          ref={(el) => {
            bars.current[i] = el;
          }} />
      ))}
    </div>
  );
}
