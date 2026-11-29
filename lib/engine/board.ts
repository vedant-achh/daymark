import { t } from "../i18n.ts";
import { packs } from "../packs.ts";
import { fyOf } from "./dates.ts";
import { aggregatorDays, BOARD_NEED, boardDays } from "./projections.ts";
import type { PackId, RecordView } from "./types.ts";

// Which count a pack's board keeps: platform days in a financial year on the gig pack, and construction days in the
// last 12 months on every other.
export const countsPlatformDays = (pack: PackId): boolean => packs[pack].counter === "aggregator_days";

// Home's line about the board: the plain count against the 90 it asks for, or, before any day counts, that each one will.
// No "left" count and no "complete" tick: it never says the worker meets the condition, only how many days are written.
export function boardLine(view: RecordView, today: string): string {
  const { lang, pack } = view.worker;
  if (countsPlatformDays(pack)) {
    const { total } = aggregatorDays(view, fyOf(today));
    return total === 0 ? t(lang, "boardZero") : t(lang, "platformDays", { count: total });
  }
  const { count } = boardDays(view, today);
  if (count === 0) return t(lang, "boardZero");
  return `${t(lang, "board")}: ${t(lang, "boardCount", { count, need: BOARD_NEED })}`;
}
