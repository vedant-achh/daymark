import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { BalanceCard } from "@/components/balance-card";
import { DayStrip } from "@/components/day-strip";
import { DemoBanner } from "@/components/demo-banner";
import { LedgerRow } from "@/components/ledger-row";
import { OutboxBanner } from "@/components/outbox-sheet";
import { PendingSummary } from "@/components/pending-money";
import { WeeklyReminder } from "@/components/reminder-button";
import { TopBar } from "@/components/top-bar";
import { WaitingBanner } from "@/components/waiting-banner";
import { balanceSay } from "@/lib/agent/say/balance";
import { getDb } from "@/lib/db/client";
import { boardLine, countsPlatformDays } from "@/lib/engine/board";
import { addDays, mondayOf, todayIST } from "@/lib/engine/dates";
import { pendingMoney, waitingTotals } from "@/lib/engine/pending";
import { dayMarks, filterLog, monthMarks, orderedBalances } from "@/lib/engine/projections";
import { screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { PREFS_COOKIE, parsePrefs } from "@/lib/prefs";
import { hisaabStatuses } from "@/lib/record/hisaab";
import { currentWorker, recordOf, WORKER_COOKIE } from "@/lib/session";

export default async function Home(): Promise<ReactElement> {
  await connection();
  // Someone with no record of their own starts at the first run, so every visitor makes their own record.
  if (!(await cookies()).has(WORKER_COOKIE.name)) redirect("/start");
  const db = await getDb();
  const worker = await currentWorker(db);
  const [record, hisaab] = await Promise.all([recordOf(db, worker), hisaabStatuses(db, worker.id)]);
  const { lang } = worker;
  const now = new Date();
  const today = todayIST(now);
  // Each card's speaker button follows the read-aloud switch in Settings, as the card sheet's own reading does.
  const aloud = parsePrefs((await cookies()).get(PREFS_COOKIE.name)?.value).aloud;
  const month = today.slice(0, 7);
  // The board line's strip marks only the days the line counts: platform days on the gig pack, and otherwise own work
  // at construction employers.
  const counted = countsPlatformDays(worker.pack) ? "platform" : "construction";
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
  // Who owes money first, the most first, then the latest day worked for them; the employers screen lists them alike.
  const cards = orderedBalances(record);
  const recent = filterLog(record, {}).filter((row) => row.state === "in_effect").slice(0, 5);
  // What is waiting in all, and how long each employer's oldest unpaid day has waited.
  const totals = waitingTotals(record, today);
  const longestName = totals.longest ? record.employers.find((e) => e.id === totals.longest?.employerId)?.name ?? null : null;

  return (
    <>
      <TopBar worker={worker} />
      <main className="dm-home">
        {worker.demo && <DemoBanner lang={lang} pack={worker.pack} />}
        <OutboxBanner worker={{ lang, pack: worker.pack }} employers={record.employers} />
        <WaitingBanner count={record.openCards.length} cardId={record.openCards[0]?.id}
          worker={{ lang, pack: worker.pack }} employers={record.employers} />
        <section className="dm-stack">
          <p className="body dm-strong">{boardLine(record, today)}</p>
          <DayStrip marks={monthMarks(record, month, today, { kind: counted })} today={today} lang={lang} span="month" />
        </section>
        <PendingSummary lang={lang} totals={totals} longestName={longestName} />
        <div className="dm-stack">
          {cards.length === 0 ? (
            <p className="body dm-2">{t(lang, "firstEmployer", { noun: packs[worker.pack].employerNoun[screenLang(lang)] })}</p>
          ) : (
            cards.map((balance) => {
              const { employer, tint } = employerOf(balance.employerId);
              return (
                <BalanceCard key={employer.id} employer={employer} tint={tint} balance={balance}
                  marks={dayMarks(record, fourWeeks.from, fourWeeks.to, today, { employerId: employer.id })} today={today} lang={lang}
                  waitingDays={pendingMoney(record, employer.id, today)?.oldestWaiting?.waitingDays}
                  hisaab={hisaab.get(employer.id)} say={aloud ? balanceSay(record, employer.id, now, lang).say : undefined} />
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
        <WeeklyReminder lang={lang} />
      </main>
    </>
  );
}
