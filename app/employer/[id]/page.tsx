import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import { ListBulletsIcon } from "@phosphor-icons/react/dist/ssr/ListBullets";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr/Phone";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { Amt } from "@/components/amount";
import { Breakdown } from "@/components/breakdown";
import { EmployerSheet, HandEntryButton } from "@/components/employer-sheet";
import { Money } from "@/components/figures";
import { HisaabButton } from "@/components/hisaab-button";
import { HisaabStatus } from "@/components/hisaab-status";
import { CoworkersPanel } from "@/components/coworkers-panel";
import { BackButton } from "@/components/navigation";
import { SettlementCheck } from "@/components/settlement-check";
import { SkillAsk } from "@/components/skill-ask";
import { StuckSheet } from "@/components/stuck-sheet";
import { VouchSection } from "@/components/vouch-section";
import { settlementOf } from "@/lib/agent/say/settlement";
import { getDb } from "@/lib/db/client";
import { dateLabel, todayIST } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import { PendingDays, StateTag } from "@/components/pending-money";
import { pendingMoney } from "@/lib/engine/pending";
import { MASK } from "@/lib/mask";
import { isSkill, MIN_WAGE, minWageCheck, minWageLines, skillLabel } from "@/lib/engine/min-wage";
import { balances, breakdownLines, daysOf } from "@/lib/engine/projections";
import { helpFor } from "@/lib/help";
import { t } from "@/lib/i18n";
import { listCoworkers, MAX_COWORKERS } from "@/lib/record/coworkers";
import { hisaabStatuses } from "@/lib/record/hisaab";
import { readAnswers } from "@/lib/record/pack-answers";
import { currentWorker, recordOf } from "@/lib/session";

// Help rows whose numbers an official .gov.in page gives: the Delhi and Karnataka labour departments, NALSA and SAMADHAN.
const OFFICIAL_HELP = new Set(["dl-labour", "ka-labour", "nalsa", "samadhan"]);

