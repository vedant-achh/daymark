import { ArrowBendDownRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowBendDownRight";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ClockCounterClockwise";
import { CoinsIcon } from "@phosphor-icons/react/dist/ssr/Coins";
import { HammerIcon } from "@phosphor-icons/react/dist/ssr/Hammer";
import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { MinusCircleIcon } from "@phosphor-icons/react/dist/ssr/MinusCircle";
import { MopedIcon } from "@phosphor-icons/react/dist/ssr/Moped";
import { XCircleIcon } from "@phosphor-icons/react/dist/ssr/XCircle";
import type { ComponentType } from "react";
import { dateLabel, daysBetween, whenPhrase } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import type { DayState } from "@/lib/engine/pending";
import { dayPay, type LogRow } from "@/lib/engine/projections";
import { type BaseBody, type Employer, LATE_AFTER_DAYS, type Lang } from "@/lib/engine/types";
import { dayPart, screenLang, t } from "@/lib/i18n";
import { Amt } from "./amount";
import { Monogram } from "./employer-chip";
import { EntryLink } from "./entry-sheet";
import { StateTag } from "./pending-money";
import { PhotoBadge } from "./photo-badge";

// Today, yesterday and the day before by name, older days by their date.
function dayWords(date: string, today: string, lang: Lang): string {
  const screen = screenLang(lang);
  const ago = daysBetween(date, today);
  const words = ago >= 0 && ago <= 2 ? whenPhrase(date, today, screen, false) : dateLabel(date, screen);
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// What a row says. With `day` it names the day; under a date header (the Log) it leaves the date out, since the header has it.
function linesOf(body: BaseBody, employer: string, day: string | null, lang: Lang): { line: string; tag: string; paise?: number } {
  switch (body.kind) {
    case "work": {
      // The day's pay as the balances count it, with any overtime on top.
      const paise = dayPay(body) + (body.overtimePaise ?? 0);
      return day === null ? { line: dayPart(lang, body), tag: employer, paise }
        : { line: t(lang, "dayAndPart", { day, part: dayPart(lang, body) }), tag: employer, paise };
    }
    case "platform_day":
      return { line: day ?? employer, tag: day === null ? "" : employer, paise: body.earnedPaise };
    case "payment":
      return { line: t(lang, "receivedFrom", { employer }), tag: day ?? "", paise: body.amountPaise };
    case "advance":
      return { line: t(lang, "advanceFrom", { employer }), tag: day ?? "", paise: body.amountPaise };
    case "deduction":
      return { line: t(lang, "deductedBy", { employer }), tag: day ?? "", paise: body.amountPaise };
  }
}

type Icon = ComponentType<{ className?: string; weight?: "bold" | "fill"; "aria-hidden"?: boolean }>;
const KIND_ICONS: Record<BaseBody["kind"], Icon> = { work: HammerIcon, platform_day: MopedIcon, payment: HandCoinsIcon, advance: CoinsIcon, deduction: MinusCircleIcon };

// How each kind shows its amount: work and platform days are what was earned and carry no sign; money that came in has a
// plus, and a deduction a minus. The sign and the leading icon say it, so colour is never the only difference.
const SIGN: Record<BaseBody["kind"], string> = { work: "", platform_day: "", payment: "+", advance: "+", deduction: "−" };

// A removed entry's reason as the Log shows it. Undo's own removal reads as Undo's toast does.
export const removedLine = (reason: string, lang: Lang) =>
  (reason === "undone" ? t(lang, "undone") : t(lang, "removedLabel", { reason }));

// What a Log row says beside its words: whether it was saved late, told to the agent, fixed or removed, each with an icon.
function labelsOf(row: LogRow, lang: Lang): Array<{ Icon: Icon; text: string }> {
  return [
    row.entry.lateByDays > LATE_AFTER_DAYS ? { Icon: ClockCounterClockwiseIcon, text: t(lang, "lateLabel") } : null,
    row.entry.source === "agent" ? { Icon: MicrophoneIcon, text: t(lang, "agentLabel") } : null,
    row.state === "fixed" ? { Icon: ArrowBendDownRightIcon, text: t(lang, "fixedLabel") } : null,
    row.state === "removed" ? { Icon: XCircleIcon, text: removedLine(row.removedReason ?? "", lang) } : null,
  ].filter((label) => label !== null);
}

// One entry in the record. Work has the employer's monogram; money has its own icon tile (a payment on paid, an advance,
// a deduction), so a glance down the list tells earnings from money in from money taken off. A fixed or removed entry has
// its amount struck through and says why. In the Log a row also names its kind, shows whether the day is paid, and links
// to its entry: a fixed one to the entry that fixed it.
export function LedgerRow({ row, employer, tint, today, lang, entry, photos, money, showDate = true }: {
  row: LogRow; employer: Employer; tint: number; today: string; lang: Lang; entry?: { seq: number; href: string };
  photos?: { mark: string; root: number }; // where this entry's photos are kept on this phone
  money?: { state: DayState; waitingDays: number }; // for a work day in effect: is it paid
  showDate?: boolean; // false under a date header, which already says it
}) {
  const { line, tag, paise } = linesOf(row.body, employer.name, showDate ? dayWords(row.body.date, today, lang) : null, lang);
  const { kind } = row.body;
  const paid = kind === "payment";
  const live = row.state === "in_effect";
  const className = ["dm-lrow", paid && "dm-lrow-paid", row.state === "removed" && "opacity-75"].filter(Boolean).join(" ");
  const Kind = KIND_ICONS[kind];
  const lead = paid ? <HandCoinsIcon className="dm-i dm-i-28 dm-i-paid" weight="fill" aria-hidden />
    : kind === "advance" || kind === "deduction" ? <Kind className="dm-i dm-i-28" weight="bold" aria-hidden />
      : <Monogram name={employer.name} tint={tint} />;
  const amount = paise === undefined ? null : `${SIGN[kind]}${rupees(paise)}`;
  const content = (
    <>
      {lead}
      <div>
        <p className={live ? "body" : "body dm-struck"}>{line}</p>
        {tag !== "" && <p className="dm-tag">{tag}</p>}
        {entry && (
          <p className="dm-tag dm-row-h flex-wrap gap-x-3 gap-y-0">
            <span className="dm-row-h gap-1">
              <Kind className="dm-i size-[18px]" weight="bold" aria-hidden />
              {t(lang, `kind_${kind}`)}
            </span>
            {live && money && kind === "work" && <StateTag lang={lang} state={money.state} waitingDays={money.waitingDays} />}
            {/* A worker's own removal reason can run long; the sheet shows it whole. */}
            {labelsOf(row, lang).map(({ Icon, text }) => (
              <span key={text} className="dm-row-h min-w-0 gap-1">
                <Icon className="dm-i size-[18px] shrink-0" weight="bold" aria-hidden />
                <span className="truncate">{text}</span>
              </span>
            ))}
            {photos && <PhotoBadge lang={lang} mark={photos.mark} root={photos.root} />}
          </p>
        )}
      </div>
      <span className={paid ? "dm-amt dm-paid" : live ? "dm-amt" : "dm-amt line-through opacity-60"}>
        {amount === null ? null : <Amt>{amount}</Amt>}
      </span>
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
