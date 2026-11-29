"use client";

import { type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { drop, kept, setProblems } from "@/lib/outbox";
import { MarkContext, onKept, outboxStore } from "@/lib/use-outbox";
import { useRefresh } from "@/lib/use-sheet";
import { cards } from "./card-flow";

// How often kept entries are tried again while any wait, for a network the browser's events didn't announce.
const RETRY_MS = 30_000;

// Sends this worker's kept entries, one at a time, when the app opens, when it comes back to the screen, when the network
// returns, right after an entry is kept, and every 30 seconds while any wait. The entry's own key goes with it, so a
// send whose answer was lost makes no second card. It also hands the worker's mark to hand entry and Home's banner.
// A 200 drops the item, and its card waits for the tick like any other. A refusal of the entry (a 422, or a 4xx that
// asking again can't change) keeps it with its problem and moves on. A 5xx, a timeout or no answer keeps it as it was
// and stops, since the network is likely down.
export function OutboxSender({ mark, children }: { mark: string; children: ReactNode }) {
  const refresh = useRefresh();
  const sending = useRef(false);

  const send = useEffectEvent(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      let sent = false;
      // Items with problems wait to be fixed, so only the others go.
      for (const item of kept(outboxStore, mark).filter((i) => i.problems === undefined)) {
        const response = await cards.make({ ...item.input, clientKey: item.clientKey });
        const status = response?.status ?? 0;
        if (status === 200) {
          drop(outboxStore, item.clientKey);
          sent = true;
        } else if (status === 422) {
          const problems = response?.data.problems ?? [];
          // Twenty cards waiting isn't a fault in the entry. It goes again once some are answered.
          if (problems.some((p) => p.code === "too_many_waiting")) break;
          setProblems(outboxStore, item.clientKey, problems);
        } else if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
          // Asking again can't change this, so the item waits to be fixed and the rest go on.
          setProblems(outboxStore, item.clientKey, [{ code: "bad_input" }]);
        } else {
          break;
        }
      }
      if (sent) refresh();
    } finally {
      sending.current = false;
    }
  });

  useEffect(() => {
    const trySend = () => {
      if (navigator.onLine) void send();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") trySend();
    };
    trySend();
    window.addEventListener("online", trySend);
    document.addEventListener("visibilitychange", onVisible);
    const stopKept = onKept(trySend);
    const timer = setInterval(trySend, RETRY_MS);
    return () => {
      window.removeEventListener("online", trySend);
      document.removeEventListener("visibilitychange", onVisible);
      stopKept();
      clearInterval(timer);
    };
  }, []);

  return <MarkContext value={mark}>{children}</MarkContext>;
}
