"use client";

import { WifiSlashIcon } from "@phosphor-icons/react/dist/ssr/WifiSlash";
import { type ReactElement, useSyncExternalStore } from "react";
import type { LangCode } from "@/lib/engine/languages";
import { t } from "@/lib/i18n";

const subscribe = (notify: () => void): (() => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};

// Shown while the browser says there is no network. The browser's word is only a hint, so this says nothing about
// what was or wasn't sent: the outbox's own "waiting" banner on Home does that. `dm-banner` keeps it out of print.
export function OfflineBanner({ lang }: { lang: LangCode }): ReactElement | null {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div className="dm-banner" role="status">
      <WifiSlashIcon className="dm-i dm-i-signal" weight="bold" aria-hidden />
      <p className="body dm-strong">{t(lang, "offNoNet")}</p>
    </div>
  );
}
