import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import type { ReactElement } from "react";
import { Switch } from "@/components/ui/switch";
import type { LangCode } from "@/lib/engine/languages";
import type { ReadPlan } from "@/lib/first-run";
import { t } from "@/lib/i18n";

export type ConsentPhase = "idle" | "saving" | "changed" | "busy" | "failed";

// The privacy notice, one line for each service, with the word being said lit; the switch, which only a tap turns on;
// and the button that ends the step. On the live link a line says the record goes in 24 hours.
export function Consent({ lang, plan, rowCount, active, on, phase, live, onToggle, onFinish }: {
  lang: LangCode;
  plan: ReadPlan; // the notice's lines as words, the services first and then where to ask
  rowCount: number; // how many of the lines are services
  active: number; // the lit word, or -1
  on: boolean;
  phase: ConsentPhase;
  live: boolean;
  onToggle: (on: boolean) => void;
  onFinish: () => void;
}): ReactElement {
  const lines: { index: number; text: string }[][] = [];
  plan.words.forEach((word, index) => (lines[word.line] ??= []).push({ index, text: word.text }));
  const problem = phase === "changed" ? t(lang, "privChanged") : phase === "busy" ? t(lang, "startBusy")
    : phase === "failed" ? t(lang, "notSent") : null;
  return (
    <div className="dm-stack">
      <h1 className="title text-pretty">{t(lang, "startConsentPrompt")}</h1>
      <ul className="dm-stack">
        {lines.map((words, line) => (
          <li key={line} className={line < rowCount ? "body text-pretty" : "dm-tag"}>
            {words.map(({ index, text }) => (
              <span key={index}>
                <span className="dm-lit" data-lit={index === active || undefined}>{text}</span>{" "}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <label className="dm-switchrow w-full">
        <span className="body dm-strong">{t(lang, "privSwitch")}</span>
        <span className="dm-row-h">
          <span className="label dm-2" aria-hidden>{on ? t(lang, "privOn") : t(lang, "privOff")}</span>
          <Switch checked={on} onCheckedChange={onToggle} />
        </span>
      </label>
      {!on && <p className="dm-tag">{t(lang, "privOffNote")}</p>}
      {live && <p className="dm-banner body">{t(lang, "startDemo")}</p>}
      <div role="alert">
        {problem && (
          <p className="dm-problem">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            {problem}
          </p>
        )}
      </div>
      <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press"
        aria-disabled={phase === "saving"} onClick={() => { if (phase !== "saving") onFinish(); }}>
        {phase === "saving" ? t(lang, "moment") : t(lang, "next")}
      </button>
    </div>
  );
}
