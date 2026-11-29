import { rangePhrase, todayIST, whenPhrase } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import type { Lang } from "@/lib/engine/types";

// What a prepare_entry call already says, read off its own fields before the record has checked it. The card shows these the
// moment the call lands; a field the call doesn't carry is null and shimmers until the record's card arrives and replaces them.
export type Draft = { day: string | null; employer: string | null; amount: string | null };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const words = (value: unknown) => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);
const money = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? rupees(Math.round(value * 100)) : null);

export function draftOf(params: Record<string, unknown>, lang: Lang, now: Date = new Date()): Draft {
  const first: unknown = Array.isArray(params.items) ? params.items[0] : undefined;
  const item = typeof first === "object" && first !== null ? first as Record<string, unknown> : {};
  const from = words(item.date);
  const to = words(item.to);
  let day: string | null = null;
  try {
    if (from !== null && ISO.test(from)) {
      day = to !== null && ISO.test(to) && to > from ? rangePhrase(from, to, lang, false) : whenPhrase(from, todayIST(now), lang, false);
    }
  } catch {
    // A date the formatter refuses stays a shimmer until the card arrives.
  }
  return { day, employer: words(item.new_employer), amount: money(item.amount_rupees) ?? money(item.rate_rupees) ?? money(item.earned_rupees) };
}
