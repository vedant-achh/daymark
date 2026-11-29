"use client";

import { PaperPlaneRightIcon } from "@phosphor-icons/react/dist/ssr/PaperPlaneRight";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { StopIcon } from "@phosphor-icons/react/dist/ssr/Stop";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { STT_MAX_S } from "@/lib/agent/config";
import { suggestionsFor } from "@/lib/agent/suggestions";
import { languageOf } from "@/lib/engine/languages";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

type Note = "Check" | "Denied" | "Empty" | "Error" | "Limit";
type Take = { recorder: MediaRecorder; stream: MediaStream; started: number };

// Speak to write, for the eight languages the voice agent can't hear: record, send the audio to /api/transcribe, and put the
// words in the box. Nothing goes to the agent until the worker taps send. Shown only when /api/status says Sarvam is set.
function useDictation(lang: Lang, onText: (words: string) => void) {
  const [available, setAvailable] = useState(false);
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [seconds, setSeconds] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const take = useRef<Take | null>(null);
  const chatOnly = languageOf(lang)?.voice === "chat";

  useEffect(() => {
    if (!chatOnly) return;
    let current = true;
    fetch("/api/status").then((r) => r.json()).then((s: { sarvam?: unknown }) => {
      if (current) setAvailable(s.sarvam === true);
    }).catch(() => {});
    return () => {
      current = false;
    };
  }, [chatOnly]);

  // Leaving the screen mid-recording lets the mic go, and what was recorded is dropped, not sent off to be transcribed.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const open = take.current;
      if (!open) return;
      open.recorder.onstop = null;
      if (open.recorder.state === "recording") open.recorder.stop();
      open.stream.getTracks().forEach((track) => track.stop());
      take.current = null;
    };
  }, []);
  // The mic is asked for before `state` shows it, so a second tap in that moment would open a second recording and lose the first.
  const opening = useRef(false);

  const stop = useCallback(() => {
    if (take.current?.recorder.state === "recording") take.current.recorder.stop();
  }, []);
  useEffect(() => {
    if (state !== "recording") return;
    const tick = setInterval(() => {
      const elapsed = Math.floor((Date.now() - (take.current?.started ?? Date.now())) / 1000);
      setSeconds(elapsed);
      if (elapsed >= STT_MAX_S) stop();
    }, 250);
    return () => clearInterval(tick);
  }, [state, stop]);

  const upload = async (audio: Blob, length: number) => {
    setState("working");
    try {
      const res = await fetch(`/api/transcribe?lang=${encodeURIComponent(lang)}&s=${length}`, {
        method: "POST", headers: { "content-type": audio.type }, body: audio,
      });
      if (!res.ok) {
        setNote(res.status === 429 ? "Limit" : "Error");
        return;
      }
      const words = ((await res.json()) as { text?: unknown }).text;
      if (typeof words === "string" && words.trim() !== "") {
        onText(words.trim());
        setNote("Check");
      } else setNote("Empty");
    } catch {
      setNote("Error");
    } finally {
      setState("idle");
    }
  };

  const start = async () => {
    if (opening.current || take.current) return;
    opening.current = true;
    setNote(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setNote("Denied");
      return;
    } finally {
      opening.current = false;
    }
    // The composer went away while the mic was being asked for: let it go at once.
    if (!alive.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    const started = Date.now();
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      take.current = null;
      const length = Math.min(STT_MAX_S, Math.max(1, Math.ceil((Date.now() - started) / 1000)));
      const audio = new Blob(chunks, { type: (recorder.mimeType || "audio/webm").split(";", 1)[0] });
      if (audio.size === 0) {
        setNote("Empty");
        setState("idle");
      } else void upload(audio, length);
    };
    take.current = { recorder, stream, started };
    setSeconds(0);
    setState("recording");
    recorder.start();
  };
  return { show: chatOnly && available, state, seconds, note, start, stop };
}

