"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, type ReactNode, useState } from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import type { AnswerCard as Card, Receipt } from "@/lib/agent/answers";
import { dirOf, languageOf } from "@/lib/engine/languages";
import { parseRupees } from "@/lib/engine/money";
import { t } from "@/lib/i18n";
import { speak } from "@/lib/speak";
import { useSheet } from "@/lib/use-sheet";

// A tap that opens a screen. The agent's sheet is a history entry of its own, so it closes first, as it does when the
// agent opens a screen itself, and the screen opens behind the pill. Nothing is sent to the agent.
function useGo(): (path: string) => void {
  const sheet = useSheet("agent");
  const router = useRouter();
  return (path) => {
    if (!sheet.open) return router.push(path);
    const once = () => {
      window.removeEventListener("popstate", once);
      setTimeout(() => router.push(path), 0);
    };
    window.addEventListener("popstate", once);
    setTimeout(once, 1500); // no traversal came: go anyway
    sheet.onOpenChange(false);
  };
}

function Go({ path, className, children }: { path: string; className: string; children: ReactNode }): ReactElement {
  const go = useGo();
  return (
    <Link href={path} className={className} onClick={(event) => {
      event.preventDefault();
      go(path);
    }}>
      {children}
    </Link>
  );
}

const entryPath = (receipt: Receipt) => `/log?entry=${receipt.seq}`;

function Code({ receipt }: { receipt: Receipt }): ReactElement {
  return <Go path={entryPath(receipt)} className="dm-ans-code dm-press">{receipt.code}</Go>;
}

// Every number cites the entries it comes from: the first two codes, and how many more there are.
function Receipts({ card }: { card: { lang: Card["lang"]; more: string; receipts: Receipt[] } }): ReactElement | null {
  if (card.receipts.length === 0) return null;
  const rest = card.receipts.length - 2;
  return (
    <p className="dm-ans-receipts">
      <span className="dm-tag">{t(card.lang, "receipt")}</span>
      {card.receipts.slice(0, 2).map((receipt) => <Code key={receipt.seq} receipt={receipt} />)}
      {rest > 0 && <Go path={card.more} className="dm-ans-code dm-press">+{rest}</Go>}
    </p>
  );
}

function Frame({ card, children }: { card: Card; children: ReactNode }): ReactElement {
  const [failed, setFailed] = useState(false);
  const say = () => {
    if (!("speechSynthesis" in window)) return setFailed(true);
    setFailed(false);
    speak(card.say, languageOf(card.lang)?.speech ?? "en-IN", () => setFailed(true));
  };
  return (
    <article className="dm-ans" lang={card.lang} dir={dirOf(card.lang)} aria-label={card.title}>
      <header className="dm-ans-head">
        <p className="dm-ans-title">{card.title}</p>
        <button type="button" className="dm-agent-iconbtn dm-press" onClick={say} aria-label={t(card.lang, "hearAgain")}>
          <SpeakerHighIcon className="dm-i" weight="bold" aria-hidden />
        </button>
      </header>
      {children}
      {failed && <p className="dm-note" role="status">{t(card.lang, "voiceFailed")}</p>}
      {card.tag === "record" && <p className="dm-tag">{t(card.lang, "printTagRecord")}</p>}
      {card.chips.length > 0 && (
        <div className="dm-ans-chips">
          {card.chips.map((chip) => <Go key={chip.path} path={chip.path} className="dm-chip dm-chip-plain dm-press">{chip.label}</Go>)}
        </div>
      )}
    </article>
  );
}

// "₹3,700 बाकी": the amount rolls, and the word after it stays. A string that isn't an amount first shows as it is.
function Owed({ text }: { text: string }): ReactElement {
  const match = /^(₹[\d,.]+)(.*)$/.exec(text);
  const paise = match?.[1] === undefined ? null : parseRupees(match[1]);
  if (paise === null) return <p className="figure-l">{text}</p>;
  return (
    <p className="dm-ans-owed">
      <AnimatedNumber value={paise} unit="paise" from={0} locale="en-IN" className="figure-l" />
      <span className="figure-l">{match?.[2]}</span>
    </p>
  );
}

// A ring drawn as a circle, and the circle turns into place. Under reduced motion it is at its value at once.
function Ring({ count, need, label }: { count: number; need: number; label: string }): ReactElement {
  const r = 42;
  const full = 2 * Math.PI * r;
  const share = need > 0 ? Math.min(count / need, 1) : 0;
  return (
    <div className="dm-ans-ring" role="img" aria-label={label}>
      <div className="dm-ans-turn">
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r={r} className="dm-ans-track" />
          {share > 0 && <circle cx="50" cy="50" r={r} className="dm-ans-arc" strokeDasharray={`${share * full} ${full}`}
            transform="rotate(-90 50 50)" />}
        </svg>
      </div>
    </div>
  );
}

export function AnswerCard({ card }: { card: Card }): ReactElement | null {
  switch (card.kind) {
    case "balance":
      return (
        <Frame card={card}>
          <Owed text={card.owed} />
          <ul className="dm-ans-list">{card.lines.map((line) => <li key={line}>{line}</li>)}</ul>
          {card.paid && <p>{card.paid}</p>}
          {card.last && <p>{card.last}</p>}
          <Receipts card={card} />
          <details className="dm-ans-how">
            <summary className="dm-ans-sum dm-press">
              {t(card.lang, "howWorkedOut")}
              <CaretRightIcon className="dm-i dm-i-flip dm-caret" weight="bold" aria-hidden />
            </summary>
            <ul className="dm-ans-list">
              {card.how.map((row) => (
                <li key={row.receipt.seq} className="dm-ans-how-row">
                  <span>{row.text}</span>
                  <Code receipt={row.receipt} />
                </li>
              ))}
            </ul>
          </details>
        </Frame>
      );
    case "count": {
      const of = (count: number, need: number) => t(card.lang, "agentLookCountOf", { count, need });
      return (
        <Frame card={card}>
          <div className="dm-ans-count">
            <Ring count={card.count} need={card.need} label={of(card.count, card.need)} />
            <div>
              <p className="figure-l">{of(card.count, card.need)}</p>
              {card.left && <p className="dm-tag">{card.left}</p>}
              {card.renews && <p className="dm-tag">{card.renews}</p>}
            </div>
          </div>
          {card.platforms.length > 0 && (
            <ul className="dm-ans-list">
              {card.platforms.map((p) => <li key={p.name} className="dm-ans-how-row"><span>{p.name}</span><span>{of(p.days, p.need)}</span></li>)}
            </ul>
          )}
          <Receipts card={card} />
        </Frame>
      );
    }
    case "entries":
      return (
        <Frame card={card}>
          <ul className="dm-ans-list">
            {card.rows.map((row) => (
              <li key={row.receipt.seq}>
                <Go path={entryPath(row.receipt)} className="dm-ans-row dm-press">
                  <span>{row.text}</span>
                  <span className="dm-tag">{row.receipt.code}</span>
                </Go>
              </li>
            ))}
          </ul>
        </Frame>
      );
    default:
      // The scheme and help cards are drawn by the tasks that make them.
      return null;
  }
}
