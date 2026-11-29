"use client";

import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { StopIcon } from "@phosphor-icons/react/dist/ssr/Stop";
import { useEffect, useRef, useState } from "react";
import { languageOf } from "@/lib/engine/languages";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { speak } from "@/lib/speak";

// Reads one reply aloud in the phone's own voice, so it costs no credits. A second tap stops it. When the phone has no
// voice for the language, or the voice fails, the line says so.
export function SpeakerButton({ text, lang, ui }: { text: string; lang: Lang; ui: Lang }) {
  const [state, setState] = useState<"idle" | "speaking" | "failed">("idle");
  const mine = useRef(false);
  useEffect(() => () => {
    if (mine.current && "speechSynthesis" in window) speechSynthesis.cancel();
  }, []);

  const toggle = () => {
    if (state === "speaking") {
      mine.current = false;
      speechSynthesis.cancel();
      return setState("idle");
    }
    const bcp47 = languageOf(lang)?.speech ?? "en-IN";
    const voices = "speechSynthesis" in window ? speechSynthesis.getVoices() : [];
    // An empty list can mean the voices haven't loaded yet, so only a list with no match for the language fails here.
    if (!("speechSynthesis" in window) || (voices.length > 0 && !voices.some((v) => v.lang.toLowerCase().startsWith(bcp47.slice(0, 2).toLowerCase())))) {
      return setState("failed");
    }
    mine.current = true;
    setState("speaking");
    try {
      speak(text, bcp47, () => {
        mine.current = false;
        setState("failed");
      }, () => {
        mine.current = false;
        setState("idle");
      });
    } catch {
      mine.current = false;
      setState("failed");
    }
  };

  return (
    <>
      <button type="button" className="dm-agent-iconbtn dm-agent-speaker dm-press" aria-pressed={state === "speaking"}
        aria-label={t(ui, state === "speaking" ? "agentChatSpeakStop" : "agentChatSpeak")} onClick={toggle}>
        {state === "speaking" ? <StopIcon className="dm-i" weight="fill" aria-hidden /> : <SpeakerHighIcon className="dm-i" weight="bold" aria-hidden />}
      </button>
      {state === "failed" && <p className="dm-note" role="status">{t(ui, "agentChatNoVoice")}</p>}
    </>
  );
}
