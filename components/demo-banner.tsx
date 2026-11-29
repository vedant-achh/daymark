"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clearOfflineCopies } from "@/components/offline-guard";
import type { Lang, PackId } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// On a demo copy: says so, and moves this browser to the other demo worker. Only the cookie changes, never a record.
// If the switch fails, Home stays as it was, a line says to tap again, and the button works again.
export function DemoBanner({ lang, pack }: { lang: Lang; pack: PackId }) {
  // The other demo is the other pack's worker, so this works on a visitor's copy of a demo too.
  const other = pack === "gig" ? "ramesh" : "selvi";
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const switchDemo = () => {
    if (pending) return;
    setFailed(false);
    startTransition(async () => {
      // A refusal and a dropped connection end the same way.
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: other }),
      }).catch(() => null);
      if (!response?.ok) {
        setFailed(true);
        return;
      }
      // The old worker's offline copies go before Home loads as the other one.
      await clearOfflineCopies();
      // Inside its own transition, so the button reads "opening" until the other worker's Home is on screen.
      startTransition(() => router.refresh());
    });
  };
  return (
    <div className="dm-banner">
      <p className="body">{t(lang, "demo")}</p>
      <button type="button" className="dm-btn dm-btn-secondary dm-press" aria-disabled={pending} onClick={switchDemo}>
        {pending ? t(lang, "opening") : t(lang, "otherDemo")}
      </button>
      <Link href="/start" className="dm-btn dm-btn-quiet dm-press">{t(lang, "startOwn")}</Link>
      {failed && <p className="body dm-strong basis-full" role="alert">{t(lang, "demoFailed")}</p>}
    </div>
  );
}
