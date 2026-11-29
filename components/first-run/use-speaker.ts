"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type ReadPlan, wordAt } from "@/lib/first-run";
import { hasRemoteVoice, speak } from "@/lib/speak";

// Without boundary events a word lasts about this long, and the lit word steps on at that pace.
const MS_PER_WORD = 420;
// How long to wait for a first boundary event before timing the words evenly.
const BOUNDARY_WAIT_MS = 1000;

const tagBase = (tag: string): string => (tag.toLowerCase().replace("_", "-").split("-", 1)[0] ?? "");

// True when the device has a voice for the language, whatever its region.
function hasVoice(bcp47: string): boolean {
  if (hasRemoteVoice(bcp47)) return true;
  if (typeof speechSynthesis === "undefined") return false;
  const base = tagBase(bcp47);
  return speechSynthesis.getVoices().some((voice) => tagBase(voice.lang) === base);
}

function onVoices(notify: () => void): () => void {
  if (typeof speechSynthesis === "undefined") return () => {};
  speechSynthesis.addEventListener("voiceschanged", notify);
  return () => speechSynthesis.removeEventListener("voiceschanged", notify);
}

// A phone lists its voices a moment after the page loads, so the check is read again when the list changes. The server
// and the hydrating render see no voices, so the first paint matches and the controls appear once the list is known.
export function useVoiceCheck(): (bcp47: string) => boolean {
  const voices = useSyncExternalStore(onVoices, () => (typeof speechSynthesis === "undefined" ? 0 : speechSynthesis.getVoices().length), () => 0);
  return (bcp47) => (voices > 0 || hasRemoteVoice(bcp47)) && hasVoice(bcp47);
}

export type Speaker = {
  speaking: boolean;
  active: number; // the word being said, when a plan was given; -1 otherwise
  say: (text: string, bcp47: string, plan?: ReadPlan) => void;
  stop: () => void;
};

// Says one text at a time in the device's voice. With a plan, `active` follows the words as they are said, from the
// utterance's boundary events, or evenly timed when none comes. A device with no voice for the language says nothing
// and the screen stays as it is. Everything stops when the screen goes.
export function useSpeaker(): Speaker {
  const run = useRef(0); // each say() takes the next number, so a stale callback can tell it has been replaced
  const timers = useRef<{ wait?: ReturnType<typeof setTimeout>; tick?: ReturnType<typeof setInterval> }>({});
  const [speaking, setSpeaking] = useState(false);
  const [active, setActive] = useState(-1);

  const clearTimers = useCallback(() => {
    clearTimeout(timers.current.wait);
    clearInterval(timers.current.tick);
  }, []);

  const stop = useCallback(() => {
    run.current += 1;
    clearTimers();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setSpeaking(false);
    setActive(-1);
  }, [clearTimers]);

  const say = useCallback((text: string, bcp47: string, plan?: ReadPlan) => {
    const id = ++run.current;
    clearTimers();
    setActive(-1);
    if (!hasVoice(bcp47)) {
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    let heard = false;
    const finish = () => {
      if (run.current !== id) return;
      clearTimers();
      setSpeaking(false);
      setActive(-1);
    };
    speak(text, bcp47, finish, finish, plan && ((charIndex) => {
      if (run.current !== id) return;
      heard = true;
      clearTimeout(timers.current.wait);
      clearInterval(timers.current.tick);
      setActive(wordAt(plan, charIndex));
    }));
    if (plan) {
      timers.current.wait = setTimeout(() => {
        if (heard || run.current !== id) return;
        const began = performance.now();
        timers.current.tick = setInterval(() => {
          setActive(Math.min(plan.words.length - 1, Math.floor((performance.now() - began) / MS_PER_WORD)));
        }, 100);
      }, BOUNDARY_WAIT_MS);
    }
  }, [clearTimers]);

  useEffect(() => stop, [stop]);

  return { speaking, active, say, stop };
}
