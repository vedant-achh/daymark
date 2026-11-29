"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { type CSSProperties, useRef, useState } from "react";
import { cards } from "@/components/card-flow";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useSheet } from "@/lib/use-sheet";
import { type Confirmer, confirmers, settle } from "./confirmers";
import { toastSaved } from "./saved-toast";
import type { Row } from "./use-agent";

// An entry card reads "आज शर्मा जी के यहाँ पूरा दिन, ₹700। लिख दूँ?": its lines are what is said before the closing question,
// split at the commas that are followed by a space (the comma in ₹1,200 isn't).
export function fieldsOf(text: string): string[] {
  const body = text.replace(/[।.]\s+[^।.]*[?？]$/u, "").replace(/[।.]$/u, "");
  return body.split(/,\s+/u).filter((part) => part !== "");
}
const isFigure = (line: string) => /^₹\s?\d/u.test(line);
const at = (i: number) => ({ "--i": i }) as CSSProperties;

// A card the agent made, in the transcript. While the call that makes it is still with the record, the card is already here
// with what the call said, and the rest shimmers; the record's card then fills it in place. The ✓ is one wide button.
// Saving by tap goes through the same confirm as the card's own sheet, so the window's daymark:card events tell the
// conversation, and a save shows the same Undo toast. How the record has decided the card comes from those events, so a
// save by words shows here too.
// `superseded`: a newer card is on screen and this one was never answered. It stays as it was said, muted, with no buttons
// (nothing is crossed or saved for it), so two cards never ask for a yes at once.
export function CardRow({ lang, row, chat, superseded = false }: { lang: Lang; row: Row; chat: boolean; superseded?: boolean }) {
  const { card, draft, cardState: state } = row;
  const sheet = useSheet("agent");
  const [pending, setPending] = useState<"save" | "cross" | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  // Set at once on a tap, so a second tap in the same frame is ignored.
  const busy = useRef(false);

  const answer = async (way: "save" | "cross") => {
    if (busy.current || !card) return;
    busy.current = true;
    setPending(way);
    setFailed(null);
    // A statement card (form, declaration, consent, delete) has no entry to cross, so its no only closes it.
    const entry = card.kind === "entry";
    if (way === "cross" && !entry) settle(card.id, "crossed");
    const confirm: Confirmer = confirmers[card.kind] ?? cards.confirm;
    const reply = await (way === "cross" ? (entry ? cards.cross(card.id) : { status: 200 })
      : confirm(card.id, card.hash, undefined, { lang }));
    busy.current = false;
    setPending(null);
    if (reply?.status === 200) {
      if (way === "save") navigator.vibrate?.(10);
      if (way === "save" && entry) toastSaved(lang, card.id);
    } else setFailed(t(lang, reply?.status === 409 ? "cardAnswered" : way === "save" ? "notSaved" : "notSent"));
  };

  const waiting = !card;
  const lines: { key: string; text: string | null; figure: boolean }[] = card
    ? (card.kind === "entry" ? fieldsOf(card.text) : [card.text]).map((text) => ({ key: text, text, figure: isFigure(text) }))
    : [{ key: "~day", text: draft?.day ?? null, figure: false }, { key: "~employer", text: draft?.employer ?? null, figure: false },
      { key: "~amount", text: draft?.amount ?? null, figure: true }].map((line) => (line.text === null ? line : { ...line, key: line.text }));

  return (
    <div className="dm-entry" data-state={waiting ? "waiting" : superseded && state === undefined ? "superseded" : (state ?? "open")}
      aria-busy={waiting || undefined} style={superseded && state === undefined ? { opacity: 0.55 } : undefined}>
      <ul className="dm-fields">
        {lines.map((line, i) => (
          <li key={line.key} className="dm-field" data-figure={line.figure || undefined} data-wait={line.text === null || undefined} style={at(i)}>
            {line.text ?? <span className="dm-skel" aria-hidden="true" />}
          </li>
        ))}
      </ul>
      {card && (chat ? <p className="dm-note">{card.say}</p> : <p className="dm-sr">{card.say}</p>)}
      {state === "saved" ? (
        <div className="dm-entry-actions">
          <p className="dm-entry-done" role="status">
            <span className="dm-entry-tick"><CheckIcon className="dm-i" weight="bold" aria-hidden /></span>
            {t(lang, "saved")}
          </p>
          <button type="button" className="dm-btn dm-btn-secondary dm-btn-block dm-press" onClick={() => sheet.onOpenChange(false)}>
            {t(lang, "close")}
          </button>
        </div>
      ) : state !== undefined ? (
        <p className="dm-note" role="status">{t(lang, state === "undone" ? "undone" : "no")}</p>
      ) : superseded ? (
        <p className="dm-note">{t(lang, "agentSheetCardReplaced")}</p>
      ) : (
        <div className="dm-entry-actions">
          <button type="button" className="dm-btn dm-btn-lg dm-btn-primary dm-btn-block dm-press dm-entry-save" aria-disabled={waiting || pending !== null}
            aria-busy={pending === "save" || waiting || undefined} onClick={() => void answer("save")}>
            <CheckIcon className="dm-i" weight="bold" aria-hidden />
            {t(lang, pending === "save" ? "saving" : "yes")}
          </button>
          {waiting ? (
            <p className="dm-note dm-center"><span className="dm-agent-shimmer">{t(lang, "agentSheetTool_prepare_entry")}</span></p>
          ) : (
            <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press" aria-disabled={pending !== null}
              aria-busy={pending === "cross" || undefined} onClick={() => void answer("cross")}>
              {t(lang, "no")}
            </button>
          )}
        </div>
      )}
      {failed !== null && <p className="dm-problem" role="alert">{failed}</p>}
    </div>
  );
}
