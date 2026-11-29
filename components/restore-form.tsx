"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type ReactElement, useId, useState } from "react";
import { clearCaches } from "@/components/delete-sheet";
import { CodeSheet } from "@/components/restore-code-sheet";
import { asciiDigits } from "@/lib/engine/text";
import type { Lang } from "@/lib/engine/types";
import { type MessageKey, t } from "@/lib/i18n";
import { useSheet } from "@/lib/use-sheet";

type Problem = "bad_code" | "no_match" | "has_entries" | "failed";
const PROBLEM_LINE = {
  bad_code: "restBadCode", no_match: "restNoMatch", has_entries: "restHasEntries", failed: "notSent",
} satisfies Record<Problem, MessageKey>;
const isReason = (reason: unknown): reason is Exclude<Problem, "failed"> =>
  reason === "bad_code" || reason === "no_match" || reason === "has_entries";

// The digits typed so far, Latin, at most 16, in groups of four as they're typed: "4821 0937 55".
const grouped = (typed: string): string => asciiDigits(typed).replace(/\D/g, "").slice(0, 16).replace(/\d{4}(?=\d)/g, "$& ");

// Resolves once the sheet's Back step has landed (lib/use-sheet.ts), so the reload replaces /restore itself.
const historySettled = () => new Promise<void>((done) => {
  if (!new URLSearchParams(window.location.search).has("sheet")) return done();
  window.addEventListener("popstate", () => done(), { once: true });
  setTimeout(done, 1000);
});

// /restore's one field (B24). A match moves this phone's cookie to the old record; the sheet shows the code that
// replaces the one typed, and once it closes the phone loads Home afresh on that record.
export function RestoreForm({ lang }: { lang: Lang }): ReactElement {
  const id = useId();
  const sheet = useSheet("restore-code");
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  const bring = async () => {
    if (busy) return;
    if (typed.replaceAll(" ", "").length !== 16) return setProblem("bad_code");
    setBusy(true);
    setProblem(null);
    const response = await fetch("/api/restore", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: typed }),
    }).catch(() => null);
    const data: { code?: unknown; reason?: unknown } = response ? await response.json().catch(() => ({})) : {};
    if (response?.status === 200 && typeof data.code === "string") {
      // The button stays busy: the page leaves once the sheet closes.
      setTyped("");
      setCode(data.code);
      sheet.show(null);
      return;
    }
    setBusy(false);
    setProblem(isReason(data.reason) ? data.reason : "failed");
  };

  const invalid = problem === "bad_code" || problem === "no_match";
  return (
    <>
      <form className="dm-stack" noValidate onSubmit={(event) => {
        event.preventDefault();
        void bring();
      }}>
        <label className="label" htmlFor={id}>{t(lang, "restRow")}</label>
        <input id={id} name="restore-code" className="dm-input tabular-nums" dir="ltr" translate="no"
          inputMode="numeric" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
          value={typed} aria-invalid={invalid} aria-describedby={problem ? `${id}-problem` : undefined}
          onChange={(event) => {
            setTyped(grouped(event.target.value));
            setProblem(null);
          }} />
        <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={busy}>
          {t(lang, busy ? "restBringing" : "restGo")}
        </button>
        <div role="alert">
          {problem && (
            <p id={`${id}-problem`} className="dm-problem">
              <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
              {t(lang, PROBLEM_LINE[problem])}
            </p>
          )}
        </div>
      </form>
      <CodeSheet sheet={sheet} shown={code === null ? { kind: "making" } : { kind: "code", code }} lang={lang} onClosed={() => {
        if (code === null) return;
        setCode(null);
        // The root layout renders for the cookie's worker, and a client navigation keeps the old one, so the phone loads
        // Home in full. What the service worker kept for the old worker goes first (S18).
        void Promise.all([clearCaches().catch(() => undefined), historySettled()]).then(() => window.location.replace("/"));
      }} />
    </>
  );
}