// The pinned foot of the chat. The send button looks live only once there is text to send.
export function Composer({ lang, onSend, disabled, focus = false }: { lang: Lang; onSend: (text: string) => void; disabled: boolean; focus?: boolean }) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const mic = useDictation(lang, (words) => {
    setText((before) => (before.trim() === "" ? words : `${before.trim()} ${words}`).slice(0, 500));
    setTimeout(() => input.current?.focus());
  });
  // The noisy-site chip switches to typing with the cursor already in the box.
  useEffect(() => {
    if (focus) input.current?.focus();
  }, [focus]);
  const ready = !disabled && mic.state === "idle" && text.trim() !== "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    onSend(text);
    setText("");
  };
  const clock = `${Math.floor(mic.seconds / 60)}:${String(mic.seconds % 60).padStart(2, "0")}`;
  return (
    <>
      <form className="dm-agent-composer" onSubmit={submit}>
        {mic.state === "idle" ? (
          <input ref={input} className="dm-agent-input" value={text} onChange={(event) => setText(event.target.value)} maxLength={500}
            aria-label={t(lang, "agentSheetCompose")} placeholder={t(lang, "agentSheetCompose")} enterKeyHint="send" autoComplete="off" />
        ) : (
          <div className="dm-agent-input dm-agent-rec" role="status">
            <span className="dm-agent-dot" aria-hidden />
            {mic.state === "recording" ? <>{t(lang, "agentSheetDictating")} <b>{clock}</b></> : t(lang, "agentSheetDictateWorking")}
          </div>
        )}
        {mic.show && (
          <button type="button" className="dm-agent-send dm-press" data-ready={mic.state !== "working" || undefined}
            disabled={disabled || mic.state === "working"} onClick={mic.state === "recording" ? mic.stop : mic.start}
            aria-label={t(lang, mic.state === "recording" ? "agentSheetDictateStop" : "agentSheetDictate")}>
            {mic.state === "recording" ? <StopIcon className="dm-i" weight="fill" aria-hidden /> : <MicrophoneIcon className="dm-i" weight="bold" aria-hidden />}
          </button>
        )}
        <button type="submit" className="dm-agent-send dm-press" data-ready={ready || undefined} disabled={!ready}
          aria-label={t(lang, "agentSheetSend")}>
          <PaperPlaneRightIcon className="dm-i dm-i-flip" weight="fill" aria-hidden />
        </button>
      </form>
      {mic.note && <p className="dm-note" role="status">{t(lang, `agentSheetDictate${mic.note}`)}</p>}
    </>
  );
}

// Three lines that tell the whole story (log a day, ask a balance, log a payment), for a judge with no Hindi or no mic. A tap
// sends the words as typed text, and when the screen language isn't Hindi the English sits under them. Never an answer to a card.
const TRY = ["agentChatTry1", "agentChatTry2", "agentChatTry3"] as const;
export function TryChips({ lang, onPick, disabled }: { lang: Lang; onPick: (text: string) => void; disabled: boolean }) {
  return (
    <div className="dm-agent-suggest">
      {TRY.map((key) => {
        const words = t(lang, key);
        const gloss = lang === "hi" ? words : t("en", key);
        return (
          <button type="button" key={key} className="dm-agent-sug dm-agent-try dm-press" disabled={disabled} onClick={() => onPick(words)}>
            {words}
            {gloss !== words && <small lang="en">{gloss}</small>}
          </button>
        );
      })}
    </div>
  );
}

// Three things to ask on the open screen, as chips in a row that scrolls sideways. A tap sends the words but is never
// taken as an answer to a card.
export function Suggestions({ lang, screen, onPick, disabled }: { lang: Lang; screen: string; onPick: (text: string) => void; disabled: boolean }) {
  return (
    <div className="dm-agent-suggest">
      {suggestionsFor(screen, lang).map((text) => (
        <button type="button" key={text} className="dm-agent-sug dm-press" disabled={disabled} onClick={() => onPick(text)}>{text}</button>
      ))}
    </div>
  );
}
