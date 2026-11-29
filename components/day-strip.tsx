import type { ReactElement } from "react";
import { mondayOf } from "@/lib/engine/dates";
import type { DayMark } from "@/lib/engine/projections";
import type { Lang } from "@/lib/engine/types";
import { LOCALE, screenLang, t } from "@/lib/i18n";

const worked = (day: DayMark) => day.mark === "full" || day.mark === "half";

// Day marks, one per day, in weeks that start on Monday: this month under the board line, a card's last four weeks, or
// one stretch of the Board's window. A worked day (full or half) is ink, today has the signal outline, and every other
// day, the days still to come included, is a plain mark. Each week grows by its number of days, so a strip stretched
// to the column's width keeps every day the same width.
export function DayStrip({ marks, today, lang, span }: {
  marks: DayMark[]; today: string; lang: Lang; span: "month" | "weeks" | "range";
}): ReactElement {
  const [first] = marks;
  const last = marks.at(-1);
  if (!first || !last) throw new Error("DayStrip: a strip has at least one day, and these marks are empty");
  const weeks: DayMark[][] = [];
  for (const day of marks) {
    const week = weeks.at(-1);
    if (week && mondayOf(day.date) !== day.date) week.push(day);
    else weeks.push([day]);
  }
  const count = marks.filter(worked).length;
  const date = (on: string, parts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALE[screenLang(lang)], { ...parts, timeZone: "UTC" }).format(Date.parse(on));
  // Four weeks can cross a month's end, so their label counts weeks rather than naming a month.
  const label = span === "weeks" ? t(lang, "stripWeeks", { count, weeks: weeks.length })
    : span === "range" ? t(lang, "stripRange", {
      count, from: date(first.date, { day: "numeric", month: "long" }), to: date(last.date, { day: "numeric", month: "long" }),
    })
    : t(lang, "stripLabel", { count, month: date(first.date, { month: "long" }) });
  return (
    <div className="dm-strip" role="img" aria-label={label}>
      {weeks.map((week) => (
        <div className="dm-week" key={week[0]?.date} style={{ flexGrow: week.length }}>
          {week.map((day) => {
            const plain = !worked(day) && day.date !== today;
            // Wider marks, and a plain day in --mark-off (3:1 on the strip), so they read in sunlight. The width and the
            // colour are set here because components.css belongs to another change.
            return (
              <span key={day.date} className={["dm-day", worked(day) && "w", day.date === today && "t"].filter(Boolean).join(" ")}
                style={{ width: "var(--day-w)", ...(plain ? { background: "var(--mark-off)" } : {}) }} />
            );
          })}
        </div>
      ))}
    </div>
  );
}
