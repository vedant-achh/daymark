"use client";

import { ReactLenis, type LenisRef } from "lenis/react";
import { cancelFrame, frame, useReducedMotionConfig } from "motion/react";
import { type ReactElement, type ReactNode, useEffect, useRef } from "react";
import "lenis/dist/lenis.css";

// Smooth scroll for the About page: Lenis on the window, driven from Motion's frame loop so useScroll reads the position
// Lenis just wrote. Motion's own Lenis guide runs it in `frame.setup`, the first step of a frame, before useScroll
// measures in `read`; `frame.update` would leave scroll-linked animations a frame behind. Inner scrollers opt out with
// data-lenis-prevent (the drawer's popup carries it). Reduced motion means the page scrolls natively and Lenis never
// mounts, so html gets no lenis class.
export function SmoothScroll({ children }: { children: ReactNode }): ReactElement {
  const lenis = useRef<LenisRef>(null);
  const reduce = useReducedMotionConfig();

  useEffect(() => {
    if (reduce) return;
    function update({ timestamp }: { timestamp: number }): void {
      lenis.current?.lenis?.raf(timestamp);
    }
    frame.setup(update, true);
    return () => cancelFrame(update);
  }, [reduce]);

  if (reduce) return <>{children}</>;
  return (
    <ReactLenis root options={{ autoRaf: false }} ref={lenis}>
      {children}
    </ReactLenis>
  );
}
