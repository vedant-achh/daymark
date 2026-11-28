import type { DayMark } from "@/lib/engine/projections";
import type { Lang } from "@/lib/engine/types";
import { LOCALE, screenLang, t } from "@/lib/i18n";

const worked = (day: DayMark) => day.mark === "full" || day.mark === "half";
const isMonday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() === 1;

// A month of day marks, one per day, in weeks that start on Monday. A worked day (full or half) is ink, today has the
// signal outline, and every other day, the days still to come included, is a plain mark.
export function DayStrip({ marks, today, lang }: { marks: DayMark[]; today: string; lang: Lang }) {
  const [first] = marks;
  if (!first) throw new Error("DayStrip: a month has at least 28 days, and these marks are empty");
  const weeks: DayMark[][] = [];
  for (const day of marks) {
    const week = weeks.at(-1);
    if (week && !isMonday(day.date)) week.push(day);
    else weeks.push([day]);
  }
  const month = new Intl.DateTimeFormat(LOCALE[screenLang(lang)], { month: "long", timeZone: "UTC" }).format(Date.parse(first.date));
  return (
    <div className="dm-strip" role="img" aria-label={t(lang, "stripLabel", { count: marks.filter(worked).length, month })}>
      {weeks.map((week) => (
        <div className="dm-week" key={week[0]?.date}>
          {week.map((day) => (
            <span key={day.date} className={["dm-day", worked(day) && "w", day.date === today && "t"].filter(Boolean).join(" ")} />
          ))}
        </div>
      ))}
    </div>
  );
}
