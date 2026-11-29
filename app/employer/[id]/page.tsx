import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import { ListBulletsIcon } from "@phosphor-icons/react/dist/ssr/ListBullets";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr/Phone";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { Breakdown } from "@/components/breakdown";
import { EmployerSheet, HandEntryButton } from "@/components/employer-sheet";
import { Money } from "@/components/figures";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { dateLabel } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import { balances, type RatePeriod } from "@/lib/engine/projections";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { readRecord } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";

// A rate period's days, as in "23 पूरे दिन, 1 आधा दिन".
const daysOf = (lang: Lang, { fullDays, halfDays }: Pick<RatePeriod, "fullDays" | "halfDays">) =>
  [fullDays > 0 && t(lang, "fullDays", { count: fullDays }), halfDays > 0 && t(lang, "halfDays", { count: halfDays })]
    .filter(Boolean).join(", ");

// One employer: what they owe, what was paid, the days, the rate and the last payment, and how the owed figure was
// worked out. A platform shows what was earned there and the days instead.
export default async function EmployerScreen({ params }: PageProps<"/employer/[id]">): Promise<ReactElement> {
  await connection();
  const [{ id }, db] = await Promise.all([params, getDb()]);
  const worker = await currentWorker(db);
  const record = await readRecord(db, worker.id);
  const { lang, pack } = worker;
  // The worker's own employers only, so another worker's id is not found.
  const employer = record.employers.find((e) => e.id === id);
  const balance = balances(record).byEmployer.find((b) => b.employerId === id);
  if (!employer || !balance) notFound();
  const platform = employer.kind === "platform";
  const owed = balance.owedPaise;
  const owedLine = owed === 0 ? t(lang, "settled")
    : owed > 0 ? `${rupees(owed)} ${t(lang, "owed")}` : `${rupees(-owed)} ${t(lang, "moreThanOwed")}`;
  const takenOff = [
    balance.paidPaise > 0 && t(lang, "paidLine", { amount: rupees(balance.paidPaise) }),
    balance.advancePaise > 0 && t(lang, "advanceLine", { amount: rupees(balance.advancePaise) }),
    balance.deductionPaise > 0 && t(lang, "deductionLine", { amount: rupees(balance.deductionPaise) }),
  ].filter((line): line is string => typeof line === "string");
  const last = balance.lastPayment;
  // A tel: link takes digits and + only.
  const dial = employer.phone?.replace(/[^\d+]/g, "") ?? "";
  const days = daysOf(lang, balance);
  const actions = (
    <div className="dm-chips">
      <HandEntryButton name="employer-pay" label={t(lang, "recordPayment")} worker={{ lang, pack }}
        icon={<HandCoinsIcon className="dm-i" weight="bold" aria-hidden />}
        employers={record.employers.map((e) => ({ id: e.id, name: e.name }))} preset={{ kind: "payment", employerId: employer.id }} />
      {/\d/.test(dial) && (
        <a href={`tel:${dial}`} className="dm-btn dm-btn-secondary dm-press">
          <PhoneIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "call")}
        </a>
      )}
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
              <p id="standing"><Money paise={balance.earnedPaise} className="figure-l" /> <span className="body dm-2">{t(lang, "earned")}</span></p>
              <p className="dm-tag">{t(lang, "daysSoFar", { count: balance.platformDays })}</p>
            </>
          ) : (
            <p id="standing">{owed === 0 ? <span className="title dm-paid">{owedLine}</span> : (
              <><Money paise={Math.abs(owed)} className="figure-l" /> <span className="body dm-2">{t(lang, owed > 0 ? "owed" : "moreThanOwed")}</span></>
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
                <dd className="body dm-strong"><Money paise={balance.paidPaise} /></dd>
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
                <dd className="body dm-strong">{rupees(balance.ratePaise)}</dd>
              </div>
            )}
            {/* A platform's earnings arrive with its days, so "nothing received" there would read as unpaid work. */}
            {(!platform || last) && (
              <div>
                <dt className="label dm-2">{t(lang, "lastPaidLabel")}</dt>
                <dd className="body dm-strong">
                  {last ? t(lang, "lastPaidValue", { amount: rupees(last.amountPaise), date: dateLabel(last.date, lang) }) : t(lang, "nothingPaid")}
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
        </section>
        {!platform && balance.periods.length > 0 ? (
          <Breakdown summary={t(lang, "howWorkedOut")} after={actions}>
            <h2 className="label dm-2" id="worked">{t(lang, "kind_work")}</h2>
            <ul className="dm-stack" aria-labelledby="worked">
              {balance.periods.map((period) => (
                <li key={period.from} className="body">
                  {t(lang, "periodLine", { days: daysOf(lang, period), rate: rupees(period.ratePaise), amount: rupees(period.paise) })}
                </li>
              ))}
              {balance.overtimePaise > 0 && <li className="body">{t(lang, "overtimeLine", { amount: rupees(balance.overtimePaise) })}</li>}
            </ul>
            {takenOff.length > 0 && (
              <>
                <h2 className="label dm-2 mbs-4" id="taken-off">{t(lang, "takenOff")}</h2>
                <ul className="dm-stack" aria-labelledby="taken-off">
                  {takenOff.map((line) => <li key={line} className="body">{line}</li>)}
                </ul>
              </>
            )}
            <p className="body dm-strong mbs-4">{owedLine}</p>
          </Breakdown>
        ) : actions}
      </main>
    </>
  );
}
