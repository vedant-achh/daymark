import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium";
import { connection } from "next/server";
import { BalanceCard } from "@/components/balance-card";
import { DayStrip } from "@/components/day-strip";
import { DemoBanner } from "@/components/demo-banner";
import { LedgerRow } from "@/components/ledger-row";
import { TopBar } from "@/components/top-bar";
import { getDb } from "@/lib/db/client";
import { addDays, fyOf, mondayOf, todayIST } from "@/lib/engine/dates";
import { aggregatorDays, balances, boardDays, dayMarks, filterLog, monthMarks } from "@/lib/engine/projections";
import type { RecordView } from "@/lib/engine/types";
import { screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { readRecord } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";

// The days in the last 12 months that the construction board asks for.
const BOARD_NEED = 90;

function boardLine(record: RecordView, today: string): string {
  const { lang, pack } = record.worker;
  if (packs[pack].counter === "aggregator_days") {
    const { total } = aggregatorDays(record, fyOf(today));
    return total === 0 ? t(lang, "boardZero") : t(lang, "platformDays", { count: total });
  }
  const { count } = boardDays(record, today);
  if (count === 0) return t(lang, "boardZero");
  return count < BOARD_NEED
    ? t(lang, "boardLeft", { count, need: BOARD_NEED, left: BOARD_NEED - count })
    : t(lang, "boardDone", { count, need: BOARD_NEED });
}

export default async function Home() {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const record = await readRecord(db, worker.id);
  const { lang } = worker;
  const today = todayIST(new Date());
  const month = today.slice(0, 7);
  // The board line's strip marks only the days the line counts: platform days on the gig pack, and otherwise own work
  // at construction employers.
  const counted = packs[worker.pack].counter === "aggregator_days" ? "platform" : "construction";
  // A card's strip: the four weeks, Monday to Sunday, that end with this one.
  const thisMonday = mondayOf(today);
  const fourWeeks = { from: addDays(thisMonday, -21), to: addDays(thisMonday, 6) };
  // Tints follow the order employers were added, so each keeps its colour.
  const employers = new Map(record.employers.map((employer, i) => [employer.id, { employer, tint: (i % 6) + 1 }]));
  const employerOf = (id: string) => {
    const found = employers.get(id);
    if (!found) throw new Error(`Home: the record names employer ${id}, which the worker doesn't have`);
    return found;
  };
  // The employer who owes the most comes first.
  const cards = balances(record).byEmployer.toSorted((a, b) => b.owedPaise - a.owedPaise);
  const recent = filterLog(record, {}).filter((row) => row.state === "in_effect").slice(0, 5);
  const waiting = record.openCards.length;

  return (
    <>
      <TopBar worker={worker} />
      <main className="dm-home">
        {worker.demo && <DemoBanner lang={lang} other={worker.slug === "ramesh" ? "selvi" : "ramesh"} />}
        {waiting > 0 && (
          // Opening the waiting card comes with the card sheet.
          <p className="dm-banner">
            <HourglassMediumIcon className="dm-i dm-i-signal" weight="bold" aria-hidden />
            <span className="body">{t(lang, "cardWaiting", { count: waiting })}</span>
          </p>
        )}
        <section className="dm-stack">
          <p className="body dm-strong">{boardLine(record, today)}</p>
          <DayStrip marks={monthMarks(record, month, today, { kind: counted })} today={today} lang={lang} span="month" />
        </section>
        <div className="dm-stack">
          {cards.length === 0 ? (
            <p className="body dm-2">{t(lang, "firstEmployer", { noun: packs[worker.pack].employerNoun[screenLang(lang)] })}</p>
          ) : (
            cards.map((balance) => {
              const { employer, tint } = employerOf(balance.employerId);
              return (
                <BalanceCard key={employer.id} employer={employer} tint={tint} balance={balance}
                  marks={dayMarks(record, fourWeeks.from, fourWeeks.to, today, { employerId: employer.id })} today={today} lang={lang} />
              );
            })
          )}
        </div>
        <section className="dm-stack" aria-labelledby="recent">
          <h2 id="recent" className="label dm-2">{t(lang, "recent")}</h2>
          {recent.length === 0 ? (
            <p className="body dm-2">{t(lang, "noEntries")}</p>
          ) : (
            <ul className="dm-list" aria-labelledby="recent">
              {recent.map((row) => {
                const { employer, tint } = employerOf(row.body.employerId);
                return <LedgerRow key={row.entry.seq} row={row} employer={employer} tint={tint} today={today} lang={lang} />;
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
