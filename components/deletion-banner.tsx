"use client";

import { useRouter } from "next/navigation";
import { type ReactElement, useState, useTransition } from "react";

// On every screen while an account waits to be deleted: the days left and a button that stops it. The words arrive
// already in the worker's language. Task 1's print rules hide `dm-banner`, so a printed page never carries it.
export function DeletionBanner({ words }: { words: { left: string; stop: string; failed: string } }): ReactElement {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const stop = () => {
    if (pending) return;
    setFailed(false);
    startTransition(async () => {
      const response = await fetch("/api/account/stop", { method: "POST" }).catch(() => null);
      if (response?.status !== 200) {
        setFailed(true);
        return;
      }
      // Inside the same transition, so the button holds until the screen without the banner has arrived.
      startTransition(() => router.refresh());
    });
  };

  return (
    <div className="dm-banner" role="status">
      <p className="body dm-strong">{words.left}</p>
      <button type="button" className="dm-btn dm-btn-secondary dm-press" aria-disabled={pending} onClick={stop}>
        {words.stop}
      </button>
      {failed && <p className="body dm-strong basis-full" role="alert">{words.failed}</p>}
    </div>
  );
}
