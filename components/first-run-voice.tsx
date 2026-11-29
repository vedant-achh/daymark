"use client";

import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { type ReactElement, useEffect, useEffectEvent } from "react";
import { openAgent } from "@/components/agent/use-agent";
import type { LangCode } from "@/lib/engine/languages";
import { FIRST_RUN_FIELDS } from "@/lib/first-run";
import { t } from "@/lib/i18n";

// What the agent is told when the conversation starts: this is a first run, and every field is still missing.
const CONTEXT = `Context update: this is the worker's first run. Profile fields still missing: ${FIRST_RUN_FIELDS.join(", ")}.`;

// First run by voice. The mic was allowed on the step before, so the button opens the agent in voice with the first_run
// procedure (which still shows its own mic sheet if the phone has taken the permission back). The agent asks the five
// questions and then invites the first entry. `onDone` fires once that entry is saved: a card whose id isn't a signed
// token (the profile card's is `v1.…`) and which the window reports as saved.
export function FirstRunVoice({ lang, onDone }: { lang: LangCode; onDone: () => void }): ReactElement {
  const done = useEffectEvent(onDone);
  useEffect(() => {
    const onCard = (event: Event) => {
      const { id, status } = (event as CustomEvent<{ id: string; status: string }>).detail;
      if (status === "saved" && !id.startsWith("v1.")) done();
    };
    window.addEventListener("daymark:card", onCard);
    return () => window.removeEventListener("daymark:card", onCard);
  }, []);

  return (
    <div className="dm-stack">
      <h1 className="title text-pretty">{t(lang, "agentFirstRunTitle")}</h1>
      <p className="body text-pretty">{t(lang, "agentFirstRunBody")}</p>
      <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press"
        onClick={() => openAgent("voice", { procedures: ["first_run"], context: CONTEXT })}>
        <MicrophoneIcon className="dm-i" weight="fill" aria-hidden />
        {t(lang, "agentFirstRunGo")}
      </button>
    </div>
  );
}
