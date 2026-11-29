"use client";

import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, type ReactNode, useEffect, useState } from "react";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { appEntryBehind } from "@/lib/use-sheet";

// A link that goes where the phone's Back would: to the screen behind, when this app opened this one. On a cold load
// or a pasted link nothing of the app's is behind, so the parent screen takes this one's place and history doesn't
// grow. It links to the parent too, so it works before the page's script has loaded and opens in a new tab like any
// other link.
function BackLink({ parent, className, label, children }: {
  parent: string; className: string; label?: string; children: ReactNode;
}): ReactElement {
  const router = useRouter();
  return (
    <Link href={parent} replace className={className} aria-label={label}
      onNavigate={(event) => {
        event.preventDefault();
        if (appEntryBehind()) router.back();
        else router.replace(parent);
      }}>
      {children}
    </Link>
  );
}

// The top bar's Back.
export function BackButton({ lang, parent }: { lang: Lang; parent: string }): ReactElement {
  return (
    <BackLink parent={parent} className="dm-btn dm-btn-quiet dm-press" label={t(lang, "back")}>
      <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
    </BackLink>
  );
}

// Under a loading screen: after 4 seconds a line says it's coming, and after 15 that the network is slow, with Cancel,
// which goes back.
// A loading screen has no worker to ask, so it passes no lang: the page's own <html lang> is read when a line is due,
// which only happens in the browser, after the first seconds.
export function Waiting({ lang: given, parent }: { lang?: Lang; parent: string }): ReactElement {
  const [seconds, setSeconds] = useState(0);
  const lang = given ?? (seconds > 0 ? document.documentElement.lang as Lang : "hi");
  useEffect(() => {
    const timers = [setTimeout(() => setSeconds(4), 4000), setTimeout(() => setSeconds(15), 15000)];
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div className="dm-stack">
      {/* Keyed, so the second line fades in as the first did instead of swapping its text in place. */}
      <p role="status" className="body dm-2">
        {seconds >= 15 ? <span key="slow" className="dm-fade">{t(lang, "slowNetwork")}</span>
          : seconds >= 4 ? <span key="moment" className="dm-fade">{t(lang, "moment")}</span> : null}
      </p>
      {/* The fade sits on a wrapper: on the link its transition would replace the press's. */}
      {seconds >= 15 && (
        <div className="dm-fade dm-self-start">
          <BackLink parent={parent} className="dm-btn dm-btn-secondary dm-press">{t(lang, "cancel")}</BackLink>
        </div>
      )}
    </div>
  );
}

// Inside a link: a tint over the row from the tap until the next screen arrives, so a slow network still answers it.
export function Pending(): ReactElement {
  const { pending } = useLinkStatus();
  return <span className="dm-pending" data-pending={pending || undefined} aria-hidden />;
}
