"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// On a demo copy: says so, and moves this browser to the other demo worker. Only the cookie changes, never a record.
export function DemoBanner({ lang, other }: { lang: Lang; other: "ramesh" | "selvi" }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const switchDemo = () => {
    if (pending) return;
    startTransition(async () => {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: other }),
      });
      // A refusal here is a bug, so it goes to the error screen rather than passing in silence.
      if (!response.ok) throw new Error(`/api/demo answered ${response.status}`);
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
    </div>
  );
}
