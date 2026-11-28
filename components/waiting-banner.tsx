"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium";
import { useState } from "react";
import type { Employer, Worker } from "@/lib/engine/types";
import { problemLine, t } from "@/lib/i18n";
import type { Card } from "@/lib/record/record";
import { useRefresh, useSheet } from "@/lib/use-sheet";
import { cards } from "./card-flow";
import { HandEntrySheet } from "./hand-entry-sheet";

// Home's banner while cards wait for their tick. A tap opens the oldest, made again against the record as it now
// stands. Its बदलें and cross open the banner's own hand entry, filled from the card. The flow stays mounted after the
// banner goes, so a save's Undo still works.
export function WaitingBanner({ count, cardId, worker, employers }: {
  count: number; cardId: string | undefined; worker: Pick<Worker, "lang" | "pack">; employers: Employer[];
}) {
  const { lang } = worker;
  const sheet = useSheet("waiting");
  const refresh = useRefresh();
  // The card the banner opened, numbered so each opening starts afresh.
  const [opened, setOpened] = useState<{ card: Card; n: number } | null>(null);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const open = async () => {
    if (cardId === undefined || opening) return;
    setOpening(true);
    setProblem(null);
    const response = await cards.reopen(cardId);
    setOpening(false);
    const card = response?.status === 200 ? response.data.card : undefined;
    if (card) {
      setOpened((was) => ({ card, n: (was?.n ?? 0) + 1 }));
    } else if (response?.status === 409) {
      // The card was answered elsewhere, so Home renders again without it.
      refresh();
    } else if (response?.status === 422) {
      // The record now refuses the card, so the server crossed it. Its problem shows, and Home renders again so the
      // banner's next tap opens the next card.
      const [first] = response.data.problems ?? [];
      setProblem(first ? problemLine(lang, first.code) : t(lang, "notOpened"));
      refresh();
    } else {
      setProblem(t(lang, "notOpened"));
    }
  };

  return (
    <>
      {count > 0 && (
        <button type="button" className="dm-banner dm-press" onClick={() => void open()}>
          <HourglassMediumIcon className="dm-i dm-i-signal" weight="bold" aria-hidden />
          <span className="body">{t(lang, "cardWaiting", { count })}</span>
          <CaretRightIcon className="dm-i dm-i-3 dm-i-flip" weight="bold" aria-hidden />
        </button>
      )}
      {problem !== null && <p className="dm-problem" role="alert">{problem}</p>}
      {opened && (
        <HandEntrySheet key={opened.n} worker={worker} employers={employers} sheet={sheet}
          preset={{ item: opened.card.draft.input.items[0], card: opened.card }} />
      )}
    </>
  );
}
