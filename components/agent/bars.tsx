"use client";

import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import { useEffect, useRef } from "react";

export type OrbState = "connecting" | "listening" | "speaking" | "thinking" | "off" | "still";

// The voice screen's orb. While a conversation is connected it reads the SDK's level on each animation frame and swells
// with it (listening reads the mic, speaking reads the agent), and it pauses when the tab is hidden. The other states are
// CSS: a turning arc for connecting and thinking, ripples for listening and speaking. Only transform and opacity change.
// Under reduced motion the orb holds one still shape per state (CSS), and the frame loop never starts.
export function Orb({ state, read, live }: { state: OrbState; read: () => number; live: boolean }) {
  const core = useRef<HTMLSpanElement>(null);
  const halo = useRef<HTMLSpanElement>(null);
  const driven = live && (state === "listening" || state === "speaking");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!driven || reduced.matches) return;
    let frame = 0;
    let level = 0;
    const tick = () => {
      if (!document.hidden) {
        // Eased, so a sudden level doesn't snap the orb.
        level += (Math.min(1, read() * 1.6) - level) * 0.3;
        if (core.current) core.current.style.transform = `scale(${(1 + level * 0.18).toFixed(3)})`;
        if (halo.current) halo.current.style.transform = `scale(${(1 + level * 0.4).toFixed(3)})`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const els = [core.current, halo.current];
    return () => {
      cancelAnimationFrame(frame);
      for (const el of els) if (el) el.style.transform = "";
    };
  }, [driven, read]);

  return (
    <div className="dm-orb" data-state={state} aria-hidden="true">
      <span className="dm-orb-halo" ref={halo} />
      <span className="dm-orb-ripple" />
      <span className="dm-orb-ripple dm-orb-ripple-2" />
      <span className="dm-orb-spin" />
      <span className="dm-orb-core" ref={core}>
        {state === "off" && <MicrophoneSlashIcon className="dm-i dm-i-40" weight="bold" aria-hidden />}
      </span>
    </div>
  );
}
