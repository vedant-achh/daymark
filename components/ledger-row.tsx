import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import { dateLabel, daysBetween, whenPhrase } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import { dayPay, type LogRow } from "@/lib/engine/projections";
import type { BaseBody, Employer, Lang } from "@/lib/engine/types";
import { dayPart, screenLang, t } from "@/lib/i18n";
import { Monogram } from "./employer-chip";

// Today, yesterday and the day before by name, older days by their date.
function dayWords(date: string, today: string, lang: Lang): string {
  const screen = screenLang(lang);
  const ago = daysBetween(date, today);
  const words = ago >= 0 && ago <= 2 ? whenPhrase(date, today, screen, false) : dateLabel(date, screen);
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function linesOf(body: BaseBody, employer: string, day: string, lang: Lang): { line: string; tag: string; paise?: number } {
  switch (body.kind) {
    case "work":
      // The day's pay as the balances count it, with any overtime on top.
      return { line: t(lang, "dayAndPart", { day, part: dayPart(lang, body) }), tag: employer, paise: dayPay(body) + (body.overtimePaise ?? 0) };
    case "platform_day":
      return { line: day, tag: employer, paise: body.earnedPaise };
    case "payment":
      return { line: t(lang, "receivedFrom", { employer }), tag: day, paise: body.amountPaise };
    case "advance":
      return { line: t(lang, "advanceFrom", { employer }), tag: day, paise: body.amountPaise };
    case "deduction":
      return { line: t(lang, "deductedBy", { employer }), tag: day, paise: body.amountPaise };
  }
}

// One entry in the record. A payment sits on paid with a plus sign; every other kind shows the employer's monogram.
export function LedgerRow({ row, employer, tint, today, lang }:
  { row: LogRow; employer: Employer; tint: number; today: string; lang: Lang }) {
  const { line, tag, paise } = linesOf(row.body, employer.name, dayWords(row.body.date, today, lang), lang);
  const paid = row.body.kind === "payment";
  return (
    <li className={paid ? "dm-lrow dm-lrow-paid" : "dm-lrow"}>
      {paid ? <HandCoinsIcon className="dm-i dm-i-28 dm-i-paid" weight="fill" aria-hidden /> : <Monogram name={employer.name} tint={tint} />}
      <div>
        <p className="body">{line}</p>
        <p className="dm-tag">{tag}</p>
      </div>
      <span className={paid ? "dm-amt dm-paid" : "dm-amt"}>{paise === undefined ? null : `${paid ? "+" : ""}${rupees(paise)}`}</span>
    </li>
  );
}
