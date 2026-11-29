"use client";

import { PaperPlaneRightIcon } from "@phosphor-icons/react/dist/ssr/PaperPlaneRight";
import { type FormEvent, useState } from "react";
import { suggestionsFor } from "@/lib/agent/suggestions";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// The pinned foot of the chat. The send button looks live only once there is text to send.
export function Composer({ lang, onSend, disabled }: { lang: Lang; onSend: (text: string) => void; disabled: boolean }) {
  const [text, setText] = useState("");
  const ready = !disabled && text.trim() !== "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    onSend(text);
    setText("");
  };
  return (
    <form className="dm-agent-composer" onSubmit={submit}>
      <input className="dm-agent-input" value={text} onChange={(event) => setText(event.target.value)} maxLength={500}
        aria-label={t(lang, "agentSheetCompose")} placeholder={t(lang, "agentSheetCompose")} enterKeyHint="send" autoComplete="off" />
      <button type="submit" className="dm-agent-send dm-press" data-ready={ready || undefined} disabled={!ready}
        aria-label={t(lang, "agentSheetSend")}>
        <PaperPlaneRightIcon className="dm-i dm-i-flip" weight="fill" aria-hidden />
      </button>
    </form>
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
