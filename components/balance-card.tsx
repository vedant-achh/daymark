import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import { rupees } from "@/lib/engine/money";
import type { Balance, DayMark } from "@/lib/engine/projections";
import type { Employer, Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import type { HisaabStatus as HisaabStatusValue } from "@/lib/record/hisaab";
import { SpeakerButton } from "./agent/speaker-button";
import { Amt } from "./amount";
import { DayStrip } from "./day-strip";
import { Monogram } from "./employer-chip";
import { HisaabStatus } from "./hisaab-status";
import { StateTag } from "./pending-money";

// An amount in figures with its word beside it, as in "₹3,700 बाकी".
function Figure({ paise, word }: { paise: number; word: string }) {
  return (
    <p>
      <span className="figure-l"><Amt>{rupees(paise)}</Amt></span> <span className="body dm-2">{word}</span>
    </p>
  );
}

// One employer: what they owe, or that the account is settled, and the last four weeks of days there. A platform shows
// what was earned there instead, because what's owed leaves earnings out.
// `say` is the line the speaker button reads, built in code from the same numbers. The page leaves it out when the reader
// turned read-aloud off in Settings.
export function BalanceCard({ employer, tint, balance, marks, today, lang, hisaab, say, waitingDays }:
  { employer: Employer; tint: number; balance: Balance; marks: DayMark[]; today: string; lang: Lang; hisaab?: HisaabStatusValue; say?: string;
    waitingDays?: number }) { // waitingDays: how long the oldest unpaid day has waited, when money is owed
  const id = `employer-${employer.id}`;
  const platform = employer.kind === "platform";
  const owed = balance.owedPaise;
  const settled = !platform && owed === 0;
  const received = balance.paidPaise + balance.advancePaise;
  const name = (
    <div className="dm-row-h">
      <Monogram name={employer.name} tint={tint} />
      <h2 className="title" id={id}>{employer.name}</h2>
    </div>
  );
  return (
    <article className={settled ? "dm-card dm-card-paid" : "dm-card"} aria-labelledby={id}>
      {settled || say ? (
        <div className="dm-between">
          {name}
          <div className="dm-row-h">
            {settled && <HandCoinsIcon className="dm-i dm-i-28 dm-i-paid" weight="fill" aria-hidden />}
            {say && <SpeakerButton text={say} lang={lang} ui={lang} />}
          </div>
        </div>
      ) : name}
      {platform ? (
        <>
          <Figure paise={balance.earnedPaise} word={t(lang, "earned")} />
          <p className="dm-tag">{t(lang, "daysSoFar", { count: balance.platformDays })}</p>
        </>
      ) : settled ? (
        <p className="body dm-paid dm-strong">{received > 0 ? <Amt>{t(lang, "settledReceived", { amount: rupees(received) })}</Amt> : t(lang, "settled")}</p>
      ) : owed > 0 ? (
        <Figure paise={owed} word={t(lang, "owed")} />
      ) : (
        <Figure paise={-owed} word={t(lang, "moreThanOwed")} />
      )}
      {owed > 0 && waitingDays !== undefined && <StateTag lang={lang} state="unpaid" waitingDays={waitingDays} />}
      <DayStrip marks={marks} today={today} lang={lang} span="weeks" />
      {hisaab && <HisaabStatus status={hisaab} lang={lang} />}
    </article>
  );
}
