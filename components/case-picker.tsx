"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

export type CaseWords = { making: string; failed: string; full: string };

// The employers a case can be made for. A tap makes the case summary and opens it as a document.
export function CasePicker({ employers, words }: { employers: Array<{ id: string; name: string }>; words: CaseWords }): ReactElement {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const make = async (employerId: string) => {
    if (busy !== null) return;
    setBusy(employerId);
    setProblem(null);
    const response = await fetch("/api/case", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ employerId }),
    }).catch(() => null);
    const data: { id?: string; reason?: string } = response ? await response.json().catch(() => ({})) : {};
    if (response?.status === 200 && typeof data.id === "string") {
      router.push(`/documents/${data.id}`);
      return;
    }
    setProblem(data.reason === "too_many_documents" ? words.full : words.failed);
    setBusy(null);
  };

  return (
    <div className="dm-stack">
      <ul className="dm-list">
        {employers.map((employer) => (
          <li key={employer.id}>
            <button type="button" className="dm-lrow dm-press w-full text-start" aria-disabled={busy !== null} aria-busy={busy === employer.id}
              onClick={() => void make(employer.id)}>
              <span className="body">{busy === employer.id ? words.making : employer.name}</span>
              <CaretRightIcon className="dm-i dm-i-3 dm-i-flip" weight="bold" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <div role="alert">
        {problem !== null && (
          <p className="dm-problem">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            {problem}
          </p>
        )}
      </div>
    </div>
  );
}
