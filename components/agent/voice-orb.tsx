"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type AgentState, isDark, Orb } from "@/components/ui/orb";
import type { OrbState } from "./bars";

// The WebGL orb for the voice screen. This is the only file besides components/ui/orb.tsx that three.js reaches, and
// bars.tsx loads it with next/dynamic, so the library is fetched only when a voice screen is on show.

// Connecting and thinking are both "the agent is working". Muted and still are idle. The orb's own idle motion is enough.
const STATES: Record<OrbState, AgentState> = {
  connecting: "thinking", thinking: "thinking", listening: "listening", speaking: "talking", off: null, still: null,
};

type Colors = [string, string];

// The two ramp colours come from the app palette (blue primary), read again when the theme changes. The orb ramps
// black, first, second, white, and flips the ramp in dark mode, so each theme names its own pair.
function palette(): Colors {
  const css = getComputedStyle(document.documentElement);
  const signal = css.getPropertyValue("--signal").trim() || "#2f59df";
  const soft = css.getPropertyValue("--signal-soft").trim() || "#e5efff";
  const ink = css.getPropertyValue("--ink").trim() || "#f1f4f7";
  return isDark() ? [signal, ink] : [signal, soft];
}

export default function VoiceOrb({ state, read, live, onReady }: { state: OrbState; read: () => number; live: boolean; onReady: () => void }) {
  const [colors] = useState(palette);
  const colorsRef = useRef<Colors>(colors);
  useEffect(() => {
    const sync = () => { colorsRef.current = palette(); };
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      scheme.removeEventListener("change", sync);
    };
  }, []);

  // read() is the SDK level for what is on: the mic while listening, the agent's voice while speaking. Same scaling as the
  // CSS orb. Off those two states the orb runs its own motion (auto), which is what thinking and idle want.
  const level = useCallback(() => Math.min(1, read() * 1.6), [read]);
  const listening = state === "listening";
  const speaking = state === "speaking";
  const manual = live && (listening || speaking);
  const input = useCallback(() => (listening ? level() : 0), [listening, level]);
  const output = useCallback(() => (speaking ? level() : 0.3), [speaking, level]);

  return (
    <Orb
      className="absolute inset-0"
      colors={colors}
      colorsRef={colorsRef}
      agentState={STATES[state]}
      volumeMode={manual ? "manual" : "auto"}
      getInputVolume={input}
      getOutputVolume={output}
      onReady={onReady}
    />
  );
}
