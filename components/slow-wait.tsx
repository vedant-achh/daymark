"use client";

import { type ReactElement, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// What a save that takes a while shows (§6.6): a skeleton from the tap, "एक पल…" at 4 seconds, and at 15 "नेटवर्क धीमा है"
// with Cancel. It shows nothing while `active` is false, and its clock starts over each time `active` turns on.
export function SlowWait({ active, lang, onCancel }: { active: boolean; lang: Lang; onCancel: () => void }): ReactElement {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timers = [setTimeout(() => setSeconds(4), 4000), setTimeout(() => setSeconds(15), 15000)];
    return () => {
      timers.forEach(clearTimeout);
      setSeconds(0); // the next save starts its clock from zero
    };
  }, [active]);
  return (
    <div className="dm-stack" data-testid="slow-wait" hidden={!active}>
      {active && <Skeleton className="h-12 w-full" aria-hidden />}
      <p role="status" className="body dm-2">
        {active && seconds >= 15 ? <span key="slow" className="dm-fade">{t(lang, "slowNetwork")}</span>
          : active && seconds >= 4 ? <span key="moment" className="dm-fade">{t(lang, "moment")}</span> : null}
      </p>
      {active && seconds >= 15 && (
        <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" onClick={onCancel}>{t(lang, "cancel")}</button>
      )}
    </div>
  );
}

// One request at a time that Cancel can stop. `start` hands out a fresh signal and stops the one before it.
export function useAbort(): { start: () => AbortSignal; cancel: () => void } {
  const ref = useRef<AbortController | null>(null);
  return {
    start: () => {
      ref.current?.abort();
      ref.current = new AbortController();
      return ref.current.signal;
    },
    cancel: () => ref.current?.abort(),
  };
}
