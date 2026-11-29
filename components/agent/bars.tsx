"use client";

import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export type OrbState = "connecting" | "listening" | "speaking" | "thinking" | "off" | "still";

// The WebGL orb (three.js, a few hundred KB) is its own chunk. It is fetched when a voice screen first draws it, and
// nothing else in the app imports it.
const loadOrb = () => import("./voice-orb");
const VoiceOrb = dynamic(loadOrb, { ssr: false });
// Started when a voice conversation begins, so the chunk is in by the time the orb draws and no CSS orb shows first.
export const preloadOrb = (): void => void loadOrb().catch(() => {});

const CALM = "(prefers-reduced-motion: reduce)";
const onCalm = (notify: () => void) => {
  const query = window.matchMedia(CALM);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

// No WebGL, a lost context, or the noise texture failing to load all throw inside the canvas. Draw nothing and tell the
// orb, which keeps the CSS version.
class GlGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onFail(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

function GlLayer({ state, read, live, onCover, onFail }: { state: OrbState; read: () => number; live: boolean;
  onCover: (covered: boolean) => void; onFail: () => void }) {
  const ready = useCallback(() => onCover(true), [onCover]);
  useEffect(() => () => onCover(false), [onCover]);
  return (
    <span className="dm-orb-gl">
      <GlGuard onFail={onFail}><VoiceOrb state={state} read={read} live={live} onReady={ready} /></GlGuard>
    </span>
  );
}

// The voice screen's orb. The WebGL orb draws it when it can. The CSS orb below is the fallback: while the WebGL chunk
// loads, with no WebGL, and under reduced motion.
// The CSS orb: while a conversation is connected it reads the SDK's level on each animation frame and swells
// with it (listening reads the mic, speaking reads the agent), and it pauses when the tab is hidden. The other states are
// CSS: a turning arc for connecting and thinking, ripples for listening and speaking. Only transform and opacity change.
// Under reduced motion the orb holds one still shape per state (CSS), and the frame loop never starts.
export function Orb({ state, read, live }: { state: OrbState; read: () => number; live: boolean }) {
  const core = useRef<HTMLSpanElement>(null);
  const halo = useRef<HTMLSpanElement>(null);
  const calm = useSyncExternalStore(onCalm, () => window.matchMedia(CALM).matches, () => true);
  const [failed, setFailed] = useState(false);
  const [covered, setCovered] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  // The 3D orb stays when a card opens and only shrinks with its box, so it never swaps for the CSS orb mid-moment.
  const gl = !calm && !failed;
  const driven = live && (state === "listening" || state === "speaking") && !(gl && covered);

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
    <div className="dm-orb" data-state={state} data-gl={gl && covered ? "" : undefined} aria-hidden="true">
      {gl && <GlLayer state={state} read={read} live={live} onCover={setCovered} onFail={fail} />}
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
