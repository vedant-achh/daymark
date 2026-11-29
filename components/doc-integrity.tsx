"use client";

import { useSyncExternalStore } from "react";
import { LOCALE } from "@/lib/engine/languages";
import type { Integrity } from "@/lib/engine/document";
import type { Lang } from "@/lib/engine/types";
import { printText } from "@/lib/i18n/print";

const noSubscription = () => () => {};

// The record integrity section at the foot of the full record and the case summary: the chain's head hash, the number of
// entries, the first and last entry times, the app version, and the device that printed it (read when the page shows, so
// a printout names the phone or computer it came from). The device line is empty on the server.
export function DocIntegrity({ lang, integrity, version }: { lang: Lang; integrity: Integrity; version: string }) {
  const agent = useSyncExternalStore(noSubscription, () => navigator.userAgent, () => "");
  const when = (iso: string) => new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(Date.parse(iso));
  return (
    <section className="dm-doc-integrity" aria-label={printText(lang, "printIntTitle")}>
      <h2 className="dm-doc-integrity-title">{printText(lang, "printIntTitle")}</h2>
      <p className="dm-doc-integrity-hash">{printText(lang, "printIntHead", { hash: integrity.head })}</p>
      <p>{printText(lang, "printIntCount", { count: String(integrity.count), first: when(integrity.first), last: when(integrity.last) })}</p>
      <p>{printText(lang, "printIntApp", { version, agent })}</p>
      <p>{printText(lang, "printIntHow")}</p>
    </section>
  );
}
