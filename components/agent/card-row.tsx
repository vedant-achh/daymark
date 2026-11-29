"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import { useRef, useState } from "react";
import { cards } from "@/components/card-flow";
import type { AgentCard } from "@/lib/agent/turns";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { type Confirmer, confirmers, settle } from "./confirmers";
import { toastSaved } from "./saved-toast";

// A card the agent made, in the transcript, with the tick and the cross. Saving by tap goes through the same confirm as
// the card's own sheet, so the window's daymark:card events tell the conversation, and a save shows the same Undo toast.
// How the record has decided the card (state) comes from those events, so a save by words shows here too.
export function CardRow({ lang, card, state }: { lang: Lang; card: AgentCard; state: "saved" | "crossed" | "undone" | undefined }) {
  const [pending, setPending] = useState<"save" | "cross" | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  // Set at once on a tap, so a second tap in the same frame is ignored.
  const busy = useRef(false);

  const answer = async (way: "save" | "cross") => {
    if (busy.current) return;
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
      if (way === "save" && entry) toastSaved(lang, card.id);
    } else setFailed(t(lang, reply?.status === 409 ? "cardAnswered" : way === "save" ? "notSaved" : "notSent"));
  };

  return (
    <>
      <p className="dm-strong">{card.text}</p>
      <p className="dm-note">{card.say}</p>
      {state === undefined ? (
        <div className="dm-confirm">
          <button type="button" className="dm-disc dm-disc-no dm-press" aria-label={t(lang, "no")} aria-disabled={pending !== null}
            aria-busy={pending === "cross"} onClick={() => void answer("cross")}>
            <XIcon className="dm-i" weight="bold" aria-hidden />
          </button>
          <button type="button" className="dm-disc dm-disc-yes dm-press" aria-label={t(lang, "yes")} aria-disabled={pending !== null}
            aria-busy={pending === "save"} onClick={() => void answer("save")}>
            <CheckIcon className="dm-i" weight="bold" aria-hidden />
          </button>
        </div>
      ) : (
        <p className="dm-note" role="status">{t(lang, state === "saved" ? "saved" : state === "undone" ? "undone" : "no")}</p>
      )}
      {failed !== null && <p className="dm-problem" role="alert">{failed}</p>}
    </>
  );
}
