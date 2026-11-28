import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import Link from "next/link";
import { connection } from "next/server";
import { Monogram } from "@/components/employer-chip";
import { EmployerSheet } from "@/components/employer-sheet";
import { getDb } from "@/lib/db/client";
import { dateLabel } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import { type Balance, balances } from "@/lib/engine/projections";
import type { Employer, Lang } from "@/lib/engine/types";
import { screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { readRecord } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";

// What an employer's row says on its end: what they owe, that the account is settled, or what a platform paid.
function standing(lang: Lang, employer: Employer, balance: Balance): string {
  if (employer.kind === "platform") return `${rupees(balance.earnedPaise)} ${t(lang, "earned")}`;
  const owed = balance.owedPaise;
  if (owed === 0) return t(lang, "settled");
  return owed > 0 ? `${rupees(owed)} ${t(lang, "owed")}` : `${rupees(-owed)} ${t(lang, "moreThanOwed")}`;
}

// The worker's employers, each with their other names, phone, site, what they owe and the last payment, under the
// total all of them owe.
export default async function Employers() {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const record = await readRecord(db, worker.id);
  const { lang, pack } = worker;
  const title = t(lang, "employers", { noun: packs[pack].employerNoun[screenLang(lang)] });
  const { byEmployer } = balances(record);
  const balanceOf = (id: string) => {
    const found = byEmployer.find((b) => b.employerId === id);
    if (!found) throw new Error(`Employers: no balance for employer ${id}`);
    return found;
  };
  const sum = (paise: number[]) => paise.reduce((a, b) => a + b, 0);
  const owing = record.employers.filter((e) => e.kind !== "platform").map((e) => balanceOf(e.id).owedPaise);
  const totalOwed = sum(owing);
  const total = packs[pack].counter === "aggregator_days"
    ? t(lang, "totalEarned", { amount: rupees(sum(record.employers.map((e) => balanceOf(e.id).earnedPaise))) })
    : totalOwed === 0 ? t(lang, "settled")
    : totalOwed > 0 ? t(lang, "totalOwed", { amount: rupees(totalOwed) }) : t(lang, "totalOver", { amount: rupees(-totalOwed) });

  return (
    <>
      <header className="dm-row-h">
        <Link href="/" className="dm-btn dm-btn-quiet dm-press" aria-label={t(lang, "back")}>
          <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
        </Link>
        <h1 className="title" id="employers-title">{title}</h1>
      </header>
      <main className="dm-home">
        {record.employers.length === 0 ? (
          <p className="body dm-2">{t(lang, "firstEmployer", { noun: packs[pack].employerNoun[screenLang(lang)] })}</p>
        ) : (
          <>
            <p className="figure-l">{total}</p>
            <ul className="dm-list" aria-labelledby="employers-title">
              {record.employers.map((employer, i) => {
                const balance = balanceOf(employer.id);
                const about = [
                  employer.aliases.length > 0 && t(lang, "alsoCalled", { names: employer.aliases.join(", ") }),
                  employer.phone,
                  employer.site,
                ].filter((line): line is string => typeof line === "string" && line !== "");
                const lastPaid = balance.lastPayment && t(lang, "lastPaid",
                  { amount: rupees(balance.lastPayment.amountPaise), date: dateLabel(balance.lastPayment.date, lang) });
                const settled = employer.kind !== "platform" && balance.owedPaise === 0;
                return (
                  <li key={employer.id}>
                    <Link href={`/employer/${employer.id}`} className={settled ? "dm-lrow dm-lrow-paid dm-press" : "dm-lrow dm-press"}>
                      <Monogram name={employer.name} tint={(i % 6) + 1} />
                      <div>
                        <p className="body dm-strong">{employer.name}</p>
                        {about.map((line) => <p key={line} className="dm-tag">{line}</p>)}
                        {/* The row's tags cut off at one line, but the payment's date comes last, so this one wraps. */}
                        {lastPaid && <p className="dm-tag whitespace-normal text-pretty">{lastPaid}</p>}
                      </div>
                      <span className="dm-amt">{standing(lang, employer, balance)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <div className="dm-self-start">
          <EmployerSheet lang={lang} pack={pack} />
        </div>
      </main>
    </>
  );
}
