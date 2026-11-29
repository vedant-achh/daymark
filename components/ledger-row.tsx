import { CoinsIcon } from "@phosphor-icons/react/dist/ssr/Coins";
import { HammerIcon } from "@phosphor-icons/react/dist/ssr/Hammer";
import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import { MinusCircleIcon } from "@phosphor-icons/react/dist/ssr/MinusCircle";
import { MopedIcon } from "@phosphor-icons/react/dist/ssr/Moped";
import { dateLabel, daysBetween, whenPhrase } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import { dayPay, type LogRow } from "@/lib/engine/projections";
import { type BaseBody, type Employer, LATE_AFTER_DAYS, type Lang } from "@/lib/engine/types";
import { dayPart, screenLang, t } from "@/lib/i18n";
import { Amt } from "./amount";
import { Monogram } from "./employer-chip";
import { EntryLink } from "./entry-sheet";
import { PhotoBadge } from "./photo-badge";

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

const KIND_ICONS = { work: HammerIcon, platform_day: MopedIcon, payment: HandCoinsIcon, advance: CoinsIcon, deduction: MinusCircleIcon };

// A removal's reason as the Log shows it. Undo's own removal reads as Undo's toast does.
export const removedLine = (reason: string, lang: Lang) =>
  (reason === "undone" ? t(lang, "undone") : t(lang, "removedLabel", { reason }));

// What a Log row says beside its words: its kind, and whether it was saved late, told to the agent, fixed or removed.
function labelsOf(row: LogRow, lang: Lang): string[] {
  return [
    row.entry.lateByDays > LATE_AFTER_DAYS ? t(lang, "lateLabel") : null,
    row.entry.source === "agent" ? t(lang, "agentLabel") : null,
    row.state === "fixed" ? t(lang, "fixedLabel") : null,
    row.state === "removed" ? removedLine(row.removedReason ?? "", lang) : null,
  ].filter((label) => label !== null);
}

// One entry in the record. A payment sits on paid with a plus sign; every other kind shows the employer's monogram.
// In the Log a row also names its kind and its labels, and links to its entry: a fixed one to the entry that fixed it.
export function LedgerRow({ row, employer, tint, today, lang, entry, photos }: {
  row: LogRow; employer: Employer; tint: number; today: string; lang: Lang; entry?: { seq: number; href: string };
  photos?: { mark: string; root: number }; // where this entry's photos are kept on this phone
}) {
  const { line, tag, paise } = linesOf(row.body, employer.name, dayWords(row.body.date, today, lang), lang);
  const paid = row.body.kind === "payment";
  const className = paid ? "dm-lrow dm-lrow-paid" : "dm-lrow";
  const Kind = KIND_ICONS[row.body.kind];
  const content = (
    <>
      {paid ? <HandCoinsIcon className="dm-i dm-i-28 dm-i-paid" weight="fill" aria-hidden /> : <Monogram name={employer.name} tint={tint} />}
      <div>
        <p className={row.state === "in_effect" ? "body" : "body dm-struck"}>{line}</p>
        <p className="dm-tag">{tag}</p>
        {entry && (
          <p className="dm-tag dm-row-h flex-wrap gap-y-0">
            <span className="dm-row-h gap-1">
              <Kind className="dm-i size-[18px]" weight="bold" aria-hidden />
              {t(lang, `kind_${row.body.kind}`)}
            </span>
            {/* A worker's own removal reason can run long; the sheet shows it whole. */}
            {labelsOf(row, lang).map((label) => <span key={label} className="min-w-0 truncate">{label}</span>)}
            {photos && <PhotoBadge lang={lang} mark={photos.mark} root={photos.root} />}
          </p>
        )}
      </div>
      <span className={paid ? "dm-amt dm-paid" : "dm-amt"}>{paise === undefined ? null : <Amt>{`${paid ? "+" : ""}${rupees(paise)}`}</Amt>}</span>
    </>
  );
  if (!entry) return <li className={className}>{content}</li>;
  return (
    <li>
      {/* Clear of the Log's sticky date when focus scrolls a row into view, and its focus ring drawn inside, since the
          list clips what lies outside it. */}
      <EntryLink seq={entry.seq} href={entry.href} className={`${className} dm-press scroll-mt-12 focus-visible:-outline-offset-2`}>
        {content}
      </EntryLink>
    </li>
  );
}
