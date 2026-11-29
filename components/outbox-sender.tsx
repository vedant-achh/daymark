"use client";

import { type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { drop, kept, setProblems } from "@/lib/outbox";
import { MarkContext, outboxStore } from "@/lib/use-outbox";
import { useRefresh } from "@/lib/use-sheet";
import { cards } from "./card-flow";

// Sends this worker's kept entries, one at a time, when the app opens and when the network comes back. The entry's own
// key goes with it, so a send whose answer was lost makes no second card. It also hands the worker's mark to hand entry
// and Home's banner. A 200 drops the item, and its card waits for the tick like any other. A 422 keeps it with its
// problems, and any other answer keeps it as it was and stops, since the network is likely down.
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
        if (response?.status === 200) {
          drop(outboxStore, item.clientKey);
          sent = true;
        } else if (response?.status === 422) {
          const problems = response.data.problems ?? [];
          // Twenty cards waiting isn't a fault in the entry. It goes again once some are answered.
          if (problems.some((p) => p.code === "too_many_waiting")) break;
          setProblems(outboxStore, item.clientKey, problems);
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
    if (navigator.onLine) void send();
    const onOnline = () => void send();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return <MarkContext value={mark}>{children}</MarkContext>;
}
