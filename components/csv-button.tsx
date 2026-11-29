"use client";

import { FileCsvIcon } from "@phosphor-icons/react/dist/ssr/FileCsv";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type ReactElement, useState } from "react";
import { SlowWait, useAbort } from "@/components/slow-wait";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useOnline } from "@/lib/use-outbox";

// "CSV": fetches the record as a spreadsheet and hands it to the browser as a download. It is fetched, not linked, so a slow
// network shows the wait, an offline phone is told it waits, and a failure offers Try again.
export function CsvButton({ lang }: { lang: Lang }): ReactElement {
  const online = useOnline();
  const abort = useAbort();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async (): Promise<void> => {
    if (busy || !online) return;
    setBusy(true);
    setFailed(false);
    const response = await fetch("/api/export/csv", { signal: abort.start() }).catch(() => null);
    const blob = response?.ok ? await response.blob().catch(() => null) : null;
    setBusy(false);
    if (!response || !blob) return setFailed(true);
    const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "daymark.csv";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press" aria-disabled={busy || !online}
        aria-busy={busy} onClick={() => void download()}>
        <FileCsvIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "csvButton")}
      </button>
      <SlowWait active={busy} lang={lang} onCancel={abort.cancel} />
      <div role="alert">
        {failed && (
          <>
            <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{t(lang, "notSent")}</p>
            <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" onClick={() => void download()}>
              {t(lang, "tryAgain")}
            </button>
          </>
        )}
      </div>
      {!online && <p className="dm-tag" role="status">{t(lang, "offSaveWaits")}</p>}
    </>
  );
}
