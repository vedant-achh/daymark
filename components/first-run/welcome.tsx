import Link from "next/link";
import type { ReactElement } from "react";
import { TrustLine } from "@/components/trust-line";
import type { LangCode } from "@/lib/engine/languages";
import { t } from "@/lib/i18n";

// The first screen: one button, whose tap also unlocks the phone's voice for the steps after it, then what Daymark
// does with the record, and the one way in for someone who already has one.
export function Welcome({ lang, onStart }: { lang: LangCode; onStart: () => void }): ReactElement {
  return (
    <div className="dm-welcome">
      <div className="dm-stack">
        <h1 className="title" translate="no">Daymark</h1>
        <p className="body text-pretty">{t(lang, "startWelcome")}</p>
      </div>
      <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={onStart}>
        {t(lang, "startBegin")}
      </button>
      <TrustLine lang={lang} />
      <Link href="/restore" className="dm-btn dm-btn-quiet dm-press dm-self-start">{t(lang, "startRestore")}</Link>
    </div>
  );
}
