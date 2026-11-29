import Link from "next/link";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { Monogram } from "@/components/employer-chip";
import { EmployerSheet } from "@/components/employer-sheet";
import { BackButton, Pending } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { countsPlatformDays } from "@/lib/engine/board";
import { dateLabel } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import { type Balance, orderedBalances } from "@/lib/engine/projections";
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

// The worker's employers, in Home's order, each with their other names, phone, site, what they owe and the last
// payment, under the total all of them owe.
// `?add=<name>` (the agent's prepare_employer sends it) opens the add sheet with the name filled; the sheet drops the param.
// The name is trimmed and cut to 60 characters.
export default async function Employers({ searchParams }: { searchParams: Promise<{ add?: string | string[] }> }): Promise<ReactElement> {
  await connection();
  const { add } = await searchParams;
  const addName = add === undefined ? undefined : [...(Array.isArray(add) ? add[0] ?? "" : add).trim()].slice(0, 60).join("");
  const db = await getDb();
  const worker = await currentWorker(db);
  const record = await readRecord(db, worker.id);
  const { lang, pack } = worker;
  const title = t(lang, "employers", { noun: packs[pack].employerNoun[screenLang(lang)] });
  // Tints follow the order employers were added, as on Home, so each keeps its colour whatever the list's order.
  const employers = new Map(record.employers.map((employer, i) => [employer.id, { employer, tint: (i % 6) + 1 }]));
  const rows = orderedBalances(record).map((balance) => {
    const found = employers.get(balance.employerId);
    if (!found) throw new Error(`Employers: a balance names employer ${balance.employerId}, which the worker doesn't have`);
    return { ...found, balance };
  });
  const sum = (paise: number[]) => paise.reduce((a, b) => a + b, 0);
  const totalOwed = sum(rows.filter(({ employer }) => employer.kind !== "platform").map(({ balance }) => balance.owedPaise));
  const total = countsPlatformDays(pack)
    ? t(lang, "totalEarned", { amount: rupees(sum(rows.map(({ balance }) => balance.earnedPaise))) })
    : totalOwed === 0 ? t(lang, "settled")
    : totalOwed > 0 ? t(lang, "totalOwed", { amount: rupees(totalOwed) }) : t(lang, "totalOver", { amount: rupees(-totalOwed) });

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title" id="employers-title">{title}</h1>
      </header>
      <main className="dm-home">
        {rows.length === 0 ? (
          <p className="body dm-2">{t(lang, "firstEmployer", { noun: packs[pack].employerNoun[screenLang(lang)] })}</p>
        ) : (
          <>
            <p className="figure-l">{total}</p>
            <ul className="dm-list" aria-labelledby="employers-title">
              {rows.map(({ employer, tint, balance }) => {
                // Every line wraps, so a long name, phone or date never ends in an ellipsis on a narrow phone.
                const lines = [
                  employer.aliases.length > 0 && t(lang, "alsoCalled", { names: employer.aliases.join(", ") }),
                  employer.phone,
                  employer.site,
                  balance.lastPayment && t(lang, "lastPaid",
                    { amount: rupees(balance.lastPayment.amountPaise), date: dateLabel(balance.lastPayment.date, lang) }),
                ].filter((line): line is string => typeof line === "string" && line !== "");
                const settled = employer.kind !== "platform" && balance.owedPaise === 0;
                return (
                  <li key={employer.id}>
                    <Link href={`/employer/${employer.id}`} className={settled ? "dm-lrow dm-lrow-paid dm-press" : "dm-lrow dm-press"}>
                      <Pending />
                      <Monogram name={employer.name} tint={tint} />
                      <div>
                        <p className="body dm-strong">{employer.name}</p>
                        {lines.map((line) => <p key={line} className="dm-tag whitespace-normal text-pretty">{line}</p>)}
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
          <EmployerSheet lang={lang} pack={pack} addName={addName} />
        </div>
      </main>
    </>
  );
}
