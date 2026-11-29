"use client";

import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { KeyboardIcon } from "@phosphor-icons/react/dist/ssr/Keyboard";
import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import { PhoneDisconnectIcon } from "@phosphor-icons/react/dist/ssr/PhoneDisconnect";
import { useEffect, useMemo, useState } from "react";
import type { OrbState } from "@/components/agent/bars";
import { Transcript, VoiceStage } from "@/components/agent/conversation";
import { draftOf } from "@/components/agent/draft";
import type { Chip, Row } from "@/components/agent/use-agent";
import { t } from "@/lib/i18n";

// The voice flow with mocked tool calls: the worker taps Talk, the orb listens, they say the entry, the call lands (the card
// is on screen with what it said), the record's card fills it in, one tap saves, and Home has the entry. ?step=0..5 shows
// one moment; ?play=1 runs them in turn. The save tap is the real card code with the card routes mocked here.
const lang = "hi" as const;
const heard = "आज शर्मा जी के यहाँ पूरा दिन, ₹700";
const card = { id: "c1", kind: "entry" as const, hash: "h", numbers: [700], text: "आज शर्मा जी के यहाँ पूरा दिन, ₹700। लिख दूँ?",
  say: "आज शर्मा जी के यहाँ पूरा दिन, सात सौ रुपये। लिख दूँ?" };
const call = { items: [{ kind: "work", employer_id: "e1", date: new Date().toISOString().slice(0, 10), rate_rupees: 700 }] };
const NAMES = ["tap", "listening", "heard", "call", "card", "saved", "home"];
const level = () => 0.4;

function Home() {
  return (
    <div className="dm-sheet-body" style={{ background: "var(--surface)", minHeight: "100dvh" }}>
      <h1 className="figure-l">आज</h1>
      <p className="dm-note dm-center" role="status"><span className="dm-agent-shimmer">नई एंट्री</span></p>
      <div className="dm-cardbox" style={{ background: "var(--surface)", border: "1px solid var(--hairline)" }}>
        <p className="dm-strong">आज शर्मा जी के यहाँ पूरा दिन</p>
        <p className="figure-l">₹700</p>
        <p className="dm-note">सहेज लिया</p>
      </div>
    </div>
  );
}

export function Replay({ step: first, play }: { step: number; play: boolean }) {
  const [step, setStep] = useState(first);
  const [saved, setSaved] = useState(false);
  const [closed, setClosed] = useState(first >= 6);

  // The card routes answer 200, and the window event the real confirm sends is what marks the card saved.
  useEffect(() => {
    const real = window.fetch;
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith("/api/cards")) return new Promise((done) => setTimeout(() => done(new Response("{}", { status: 200 })), 450));
      return real(input, init);
    };
    const onCard = (event: Event) => {
      if ((event as CustomEvent<{ status: string }>).detail.status === "saved") {
        setSaved(true);
        setStep((now) => Math.max(now, 5));
      }
    };
    window.addEventListener("daymark:card", onCard);
    return () => {
      window.fetch = real;
      window.removeEventListener("daymark:card", onCard);
    };
  }, []);

  useEffect(() => {
    if (!play) return;
    const timer = setInterval(() => setStep((now) => (now < 4 ? now + 1 : now)), 1400);
    return () => clearInterval(timer);
  }, [play]);
  useEffect(() => {
    if (play && saved) setTimeout(() => setClosed(true), 1800);
  }, [play, saved]);

  const view = useMemo(() => {
    const said: Row = { id: "u1", kind: "user", text: heard };
    const rows: Row[] = step < 2 ? (step === 1 ? [{ id: "interim", kind: "user", text: "आज शर्मा जी के यहाँ…", interim: true }] : [])
      : [said];
    if (step === 3) rows.push({ id: "draft-t1", kind: "card", text: "", pending: true, draft: draftOf(call, lang) });
    if (step >= 4) rows.push({ id: "draft-t1", kind: "card", text: card.text, card, ...(saved || step >= 5 ? { cardState: "saved" as const } : {}) });
    const chips: Chip[] = step === 3 ? [{ id: "t1", tool: "prepare_entry", state: "run", after: "u1" }]
      : step >= 4 ? [{ id: "t1", tool: "prepare_entry", state: "done", after: "u1" }] : [];
    const orb: OrbState = step === 0 ? "connecting" : step === 1 ? "listening" : step === 2 || step === 3 ? "thinking" : "listening";
    const word = step === 0 ? t(lang, "agentSheetConnecting") : t(lang, orb === "thinking" ? "agentSheetThinking" : "agentSheetListening");
    return { rows, chips, orb, word, busy: step === 2 || step === 3 };
  }, [step, saved]);

  if (closed) return <Home />;
  const nothing = () => undefined;
  return (
    <div className="fixed inset-0 z-50 bg-(--scrim)">
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-6rem)] w-full max-w-120 flex-col rounded-t-lg bg-surface text-ink shadow-sheet">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">
          <div className="dm-sheet-body dm-agent" data-mode="voice">
            <span className="dm-grab" aria-hidden="true" />
            <div className="dm-agent-head">
              <h2 className="dm-agent-title">{t(lang, "agentSheetTitle")}</h2>
              <button type="button" className="dm-agent-iconbtn dm-press" aria-label={t(lang, "agentSheetMinimize")} onClick={() => setClosed(true)}>
                <CaretDownIcon className="dm-i" weight="bold" aria-hidden />
              </button>
            </div>
            <VoiceStage lang={lang} name="रमेश" state={view.orb} word={view.word} quiet={false} rows={view.rows} read={level} live={step > 0} />
            <Transcript lang={lang} name="रमेश" rows={view.rows} chips={view.chips} chat={false} busy={view.busy} slow={false} onRetry={nothing}
              noisy={false} onNoisy={nothing} />
            <div className="dm-agent-foot">
              <div className="dm-agent-controls">
                <button type="button" className="dm-btn dm-btn-lg dm-btn-secondary dm-press">
                  <MicrophoneSlashIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "agentSheetMute")}
                </button>
                <button type="button" className="dm-btn dm-btn-lg dm-agent-endbtn dm-press">
                  <PhoneDisconnectIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "agentSheetEnd")}
                </button>
              </div>
              <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press">
                <KeyboardIcon className="dm-i" weight="bold" aria-hidden />
                {t(lang, "agentChatToType")}
              </button>
            </div>
          </div>
        </div>
      </div>
      <p className="dm-sr">{NAMES[step]}</p>
    </div>
  );
}
