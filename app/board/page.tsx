import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/ssr/CalendarDots";
import { CalendarPlusIcon } from "@phosphor-icons/react/dist/ssr/CalendarPlus";
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question";
import { SigmaIcon } from "@phosphor-icons/react/dist/ssr/Sigma";
import { UserIcon } from "@phosphor-icons/react/dist/ssr/User";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import Link from "next/link";
import { connection } from "next/server";
import { DayStrip } from "@/components/day-strip";
import { Monogram } from "@/components/employer-chip";
import { HandEntryButton } from "@/components/employer-sheet";
import { getDb } from "@/lib/db/client";
import { addDays, fyOf, todayIST } from "@/lib/engine/dates";
import { aggregatorDays, boardDays, monthMarks } from "@/lib/engine/projections";
import type { Lang, RecordView } from "@/lib/engine/types";
import { LOCALE, screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { readRecord } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";

// The counts the boards look at. The screen states each count against its threshold and never says what follows (§9).
const BOARD_NEED = 90; // days of construction work in the last 12 months
const PLATFORM_NEED = 90; // days on one platform in a financial year
const PLATFORMS_NEED = 120; // days across all platforms in a financial year

const format = (lang: Lang, date: string, parts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE[screenLang(lang)], { ...parts, timeZone: "UTC" }).format(Date.parse(date));
const longDate = (lang: Lang, date: string) => format(lang, date, { day: "numeric", month: "long", year: "numeric" });

// Whole years from the date of birth to today.
const ageOn = (dob: string, today: string) =>
  Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0);

// This month and the eleven before it, newest first, as YYYY-MM.
function lastTwelveMonths(today: string): string[] {
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(year, month - 1 - i, 1)).toISOString().slice(0, 7));
}

function Construction({ record, today }: { record: RecordView; today: string }) {
  const { lang, dob } = record.worker;
  const { count, from, to, notCounted } = boardDays(record, today);
  const nameOf = (id: string) => record.employers.find((e) => e.id === id)?.name ?? "";
  const counted = t(lang, "boardCount", { count, need: BOARD_NEED });
  return (
    <>
      <section className="dm-stack" aria-labelledby="board-count">
        <p className="figure-l" id="board-count">{counted}</p>
        <p className="dm-tag">{t(lang, "boardWindow", { from: longDate(lang, from), to: longDate(lang, to) })}</p>
        {count === 0 && <p className="body dm-2">{t(lang, "boardZero")}</p>}
      </section>
      <ol className="dm-stack">
        {lastTwelveMonths(today).map((month) => (
          <li key={month} className="dm-stack">
            <p className="label dm-2" aria-hidden>{format(lang, `${month}-01`, { month: "long", year: "numeric" })}</p>
            <DayStrip marks={monthMarks(record, month, today, { kind: "construction" })} today={today} lang={lang} span="month" />
          </li>
        ))}
      </ol>
      <section className="dm-stack" aria-labelledby="checklist">
        <h2 className="title" id="checklist">{t(lang, "checklist")}</h2>
        <ul className="dm-list" aria-labelledby="checklist">
          <li className="dm-lrow">
            <UserIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
            <span className="body">{dob ? t(lang, "age", { age: ageOn(dob, today) }) : t(lang, "ageUnknown")}</span>
            <span className="dm-tag">{t(lang, "ageNeed")}</span>
          </li>
          <li className="dm-lrow">
            <CalendarDotsIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
            <span className="body">{counted}</span>
            <span className="dm-tag">{t(lang, "daysNeed")}</span>
          </li>
          {notCounted.map(({ employerId, days }) => (
            <li key={employerId} className="dm-lrow">
              <WarningCircleIcon className="dm-i dm-i-28 dm-i-gap" weight="bold" aria-hidden />
              <span className="body">{t(lang, "notCounted", { name: nameOf(employerId), count: days })}</span>
            </li>
          ))}
          <li className="dm-lrow">
            <QuestionIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
            <span className="body">{t(lang, "otherBoard")}</span>
          </li>
        </ul>
      </section>
    </>
  );
}

function Gig({ record, today }: { record: RecordView; today: string }) {
  const { lang } = record.worker;
  const fy = fyOf(today);
  const { perEmployer, total } = aggregatorDays(record, fy);
  const lastYear = aggregatorDays(record, fyOf(addDays(fy.start, -1))).total;
  const nameOf = (id: string) => record.employers.find((e) => e.id === id)?.name ?? "";
  // Tints follow the order employers were added, as on Home.
  const tintOf = (id: string) => (record.employers.findIndex((e) => e.id === id) % 6) + 1;
  return (
    <section className="dm-stack" aria-labelledby="fy">
      <p className="dm-tag" id="fy">{t(lang, "fyWindow", { from: longDate(lang, fy.start), to: longDate(lang, fy.end) })}</p>
      {perEmployer.length === 0 ? (
        <p className="body dm-2">{t(lang, "boardZero")}</p>
      ) : (
        <ul className="dm-list" aria-labelledby="fy">
          {perEmployer.map(({ employerId, days }) => (
            <li key={employerId} className="dm-lrow">
              <Monogram name={nameOf(employerId)} tint={tintOf(employerId)} />
              <span className="body dm-strong">{nameOf(employerId)}</span>
              <span className="dm-amt">{t(lang, "boardCount", { count: days, need: PLATFORM_NEED })}</span>
            </li>
          ))}
          <li className="dm-lrow">
            <SigmaIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
            <span className="body dm-strong">{t(lang, "total")}</span>
            <span className="dm-amt">{t(lang, "boardCount", { count: total, need: PLATFORMS_NEED })}</span>
          </li>
        </ul>
      )}
      <p className="dm-tag">{t(lang, "platformNeed")}</p>
      <p className="body dm-strong">{t(lang, "nextYear")}</p>
      <p className="body dm-2">{t(lang, "lastYear", { count: lastYear })}</p>
    </section>
  );
}

// The Board: the days the worker's board counts, against what it asks for, and a way to add days left out.
export default async function Board() {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const record = await readRecord(db, worker.id);
  const { lang, pack } = worker;
  const today = todayIST(new Date());
  return (
    <>
      <header className="dm-row-h">
        <Link href="/" className="dm-btn dm-btn-quiet dm-press" aria-label={t(lang, "back")}>
          <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
        </Link>
        <h1 className="title">{t(lang, "board")}</h1>
      </header>
      <main className="dm-home">
        {packs[pack].counter === "aggregator_days" ? <Gig record={record} today={today} /> : <Construction record={record} today={today} />}
        <div className="dm-self-start">
          <HandEntryButton name="board-days" label={t(lang, "missingDays")} worker={{ lang, pack }}
            icon={<CalendarPlusIcon className="dm-i" weight="bold" aria-hidden />}
            employers={record.employers.map((e) => ({ id: e.id, name: e.name }))} preset={{ range: true }} />
        </div>
      </main>
    </>
  );
}
