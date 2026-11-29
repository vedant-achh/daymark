"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { WarningIcon } from "@phosphor-icons/react/dist/ssr/Warning";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, type ReactNode, useEffect, useState } from "react";
import type { Lang } from "@/lib/engine/types";
import { speak } from "@/lib/speak";
import { AnimatedNumber } from "./ui/animated-number";

// Everything the screen shows, already in the worker's language: the server writes the words, the client keeps no table.
export type DeclarationScreen = {
  lang: Lang; locale: string; speech: string; reviewHash: string; warning: string; checkedWarnings: string[];
  reason: string | null; windowLabel: string; total: number; unit: string;
  employers: { id: string; name: string; days: number; unit: string; late: string; phone: string | null; noPhone: string; href: string;
    coworkers: string | null }[];
  began: string; lateSummary: string; late: { seq: number; href: string; label: string }[]; boardCalls: string;
  words: { fix: string; button: string; changed: string; failed: string };
};

// How long the voice gets to finish the warning before the screen counts it as shown, not said.
const SPEAK_LIMIT_MS = 20_000;
type Gate = "closed" | "spoken" | "shown";

// The Self Declaration review's body (§6.5, §6.9). The warning is read aloud when the screen opens, and "मैंने जाँच लिया"
// stays aria-disabled until it has been, or until the voice fails or runs out the clock, which opens it with "shown". A
// tap posts the review's hash: on 200 the tick draws and the document opens, on 409 the new numbers arrive and the gate
// closes until the warning is read again.
export function DeclarationReview({ screen, children }: { screen: DeclarationScreen; children: ReactNode }): ReactElement {
  const router = useRouter();
  const [gate, setGate] = useState<Gate>("closed");
  const [round, setRound] = useState(0); // each reading of the warning
  const [posting, setPosting] = useState(false);
  const [changed, setChanged] = useState(false);
  const [failed, setFailed] = useState(false);
  const [made, setMade] = useState<string | null>(null);

  useEffect(() => {
    let open = true;
    const voiced = "speechSynthesis" in window;
    // No voice at all, or none that finishes in time, shows the warning instead of saying it.
    const timer = setTimeout(() => {
      if (!open) return;
      open = false;
      setGate("shown");
    }, voiced ? SPEAK_LIMIT_MS : 0);
    const finish = (how: Exclude<Gate, "closed">) => {
      if (!open) return;
      open = false;
      clearTimeout(timer);
      setGate(how);
    };
    if (voiced) speak(screen.warning, screen.speech, () => finish("shown"), () => finish("spoken"));
    return () => {
      open = false;
      clearTimeout(timer);
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    };
  }, [round, screen.warning, screen.speech]);

  // The tick draws, then the document opens.
  useEffect(() => {
    if (made === null) return;
    const timer = setTimeout(() => router.push(`/documents/${made}`), 700);
    return () => clearTimeout(timer);
  }, [made, router]);

  const confirm = async () => {
    if (gate === "closed" || posting || made !== null) return;
    setPosting(true);
    setFailed(false);
    const response = await fetch("/api/board/declaration", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ reviewHash: screen.reviewHash, warning: gate }),
    }).catch(() => null);
    const data: { id?: string } = response ? await response.json().catch(() => ({})) : {};
    setPosting(false);
    if (response?.status === 200 && data.id) setMade(data.id);
    else if (response?.status === 409) {
      setChanged(true);
      setGate("closed");
      setRound((n) => n + 1);
      router.refresh();
    } else setFailed(true);
  };

  return (
    <>
      <section className="dm-stack">
        {screen.reason && <p className="body dm-strong">{screen.reason}</p>}
        <p className="figure-l">
          {screen.windowLabel} <AnimatedNumber value={screen.total} unit="count" locale={screen.locale} from={0} /> {screen.unit}
        </p>
        <ul className="dm-decl-list">
          {screen.employers.map((employer) => (
            <li key={employer.id} className="dm-decl-row">
              <span className="body dm-strong">{employer.name}</span>
              <span className="body dm-strong">
                <AnimatedNumber value={employer.days} unit="count" locale={screen.locale} from={0} /> {employer.unit}
              </span>
              <span className="dm-tag">{employer.late}</span>
              {employer.phone ? <span className="dm-tag">{employer.phone}</span> : (
                <Link href={employer.href} className="dm-decl-add dm-press">
                  {employer.noPhone}
                  <CaretRightIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
                </Link>
              )}
              {employer.coworkers && <span className="dm-tag">{employer.coworkers}</span>}
            </li>
          ))}
        </ul>
        <p className="body">{screen.began}</p>
        {screen.late.length > 0 ? (
          <details className="dm-decl-late">
            <summary className="dm-decl-sum dm-press">
              {screen.lateSummary}
              <CaretRightIcon className="dm-i dm-i-flip dm-caret" weight="bold" aria-hidden />
            </summary>
            <ul className="dm-decl-list">
              {screen.late.map((entry) => (
                <li key={entry.seq}>
                  <Link href={entry.href} prefetch={false} className="dm-decl-entry dm-press">{entry.label}</Link>
                </li>
              ))}
            </ul>
          </details>
        ) : <p className="body">{screen.lateSummary}</p>}
      </section>

      <section className="dm-stack">
        <p className="body">{screen.boardCalls}</p>
        {children}
      </section>

      <section className="dm-decl-warning dm-rise">
        <WarningIcon className="dm-i" weight="fill" aria-hidden />
        <div className="dm-stack">
          <p className="body dm-strong">{screen.warning}</p>
          {screen.checkedWarnings.map((text) => <p key={text} className="dm-tag">{text}</p>)}
        </div>
      </section>

      <div role="alert">
        {changed && !made && (
          <p className="dm-problem">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            {screen.words.changed}
          </p>
        )}
        {failed && (
          <p className="dm-problem">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            {screen.words.failed}
          </p>
        )}
      </div>

      <div className="dm-decl-actions">
        <Link href="/log" className="dm-btn dm-btn-secondary dm-btn-lg dm-press">{screen.words.fix}</Link>
        <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-press" aria-disabled={gate === "closed" || posting}
          onClick={() => void confirm()}>
          {made !== null
            ? <CheckCircleIcon className="dm-i dm-decl-tick" weight="fill" aria-hidden />
            : null}
          {screen.words.button}
        </button>
      </div>
    </>
  );
}
