import { CalendarPlusIcon } from "@phosphor-icons/react/dist/ssr/CalendarPlus";
import { ClipboardTextIcon } from "@phosphor-icons/react/dist/ssr/ClipboardText";
import { SigmaIcon } from "@phosphor-icons/react/dist/ssr/Sigma";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import type { CSSProperties, ReactElement } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Checkbox } from "@/components/animate-ui/components/base/checkbox";
import { DayStrip } from "@/components/day-strip";
import { Monogram } from "@/components/employer-chip";
import { HandEntryButton } from "@/components/employer-sheet";
import { Count } from "@/components/figures";
import { BackButton } from "@/components/navigation";
import { RenewalReminder } from "@/components/reminder-button";
import { TrustLine } from "@/components/trust-line";
import { VouchSection } from "@/components/vouch-section";
import { getDb } from "@/lib/db/client";
import { countsPlatformDays } from "@/lib/engine/board";
import { addDays, daysBetween, fyOf, todayIST } from "@/lib/engine/dates";
import { aggregatorDays, BOARD_AGES, BOARD_NEED, boardDays, dayMarks, PLATFORM_NEED, PLATFORMS_NEED } from "@/lib/engine/projections";
import type { Lang, RecordView } from "@/lib/engine/types";
import { LOCALE, screenLang, t } from "@/lib/i18n";
import { boardPackFor } from "@/lib/packs/board";
import { readAnswers } from "@/lib/record/pack-answers";
import { currentWorker, recordOf } from "@/lib/session";

const format = (lang: Lang, date: string, parts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE[screenLang(lang)], { ...parts, timeZone: "UTC" }).format(Date.parse(date));
const longDate = (lang: Lang, date: string) => format(lang, date, { day: "numeric", month: "long", year: "numeric" });
const dayAndMonth = (lang: Lang, date: string) => format(lang, date, { day: "numeric", month: "long" });

// Whole years from the date of birth to today.
const ageOn = (dob: string, today: string) =>
  Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0);

// The window in twelve stretches of 30 or 31 days, oldest first: the first starts on the window's first day and the
// last ends on its last, so every day the count looks at has a mark.
function stretches(from: string, to: string): Array<{ start: string; end: string }> {
  const days = daysBetween(from, to) + 1;
  return Array.from({ length: 12 }, (_, i) => ({
    start: addDays(from, Math.floor((i * days) / 12)),
    end: addDays(from, Math.floor(((i + 1) * days) / 12) - 1),
  }));
}

function Construction({ record, today, otherBoard }: { record: RecordView; today: string; otherBoard: string | null }) {
  const { lang, dob } = record.worker;
  const { count, from, to, notCounted } = boardDays(record, today);
  const nameOf = (id: string) => record.employers.find((e) => e.id === id)?.name ?? "";
  const age = dob ? ageOn(dob, today) : null;
  return (
    <>
      <section className="dm-stack" aria-labelledby="board-count">
        <p className="figure-l" id="board-count">
          <Count value={count} lang={lang} /> {t(lang, "boardOutOf", { need: BOARD_NEED })}
        </p>
        <p className="dm-tag">{t(lang, "boardWindow", { from: longDate(lang, from), to: longDate(lang, to) })}</p>
        {count === 0 && <p className="body dm-2">{t(lang, "boardZero")}</p>}
      </section>
      {/* What the board looks at comes before the strips, so a phone reaches it without scrolling past all twelve. A
          tick is met, an empty box not met and a dash not known. */}
      <section className="dm-stack" aria-labelledby="checklist">
        <h2 className="title" id="checklist">{t(lang, "checklist")}</h2>
        <ul className="dm-list" aria-labelledby="checklist">
          <li className="dm-lrow">
            <Checkbox checked={age !== null && age >= BOARD_AGES.min && age <= BOARD_AGES.max} indeterminate={age === null}
              readOnly tabIndex={-1} aria-labelledby="check-age" />
            <span className="body" id="check-age">{age !== null ? t(lang, "age", { age }) : t(lang, "ageUnknown")}</span>
            <span className="dm-tag">{t(lang, "ageNeed")}</span>
          </li>
          <li className="dm-lrow">
            <Checkbox checked={count >= BOARD_NEED} readOnly tabIndex={-1} aria-labelledby="check-days" />
            <span className="body" id="check-days">{t(lang, "boardCount", { count, need: BOARD_NEED })}</span>
            <span className="dm-tag">{t(lang, "daysNeed")}</span>
          </li>
          {notCounted.map(({ employerId, days }) => (
            <li key={employerId} className="dm-lrow">
              <WarningCircleIcon className="dm-i dm-i-28 dm-i-gap" weight="bold" aria-hidden />
              <span className="body">{t(lang, "notCounted", { name: nameOf(employerId), count: days })}</span>
            </li>
          ))}
          <li className="dm-lrow">
            <Checkbox checked={otherBoard === "no"} indeterminate={otherBoard === null} readOnly tabIndex={-1} aria-labelledby="check-board" />
            <span className="body" id="check-board">
              {t(lang, otherBoard === "yes" ? "packOtherBoardYes" : otherBoard === "no" ? "packOtherBoardNo" : "otherBoard")}
            </span>
          </li>
        </ul>
      </section>
      {/* The strips come in one after another, oldest first. */}
      <ol className="dm-stack dm-strips">
        {stretches(from, to).map(({ start, end }, i) => (
          <li key={start} className="dm-stack dm-rise" style={{ "--i": i } as CSSProperties}>
            <p className="label dm-2" aria-hidden>{t(lang, "boardWindow", { from: dayAndMonth(lang, start), to: dayAndMonth(lang, end) })}</p>
            <DayStrip marks={dayMarks(record, start, end, today, { kind: "construction" })} today={today} lang={lang} span="range" />
          </li>
        ))}
      </ol>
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
      {total === 0 && <p className="body dm-2">{t(lang, "boardZero")}</p>}
      {perEmployer.length > 0 && (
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
export default async function Board(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const { lang, pack } = worker;
  const [record, answers] = await Promise.all([recordOf(db, worker), readAnswers(db, worker.id)]);
  const today = todayIST(new Date());
  const boardPack = !countsPlatformDays(pack) && boardPackFor(worker.state) !== null;
  // The renewal date is the worker's own answer. Nothing sources a board's validity period yet (B11), so there is no
  // date to show until the worker's answers hold one.
  const renewal = /^\d{4}-\d{2}-\d{2}$/.test(answers.renewalDate ?? "") ? answers.renewalDate : null;
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "board")}</h1>
      </header>
      <main className="dm-home">
        {countsPlatformDays(pack) ? <Gig record={record} today={today} /> : <Construction record={record} today={today} otherBoard={answers.otherBoard ?? null} />}
        {boardPack && (
          <Link href="/board/pack" className="dm-btn dm-btn-primary dm-btn-lg dm-press dm-self-start">
            <ClipboardTextIcon className="dm-i" weight="bold" aria-hidden />
            {t(lang, "packOpen")}
          </Link>
        )}
        <div className="dm-self-start">
          <HandEntryButton name="board-days" label={t(lang, "missingDays")} worker={{ lang, pack }}
            icon={<CalendarPlusIcon className="dm-i" weight="bold" aria-hidden />}
            employers={record.employers.map((e) => ({ id: e.id, name: e.name }))} preset={{ range: true }} />
        </div>
        {!countsPlatformDays(pack) && <VouchSection workerId={worker.id} lang={lang} />}
        {boardPack && <TrustLine lang={lang} line="packStays" />}
        {renewal && <RenewalReminder lang={lang} date={renewal} />}
      </main>
    </>
  );
}
