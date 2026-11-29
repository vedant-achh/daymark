"use client";

import { ReactLenis, type LenisRef } from "lenis/react";
import { cancelFrame, frame, useReducedMotionConfig } from "motion/react";
import { type ReactElement, type ReactNode, useEffect, useRef } from "react";
import "lenis/dist/lenis.css";
import { useMounted } from "./use-mounted";

// Smooth scroll for the About page: Lenis on the window, driven from Motion's frame loop so useScroll reads the position
// Lenis just wrote. Motion's own Lenis guide runs it in `frame.setup`, the first step of a frame, before useScroll
// measures in `read`; `frame.update` would leave scroll-linked animations a frame behind. Inner scrollers opt out with
// data-lenis-prevent (the drawer's popup carries it). The phone's reduced-motion setting is read only after mount, so
// the first client render is the server's; when it is on, Lenis is dropped and the page scrolls natively.
export function SmoothScroll({ children }: { children: ReactNode }): ReactElement {
  const lenis = useRef<LenisRef>(null);
  const mounted = useMounted();
  const reduced = useReducedMotionConfig();
  const reduce = mounted && reduced;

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
