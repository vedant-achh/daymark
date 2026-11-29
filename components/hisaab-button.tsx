"use client";

import { ShareNetworkIcon } from "@phosphor-icons/react/dist/ssr/ShareNetwork";
import Link from "next/link";
import { type ReactElement, useState } from "react";
import { toast } from "@/components/ui/toast";
import { waLink } from "@/lib/engine/hisaab";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

type Made = { id: string; share: string };

// "हिसाब भेजें": makes the week's hisaab, then hands its text to the phone's share sheet, or to WhatsApp where Web Share is
// missing. The card is made once. If the share sheet refuses (the tap's permission can run out while the card is made),
// the next tap shares the same card instead of making another.
export function HisaabButton({ employerId, lang }: { employerId: string; lang: Lang }): ReactElement {
  const [made, setMade] = useState<Made | null>(null);
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);

  const share = async (text: string): Promise<void> => {
    if (typeof navigator.share !== "function") {
      window.open(waLink(text), "_blank", "noopener");
      return;
    }
    try {
      await navigator.share({ text });
    } catch (error) {
      // Closing the share sheet isn't a failure. A refused tap leaves the card made, so the next tap shares it.
      if (error instanceof DOMException && (error.name === "AbortError" || error.name === "NotAllowedError")) return;
      toast.add({ title: t(lang, "hisaabFailed"), type: "error" });
    }
  };

  const send = async (): Promise<void> => {
    if (busy) return;
    if (made) {
      await share(made.share);
      return;
    }
    setBusy(true);
    setEmpty(false);
    const response = await fetch("/api/hisaab", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ employerId }),
    }).catch(() => null);
    const data: { id?: string; share?: string; reason?: string } = response ? await response.json().catch(() => ({})) : {};
    setBusy(false);
    if (response?.status === 200 && typeof data.id === "string" && typeof data.share === "string") {
      setMade({ id: data.id, share: data.share });
      await share(data.share);
    } else if (data.reason === "no_days") {
      setEmpty(true);
    } else {
      toast.add({ title: t(lang, data.reason === "too_many_documents" ? "docsFull" : "hisaabFailed"), type: "error" });
    }
  };

  return (
    <>
      <button type="button" className="dm-btn dm-btn-secondary dm-press" aria-disabled={busy} aria-busy={busy}
        onClick={() => void send()}>
        <ShareNetworkIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "hisaabSend")}
      </button>
      {made && (
        <Link href={`/documents/${made.id}`} className="dm-btn dm-btn-quiet dm-press">{t(lang, "hisaabView")}</Link>
      )}
      <p className="dm-tag" role="status" hidden={!empty}>{empty ? t(lang, "hisaabEmpty") : ""}</p>
    </>
  );
}
