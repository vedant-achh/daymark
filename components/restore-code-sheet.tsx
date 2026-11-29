"use client";

import { KeyIcon } from "@phosphor-icons/react/dist/ssr/Key";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type ReactElement, useRef, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { languageOf } from "@/lib/engine/languages";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { speak } from "@/lib/speak";
import { type Sheet, useRefresh, useSheet } from "@/lib/use-sheet";

// What the sheet shows: the wait while a code is made, the code, or a request that failed.
export type Shown = { kind: "making" } | { kind: "code"; code: string } | { kind: "failed" };

// "4821 0937 …" read one digit at a time, with a pause between groups: "4 8 2 1, 0 9 3 7, …".
const spoken = (code: string): string => code.split(" ").map((group) => [...group].join(" ")).join(", ");

// Shows a restore code once (B24). The caller holds the code and drops it in onClosed, which runs once the sheet has
// finished closing, however it closed (its button, Back or a swipe), so nothing keeps the code after the sheet.
export function CodeSheet({ sheet, shown, lang, onClosed }: { sheet: Sheet; shown: Shown; lang: Lang; onClosed: () => void }): ReactElement {
  const [voiceFailed, setVoiceFailed] = useState(false);

  const listen = (code: string) => {
    if (!("speechSynthesis" in window)) return setVoiceFailed(true);
    setVoiceFailed(false);
    // On the phone only: the code brings the record back, so it goes nowhere else.
    speak(spoken(code), languageOf(lang)?.speech ?? "en-IN", () => setVoiceFailed(true), undefined, undefined, true);
  };

  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange} onOpenChangeComplete={(open) => {
      if (open) return;
      if ("speechSynthesis" in window) speechSynthesis.cancel();
      setVoiceFailed(false);
      onClosed();
    }}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title">{t(lang, "restTitle")}</DrawerTitle>
          {shown.kind === "code" ? (
            <>
              {/* Two groups a row, left to right in every script. figure-xl sets tabular-nums; one tap selects it all. */}
              <p className="figure-xl grid grid-cols-2 justify-items-start gap-x-6 select-all" dir="ltr" translate="no">
                {shown.code.split(" ").map((group, at) => <span key={at}>{group}</span>)}
              </p>
              <button type="button" className="dm-btn dm-btn-secondary dm-press self-start" onClick={() => listen(shown.code)}>
                <SpeakerHighIcon className="dm-i" weight="bold" aria-hidden />
                {t(lang, "restListen")}
              </button>
              <div role="status">{voiceFailed && <p className="dm-note">{t(lang, "restVoiceFailed")}</p>}</div>
              <p className="body dm-strong">{t(lang, "restPin")}</p>
              <p className="body">{t(lang, "restWriteDown")}</p>
              <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={() => sheet.onOpenChange(false)}>
                {t(lang, "restWrote")}
              </button>
            </>
          ) : (
            <>
              {shown.kind === "making" ? <p className="body dm-2" role="status">{t(lang, "restMaking")}</p> : (
                <p className="dm-problem" role="alert">
                  <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
                  {t(lang, "notSent")}
                </p>
              )}
              <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press" onClick={() => sheet.onOpenChange(false)}>
                {t(lang, "close")}
              </button>
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

// Privacy's button: makes a new code, which retires the old one, and shows it in the sheet. The code lives only in this
// component's state until the sheet closes.
export function RestoreCodeSheet({ lang, label }: { lang: Lang; label: string }): ReactElement {
  const sheet = useSheet("restore-code");
  const refresh = useRefresh();
  const [shown, setShown] = useState<Shown>({ kind: "making" });
  // One request at a time, so the code shown is the one stored; and an answer that lands after the close is dropped.
  const asking = useRef(false);
  const open = useRef(false);

  const make = async (opener: HTMLElement) => {
    if (asking.current) return;
    asking.current = true;
    open.current = true;
    setShown({ kind: "making" });
    sheet.show(opener);
    const response = await fetch("/api/restore/new", {
      method: "POST", headers: { "content-type": "application/json" }, body: "{}",
    }).catch(() => null);
    const data: { code?: unknown } = response?.status === 200 ? await response.json().catch(() => ({})) : {};
    asking.current = false;
    if (open.current) setShown(typeof data.code === "string" ? { kind: "code", code: data.code } : { kind: "failed" });
  };

  return (
    <>
      <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press"
        onClick={(event) => void make(event.currentTarget)}>
        <KeyIcon className="dm-i" weight="bold" aria-hidden />
        {label}
      </button>
      <CodeSheet sheet={sheet} shown={shown} lang={lang} onClosed={() => {
        open.current = false;
        // A code was made, so the row's button now says नया कोड बनाएँ and the old-code line shows.
        if (shown.kind === "code") refresh();
        setShown({ kind: "making" });
      }} />
    </>
  );
}
