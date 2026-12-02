import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { CircleHalfIcon } from "@phosphor-icons/react/dist/ssr/CircleHalf";
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium";
import Link from "next/link";
import type { ReactElement } from "react";
import { dateLabel } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import type { DayState, Pending } from "@/lib/engine/pending";
import type { Lang } from "@/lib/engine/types";
import { screenLang, t } from "@/lib/i18n";
import { Amt } from "./amount";
import { Money } from "./figures";

// How long a day has gone unpaid, in words: "आज का दिन बाकी" on the day itself, else a count of days.
export const waitWords = (lang: Lang, waitingDays: number): string =>
  waitingDays <= 0 ? t(lang, "pmWaitToday") : t(lang, "pmWait", { count: waitingDays });

// One state with its icon and its word, never colour alone: paid is teal, and the others stay plain ink because money
// still to come is normal and gets no warning colour (design system, Colour).
export function StateTag({ lang, state, waitingDays }: { lang: Lang; state: DayState; waitingDays?: number }): ReactElement {
  const Icon = state === "paid" ? CheckCircleIcon : state === "partly" ? CircleHalfIcon : HourglassMediumIcon;
  const word = state === "paid" ? t(lang, "pmStatePaid")
    : waitingDays !== undefined && state === "unpaid" ? waitWords(lang, waitingDays)
      : t(lang, state === "partly" ? "pmStatePartly" : "pmStateUnpaid");
  return (
    <span className={`dm-tag dm-row-h gap-1 ${state === "paid" ? "dm-paid" : ""}`}>
      <Icon className="dm-i size-[18px]" weight={state === "paid" ? "fill" : "bold"} aria-hidden />
      {word}
    </span>
  );
}

// Home's one line of what is waiting in all: the total, how many employers owe it, and the longest any day has waited,
// with a tap to that employer. It is not shown when nothing is owed, so a settled worker sees no warning-shaped box.
export function PendingSummary({ lang, totals, longestName }: {
  lang: Lang;
  totals: { owedPaise: number; employers: number; longest: { employerId: string; waitingDays: number } | null };
  longestName: string | null;
}): ReactElement | null {
  if (totals.owedPaise <= 0) return null;
  const { longest } = totals;
  return (
    <section className="dm-card" aria-labelledby="pending-title">
      <h2 className="label dm-2" id="pending-title">{t(lang, "pmTitle")}</h2>
      <p>
        <Money paise={totals.owedPaise} className="figure-l" /> <span className="body dm-2">{t(lang, "owed")}</span>
      </p>
      <p className="dm-tag">{t(lang, "pmEmployers", { count: totals.employers })}</p>
      {longest && longestName && (
        <Link href={`/employer/${encodeURIComponent(longest.employerId)}`} className="dm-row-h gap-2 dm-press">
          <HourglassMediumIcon className="dm-i size-[20px] shrink-0" weight="bold" aria-hidden />
          <span className="body">
            {t(lang, "pmOldest", { count: longest.waitingDays })} <span className="dm-2">{t(lang, "pmOldestAt", { name: longestName })}</span>
          </span>
        </Link>
      )}
    </section>
  );
}

// An employer's pending money laid against its days: each day not fully paid with its state, then each payment with the
// days it covered. Days paid in full are one line, so the list stays short.
export function PendingDays({ lang, pending }: { lang: Lang; pending: Pending }): ReactElement | null {
  const screen = screenLang(lang);
  const waiting = pending.days.filter((d) => d.state !== "paid");
  const paidCount = pending.days.length - waiting.length;
  if (pending.days.length === 0 && pending.credits.length === 0) return null;
  const covers = (dates: string[]): string => {
    const [first] = dates;
    const last = dates.at(-1);
    if (first === undefined || last === undefined) return t(lang, "pmCoversNone");
    return dates.length === 1 ? t(lang, "pmCoversOne", { day: dateLabel(first, screen) })
      : t(lang, "pmCoversRange", { count: dates.length, from: dateLabel(first, screen), to: dateLabel(last, screen) });
  };
  return (
    <section className="dm-card" aria-labelledby="pending-days-title">
      {waiting.length > 0 ? (
        <>
          <h2 className="title" id="pending-days-title">{t(lang, "pmDaysHeading")}</h2>
          <ul className="dm-list">
            {waiting.map((day) => (
              <li key={day.seq} className="dm-lrow !grid-cols-[1fr_auto]">
                <div>
                  <p className="body">{dateLabel(day.date, screen)}</p>
                  <StateTag lang={lang} state={day.state} waitingDays={day.waitingDays} />
                  {day.state === "partly" && (
                    <p className="dm-tag">{t(lang, "pmPartlyOf", { paid: rupees(day.paidPaise), total: rupees(day.paise) })}</p>
                  )}
                </div>
                <span className="dm-amt"><Amt>{rupees(day.paise - day.paidPaise)}</Amt></span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <h2 className="title dm-paid dm-row-h gap-2" id="pending-days-title">
          <CheckCircleIcon className="dm-i dm-i-28" weight="fill" aria-hidden />{t(lang, "pmAllPaid")}
        </h2>
      )}
      {paidCount > 0 && <p className="dm-tag">{t(lang, "pmPaidDays", { count: paidCount })}</p>}
      {pending.credits.length > 0 && (
        <>
          <h3 className="label dm-2">{t(lang, "pmPaymentsHeading")}</h3>
          <ul className="dm-list">
            {[...pending.credits].reverse().map((credit) => (
              <li key={credit.seq} className="dm-lrow !grid-cols-[1fr_auto]">
                <div>
                  <p className="body">{t(lang, `kind_${credit.kind}`)}, {dateLabel(credit.date, screen)}</p>
                  <p className="dm-tag">{covers(credit.coveredDates)}</p>
                  {credit.leftoverPaise > 0 && <p className="dm-tag">{t(lang, "pmLeftover", { amount: rupees(credit.leftoverPaise) })}</p>}
                </div>
                <span className="dm-amt"><Amt>{rupees(credit.amountPaise)}</Amt></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
