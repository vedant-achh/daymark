"use client";

import { BackspaceIcon } from "@phosphor-icons/react/dist/ssr/Backspace";
import { LockIcon } from "@phosphor-icons/react/dist/ssr/Lock";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type ReactElement, type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import {
  checkPin, clearToCode, type LockMode, lockMode, RELOCK_AFTER_MS, relock, releaseGate, subscribeLock, unlock, verifyCode,
} from "@/lib/app-lock";

export type LockWords = {
  title: string; enterPin: string; wrongPin: string; delete: string; digits: string; forgot: string; forgotNote: string;
  clearLock: string; codeTitle: string; codeLabel: string; codeGo: string; checking: string; badCode: string; noMatch: string; failed: string;
};

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const KEY = "grid size-16 place-items-center rounded-full bg-sunken text-2xl font-semibold tabular-nums dm-press";

function PinPad({ words }: { words: LockWords }): ReactElement {
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  const press = async (digit: string) => {
    if (busy || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setWrong(false);
    if (next.length < 4) return;
    setBusy(true);
    const ok = await checkPin(next);
    setBusy(false);
    if (ok) return unlock();
    setPin("");
    setWrong(true);
  };

  return (
    <>
      <p className="body dm-strong" id="lock-pin-label">{words.enterPin}</p>
      <div className="flex gap-4" role="img" aria-label={words.digits.replace("{count}", String(pin.length))}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < pin.length ? "size-4 rounded-full bg-primary" : "size-4 rounded-full border-2 border-primary"} />
        ))}
      </div>
      <div role="alert" className="min-h-6">
        {wrong && <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{words.wrongPin}</p>}
      </div>
      <div className="grid grid-cols-3 gap-4" role="group" aria-labelledby="lock-pin-label">
        {DIGITS.map((d) => <button key={d} type="button" className={KEY} onClick={() => void press(d)}>{d}</button>)}
        <span aria-hidden />
        <button type="button" className={KEY} onClick={() => void press("0")}>0</button>
        <button type="button" className={KEY} aria-label={words.delete} onClick={() => setPin((p) => p.slice(0, -1))}>
          <BackspaceIcon className="dm-i size-7" weight="bold" aria-hidden />
        </button>
      </div>
      <div className="dm-stack items-center text-center">
        <button type="button" className="dm-btn dm-btn-quiet dm-press" aria-expanded={forgot} onClick={() => setForgot((f) => !f)}>
          {words.forgot}
        </button>
        {forgot && (
          <>
            <p className="dm-tag max-w-xs text-pretty">{words.forgotNote}</p>
            <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={clearToCode}>{words.clearLock}</button>
          </>
        )}
      </div>
    </>
  );
}

// 16 digits in groups of four as they're typed, as the restore page writes them.
const grouped = (typed: string): string => typed.replace(/\D/g, "").slice(0, 16).replace(/\d{4}(?=\d)/g, "$& ");

// After "clear this phone's lock": the record stays closed until the restore code is typed.
function CodeGate({ words }: { words: LockWords }): ReactElement {
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const open = async () => {
    if (busy) return;
    if (typed.replace(/\D/g, "").length !== 16) return setProblem(words.badCode);
    setBusy(true);
    setProblem(null);
    const verdict = await verifyCode(typed);
    setBusy(false);
    // "none": no code exists to check against, so the worker is not kept out of their own record.
    if (verdict === "yes" || verdict === "none") return releaseGate();
    setProblem(verdict === "no" ? words.noMatch : words.failed);
  };

  return (
    <form className="dm-stack w-full max-w-xs" noValidate onSubmit={(event) => {
      event.preventDefault();
      void open();
    }}>
      <label className="label" htmlFor="lock-code">{words.codeLabel}</label>
      <input id="lock-code" name="restore-code" className="dm-input tabular-nums" dir="ltr" translate="no" inputMode="numeric"
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} value={typed}
        onChange={(event) => {
          setTyped(grouped(event.target.value));
          setProblem(null);
        }} />
      <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={busy}>
        {busy ? words.checking : words.codeGo}
      </button>
      <div role="alert">
        {problem && <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{problem}</p>}
      </div>
    </form>
  );
}

// Keeps the record behind a lock screen (pain point 16). The page below stays mounted, hidden, so an open card or a queued
// entry isn't lost to a relock. `armed` is the server's hint (the dm_lk cookie): a locked phone paints the lock first, not
// the record. The phone's own storage decides once the page is live.
export function AppLock({ words, armed, children }: { words: LockWords; armed: boolean; children: ReactNode }): ReactElement {
  const mode = useSyncExternalStore<LockMode>(subscribeLock, lockMode, () => (armed ? "pin" : "open"));

  // The app comes back after 5 minutes hidden: ask for the PIN again.
  useEffect(() => {
    let hiddenAt: number | null = null;
    const onChange = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt !== null && Date.now() - hiddenAt >= RELOCK_AFTER_MS) relock();
      hiddenAt = null;
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  const open = mode === "open";
  return (
    <>
      <div className={open ? "contents" : "hidden"}>{children}</div>
      {!open && (
        <div role="dialog" aria-modal="true" aria-labelledby="lock-title"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 overflow-y-auto bg-background p-4">
          <LockIcon className="dm-i size-10" weight="fill" aria-hidden />
          <h1 className="title text-center" id="lock-title">{mode === "code" ? words.codeTitle : words.title}</h1>
          {mode === "code" ? <CodeGate words={words} /> : <PinPad words={words} />}
        </div>
      )}
    </>
  );
}