// One employer: what they owe, what was paid, the days, the rate and the last payment, and how the owed figure was
// worked out. A platform shows what was earned there and the days instead.
export default async function EmployerScreen({ params, searchParams }: PageProps<"/employer/[id]">): Promise<ReactElement> {
  await connection();
  const [{ id }, { check, who }, db] = await Promise.all([params, searchParams, getDb()]);
  const worker = await currentWorker(db);
  const record = await recordOf(db, worker);
  const { lang, pack } = worker;
  // The worker's own employers only, so another worker's id is not found.
  const employer = record.employers.find((e) => e.id === id);
  const balance = balances(record).byEmployer.find((b) => b.employerId === id);
  if (!employer || !balance) notFound();
  const platform = employer.kind === "platform";
  // The board may phone someone who worked beside the worker, so a platform has none.
  const coworkers = platform ? [] : await listCoworkers(db, worker.id, employer.id);
  const owed = balance.owedPaise;
  const { work: workLines, takenOff, owed: owedLine } = breakdownLines(balance, lang);
  const last = balance.lastPayment;
  // A tel: link takes digits and + only.
  const dial = employer.phone?.replace(/[^\d+]/g, "") ?? "";
  const days = daysOf(lang, balance);
  const lastLine = last ? t(lang, "lastPaidValue", { amount: rupees(last.amountPaise), date: dateLabel(last.date, lang) }) : t(lang, "nothingPaid");
  // The check is for money owed. The panel opens from ?check=settlement (the agent's open_screen and the chip send it)
  // or from the button, which links there, so the URL holds the panel's state.
  const settlement = !platform ? settlementOf(record, employer.id, new Date(), lang) : null;
  // The money laid against the days: which are unpaid and for how long, and which days each payment covered.
  const pending = platform ? null : pendingMoney(record, employer.id, todayIST(new Date()));
  const hisaab = platform ? undefined : (await hisaabStatuses(db, worker.id)).get(employer.id);
  // The pay-is-stuck sheet, for an employer who owes money: the reminder is written from the record, and the one help line
  // names only bodies whose numbers an official .gov.in page gives (docs/research/domain-rules.md section 8).
  // The minimum wage check: only for a construction worker in a state with a verified order (Delhi), and only once the
  // employer has a day recorded. With no level said yet the page asks once; with one, it compares in code.
  const mwState = !platform && pack === "construction" && worker.state in MIN_WAGE && balance.ratePaise !== null;
  const said = mwState ? (await readAnswers(db, worker.id)).skill : undefined;
  const skill = isSkill(said) ? said : null;
  const wage = mwState && skill ? minWageCheck(record, employer.id, skill, worker.state, new Date()) : null;
  const wageLines = wage && minWageLines(lang, wage, employer.name);
  const stuck = settlement && {
    wage: wageLines ? [wageLines.head, wageLines.rate, wageLines.total].filter((line) => line !== null).join(" ") : "",
    message: [
      settlement.days.length > 0 ? t(lang, "hisaabStuckMsgHead", { employer: employer.name, days: settlement.days.join("; ") }) : "",
      t(lang, "hisaabStuckMsgOwed", { amount: rupees(settlement.owedPaise) }),
      last ? t(lang, "hisaabStuckMsgLast", { last: lastLine }) : "",
      t(lang, "hisaabStuckMsgAsk"),
    ].filter((line) => line !== "").join(" "),
    help: helpFor(worker.state, "wages").filter((row) => OFFICIAL_HELP.has(row.id)).slice(0, 2).map((row) => `${row.name} ${row.shown}`).join(", "),
  };
  const actions = (
    <div className="dm-chips">
      <HandEntryButton name="employer-pay" label={t(lang, "recordPayment")} worker={{ lang, pack }}
        icon={<HandCoinsIcon className="dm-i" weight="bold" aria-hidden />}
        employers={record.employers.map((e) => ({ id: e.id, name: e.name }))} preset={{ kind: "payment", employerId: employer.id }} />
      {settlement && check !== "settlement" && (
        <Link href={`/employer/${encodeURIComponent(employer.id)}?check=settlement`} className="dm-btn dm-btn-secondary dm-press">
          <CheckCircleIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "agentLookChipSettled")}
        </Link>
      )}
      {/\d/.test(dial) && (
        <a href={`tel:${dial}`} className="dm-btn dm-btn-secondary dm-press">
          <PhoneIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "call")}
        </a>
      )}
      {stuck && <StuckSheet lang={lang} employerId={employer.id} message={stuck.message} help={stuck.help} wage={stuck.wage} autoOpen={check === "stuck"} />}
      {!platform && <HisaabButton employerId={employer.id} lang={lang} />}
      <EmployerSheet lang={lang} pack={pack}
        employer={{ id: employer.id, name: employer.name, aliases: employer.aliases, phone: employer.phone, site: employer.site }} />
      <Link href={`/log?employer=${encodeURIComponent(employer.id)}`} className="dm-btn dm-btn-quiet dm-press">
        <ListBulletsIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "seeInLog")}
      </Link>
    </div>
  );

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/employers" />
        <h1 className="title">{employer.name}</h1>
      </header>
      <main className="dm-home">
        <section className={!platform && owed === 0 ? "dm-card dm-card-paid" : "dm-card"} aria-labelledby="standing">
          {platform ? (
            <>
              <p id="standing"><Amt masked={MASK}><Money paise={balance.earnedPaise} className="figure-l" /></Amt> <span className="body dm-2">{t(lang, "earned")}</span></p>
              <p className="dm-tag">{t(lang, "daysSoFar", { count: balance.platformDays })}</p>
            </>
          ) : (
            <p id="standing">{owed === 0 ? <span className="title dm-paid"><Amt>{owedLine}</Amt></span> : (
              <><Amt masked={MASK}><Money paise={Math.abs(owed)} className="figure-l" /></Amt> <span className="body dm-2">{t(lang, owed > 0 ? "owed" : "moreThanOwed")}</span></>
            )}</p>
          )}
          {/* The bar fills from its start as the screen opens. */}
          {!platform && (balance.paidPaise > 0 || owed > 0) && (
            <div className="h-3 overflow-hidden rounded-full bg-sunken" role="img"
              aria-label={t(lang, "paidAndOwed", { paid: rupees(balance.paidPaise), owed: rupees(Math.max(owed, 0)) })}>
              <div className="dm-grow">
                <span className="bg-paid" style={{ flexGrow: balance.paidPaise }} />
                <span className="dm-hatch bg-gap-soft" style={{ flexGrow: Math.max(owed, 0) }} />
              </div>
            </div>
          )}
          <dl className="dm-fields">
            {!platform && (
              <div>
                <dt className="label dm-2">{t(lang, "paidLabel")}</dt>
                <dd className="body dm-strong"><Amt masked={MASK}><Money paise={balance.paidPaise} /></Amt></dd>
              </div>
            )}
            {!platform && days !== "" && (
              <div>
                <dt className="label dm-2">{t(lang, "daysLabel")}</dt>
                <dd className="body dm-strong">{days}</dd>
              </div>
            )}
            {!platform && balance.ratePaise !== null && (
              <div>
                <dt className="label dm-2">{t(lang, "rateLabel")}</dt>
                <dd className="body dm-strong"><Amt>{rupees(balance.ratePaise)}</Amt></dd>
              </div>
            )}
            {/* A platform's earnings arrive with its days, so "nothing received" there would read as unpaid work. */}
            {(!platform || last) && (
              <div>
                <dt className="label dm-2">{t(lang, "lastPaidLabel")}</dt>
                <dd className="body dm-strong">
                  <Amt>{lastLine}</Amt>
                </dd>
              </div>
            )}
            {employer.site && (
              <div>
                <dt className="label dm-2">{t(lang, "site")}</dt>
                <dd className="body">{employer.site}</dd>
              </div>
            )}
            {employer.aliases.length > 0 && (
              <div>
                <dt className="label dm-2">{t(lang, "otherNames")}</dt>
                <dd className="body">{employer.aliases.join(", ")}</dd>
              </div>
            )}
          </dl>
          {pending && pending.oldestWaiting && owed > 0 && (
            <StateTag lang={lang} state="unpaid" waitingDays={pending.oldestWaiting.waitingDays} />
          )}
          {hisaab && <HisaabStatus status={hisaab} lang={lang} />}
        </section>
        {pending && <PendingDays lang={lang} pending={pending} />}
        {mwState && !wage && (
          <section className="dm-card" aria-label={t(lang, "mwTitle")}>
            <SkillAsk employerId={employer.id} title={t(lang, "mwAskTitle")} note={t(lang, "mwAskNote")} failed={t(lang, "notSent")}
              levels={{ unskilled: skillLabel(lang, "unskilled"), semiskilled: skillLabel(lang, "semiskilled"), skilled: skillLabel(lang, "skilled") }} />
          </section>
        )}
        {wage && wageLines && (
          <section className="dm-card dm-stack" aria-labelledby="minwage">
            <h2 className="label dm-2" id="minwage">{t(lang, "mwTitle")}</h2>
            <p className="body">{wageLines.head}</p>
            {wageLines.rate && <p className="body dm-strong">{wageLines.rate}</p>}
            {wageLines.total && <p className="body">{wageLines.total}</p>}
            {wageLines.stale && <p className="dm-tag">{wageLines.stale}</p>}
            <div className="dm-chips">
              <a href={wage.order.orderUrl} target="_blank" rel="noopener noreferrer" className="dm-btn dm-btn-quiet dm-press">{t(lang, "mwSource")}</a>
              <Link href="/settings" className="dm-btn dm-btn-quiet dm-press">{t(lang, "mwChange")}</Link>
            </div>
          </section>
        )}
        {!platform && <CoworkersPanel employerId={employer.id} rows={coworkers} lang={lang} canAdd={coworkers.length < MAX_COWORKERS} />}
        {!platform && <VouchSection workerId={worker.id} lang={lang} employerId={employer.id} ask={{ record, names: coworkers.map((c) => c.name) }}
          open={check === "vouch" ? { who: typeof who === "string" ? who.slice(0, 60) : "" } : undefined} />}
        {settlement && check === "settlement" && (
          <SettlementCheck lang={lang} pack={pack} employer={{ id: employer.id, name: employer.name }}
            employers={record.employers.map((e) => ({ id: e.id, name: e.name }))} settlement={settlement} lastLine={lastLine} />
        )}
        {!platform && balance.periods.length > 0 ? (
          <Breakdown summary={t(lang, "howWorkedOut")} after={actions}>
            <h2 className="label dm-2" id="worked">{t(lang, "kind_work")}</h2>
            <ul className="dm-stack" aria-labelledby="worked">
              {workLines.map((line) => <li key={line} className="body"><Amt>{line}</Amt></li>)}
            </ul>
            {takenOff.length > 0 && (
              <>
                <h2 className="label dm-2 mbs-4" id="taken-off">{t(lang, "takenOff")}</h2>
                <ul className="dm-stack" aria-labelledby="taken-off">
                  {takenOff.map((line) => <li key={line} className="body"><Amt>{line}</Amt></li>)}
                </ul>
              </>
            )}
            <p className="body dm-strong mbs-4"><Amt>{owedLine}</Amt></p>
          </Breakdown>
        ) : actions}
      </main>
    </>
  );
}
