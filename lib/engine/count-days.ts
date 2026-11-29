import { t } from "../i18n.ts";
import { addDays, fyOf } from "./dates.ts";
import { countsPlatformDays } from "./board.ts";
import { aggregatorDays, BOARD_NEED, boardDays, PLATFORM_NEED, PLATFORMS_NEED } from "./projections.ts";
import type { Lang, RecordView } from "./types.ts";

type PerEmployer = { employerId: string; name: string; days: number }[];

// What the agent's count_days says: the days the worker's board counts against what it asks for, with a line to read
// out. The line states the count against the numbers and never what follows from it (§9).
export type CountDays =
  | { kind: "board"; count: number; need: typeof BOARD_NEED; from: string; to: string; say: string }
  | { kind: "gig"; fy: { start: string; end: string };
      thisYear: { perEmployer: PerEmployer; total: number; enough: boolean };
      lastYear: { perEmployer: PerEmployer; total: number }; say: string };

export function countDays(view: RecordView, today: string, lang: Lang): CountDays {
  if (!countsPlatformDays(view.worker.pack)) {
    const { count, from, to } = boardDays(view, today);
    const rest = count < BOARD_NEED ? t(lang, "gigCountBoardLeft", { need: BOARD_NEED, left: BOARD_NEED - count })
      : t(lang, "gigCountBoardDone", { need: BOARD_NEED });
    return { kind: "board", count, need: BOARD_NEED, from, to, say: `${t(lang, "gigCountBoard", { count })} ${rest}` };
  }
  const fy = fyOf(today);
  const named = (days: ReturnType<typeof aggregatorDays>["perEmployer"]): PerEmployer =>
    days.map(({ employerId, days: n }) => ({ employerId, name: view.employers.find((e) => e.id === employerId)?.name ?? employerId, days: n }));
  const now = aggregatorDays(view, fy);
  const before = aggregatorDays(view, fyOf(addDays(fy.start, -1)));
  const perEmployer = named(now.perEmployer);
  const year = perEmployer.length === 0 ? t(lang, "gigCountYearTotal", { total: now.total })
    : t(lang, "gigCountYear", { total: now.total,
      list: perEmployer.map((p) => t(lang, "gigCountEach", { name: p.name, count: p.days })).join(", ") });
  return {
    kind: "gig", fy,
    thisYear: { perEmployer, total: now.total, enough: now.enough },
    lastYear: { perEmployer: named(before.perEmployer), total: before.total },
    say: `${year} ${t(lang, "gigCountNeed", { one: PLATFORM_NEED, all: PLATFORMS_NEED })}`,
  };
}
