import type { ReactElement } from "react";
import { HelpList } from "@/components/help-list";
import type { LangCode } from "@/lib/engine/languages";
import { helpFor } from "@/lib/help";
import { t } from "@/lib/i18n";

// 18 or older. A yes goes on. A no ends the run here, with the numbers Help lists, which are the national ones since a
// visitor has no state yet.
export function Age({ lang, under, onAnswer }: { lang: LangCode; under: boolean; onAnswer: (adult: boolean) => void }): ReactElement {
  if (under) {
    return (
      <div className="dm-stack">
        <h1 className="title text-pretty">{t(lang, "startUnder")}</h1>
        <p className="body dm-2">{t(lang, "helpSay")}</p>
        <HelpList rows={helpFor("", null)} lang={lang} />
      </div>
    );
  }
  return (
    <div className="dm-stack">
      <h1 className="title text-pretty">{t(lang, "startAgePrompt")}</h1>
      <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={() => onAnswer(true)}>
        {t(lang, "startAgeYes")}
      </button>
      <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press" onClick={() => onAnswer(false)}>
        {t(lang, "startAgeNo")}
      </button>
    </div>
  );
}
