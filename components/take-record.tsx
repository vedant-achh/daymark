"use client";

import { FilePdfIcon } from "@phosphor-icons/react/dist/ssr/FilePdf";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

// Makes the full record as a document and opens it. Used on Privacy and as the first step of deleting the account.
export function TakeRecord({ label, making, failed, primary }: { label: string; making: string; failed: string; primary: boolean }): ReactElement {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);

  const take = async () => {
    if (busy) return;
    setBusy(true);
    setProblem(false);
    const response = await fetch("/api/documents", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "record" }),
    }).catch(() => null);
    const data: { id?: string } = response ? await response.json().catch(() => ({})) : {};
    if (response?.status === 200 && data.id) router.push(`/documents/${data.id}`);
    else {
      setProblem(true);
      setBusy(false);
    }
  };

  return (
    <div className="dm-stack">
      <button type="button" aria-disabled={busy} onClick={() => void take()}
        className={`dm-btn ${primary ? "dm-btn-primary" : "dm-btn-secondary"} dm-btn-lg dm-btn-block dm-press`}>
        <FilePdfIcon className="dm-i" weight="bold" aria-hidden />
        {busy ? making : label}
      </button>
      <div role="alert">
        {problem && (
          <p className="dm-problem">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            {failed}
          </p>
        )}
      </div>
    </div>
  );
}
