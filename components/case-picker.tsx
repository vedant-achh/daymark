"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import { SlowWait, useAbort } from "@/components/slow-wait";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useOnline } from "@/lib/use-outbox";

export type CaseWords = { making: string; failed: string; full: string };

// The employers a case can be made for. A tap makes the case summary and opens it as a document. While the phone is
// offline the rows wait, and a failed make keeps its line with a Try again that makes the same case.
export function CasePicker({ employers, words, lang }: {
  employers: Array<{ id: string; name: string }>; words: CaseWords; lang: Lang;
}): ReactElement {
  const router = useRouter();
  const online = useOnline();
  const abort = useAbort();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ line: string; employerId: string } | null>(null);

  const make = async (employerId: string) => {
    if (busy !== null || !online) return;
    setBusy(employerId);
    setProblem(null);
    const response = await fetch("/api/case", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ employerId }), signal: abort.start(),
    }).catch(() => null);
    const data: { id?: string; reason?: string } = response ? await response.json().catch(() => ({})) : {};
    if (response?.status === 200 && typeof data.id === "string") {
      router.push(`/documents/${data.id}`);
      return;
    }
    setProblem({ line: data.reason === "too_many_documents" ? words.full : words.failed, employerId });
    setBusy(null);
  };

  return (
    <div className="dm-stack">
      <ul className="dm-list">
        {employers.map((employer) => (
          <li key={employer.id}>
            <button type="button" className="dm-lrow dm-press w-full text-start" aria-disabled={busy !== null || !online}
              aria-busy={busy === employer.id} onClick={() => void make(employer.id)}>
              <span className="body min-w-0 [overflow-wrap:anywhere]" dir="auto">{busy === employer.id ? words.making : employer.name}</span>
              <CaretRightIcon className="dm-i dm-i-3 dm-i-flip shrink-0" weight="bold" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <SlowWait active={busy !== null} lang={lang} onCancel={abort.cancel} />
      <div role="alert">
        {problem !== null && (
          <>
            <p className="dm-problem">
              <WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />
              {problem.line}
            </p>
            <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" onClick={() => void make(problem.employerId)}>
              {t(lang, "tryAgain")}
            </button>
          </>
        )}
      </div>
      {!online && <p className="dm-tag" role="status">{t(lang, "offSaveWaits")}</p>}
    </div>
  );
}
