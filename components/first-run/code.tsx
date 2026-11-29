import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { type ReactElement, useEffect, useEffectEvent, useRef, useState } from "react";
import { CodeSheet, type Shown } from "@/components/restore-code-sheet";
import type { LangCode } from "@/lib/engine/languages";
import { t } from "@/lib/i18n";
import { useSheet } from "@/lib/use-sheet";

// The restore code, shown once, right after the first entry saves (B24). It makes the code as the step is entered and
// shows it in the same sheet Privacy uses; closing the sheet, however it closes, goes on to the install offer.
export function Code({ lang, onClosed }: { lang: LangCode; onClosed: () => void }): ReactElement {
  const sheet = useSheet("restore-code");
  const [shown, setShown] = useState<Shown>({ kind: "making" });
  const started = useRef(false); // one request, so the code shown is the one stored

  const make = useEffectEvent(async () => {
    sheet.show(null);
    const response = await fetch("/api/restore/new", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
      .catch(() => null);
    if (response?.status === 503) { // no pepper on this copy, so no codes: skip the step rather than show a failure
      onClosed();
      return;
    }
    const data: { code?: unknown } = response?.status === 200 ? await response.json().catch(() => ({})) : {};
    setShown(typeof data.code === "string" ? { kind: "code", code: data.code } : { kind: "failed" });
  });
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void make();
  }, []);

  return (
    <div className="dm-stack">
      <p className="dm-note dm-fold" role="status">
        <CheckIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "saved")}
      </p>
      <CodeSheet sheet={sheet} shown={shown} lang={lang} onClosed={onClosed} />
    </div>
  );
}
