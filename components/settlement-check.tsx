import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import Link from "next/link";
import type { ReactElement } from "react";
import { HandEntryButton } from "@/components/employer-sheet";
import { Money } from "@/components/figures";
import { todayIST } from "@/lib/engine/dates";
import type { Employer, Lang, PackId } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

type Settlement = { owedPaise: number; days: string[] };

// Rupees as hand entry's amount field takes them: whole when whole, else with two decimals.
const rupeesText = (paise: number): string => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2));

// The settlement check on an employer's screen: the gap, the days with no payment against them and the last payment.
// पेमेंट लिखें opens hand entry with a payment of the gap filled in, and the worker checks the card as for any entry.
export function SettlementCheck({ lang, pack, employer, employers, settlement, lastLine }: {
  lang: Lang; pack: PackId; employer: Pick<Employer, "id" | "name">; employers: Array<Pick<Employer, "id" | "name">>;
  settlement: Settlement; lastLine: string;
}): ReactElement {
  return (
    <section className="dm-card" aria-labelledby="settlement-title">
      <h2 className="title" id="settlement-title">{t(lang, "agentSettlementTitle")}</h2>
      <p><Money paise={settlement.owedPaise} className="figure-l" /> <span className="body dm-2">{t(lang, "owed")}</span></p>
      <dl className="dm-fields">
        <div>
          <dt className="label dm-2">{t(lang, "agentSettlementDays")}</dt>
          <dd className="body dm-strong">{settlement.days.join(", ")}</dd>
        </div>
        <div>
          <dt className="label dm-2">{t(lang, "lastPaidLabel")}</dt>
          <dd className="body dm-strong">{lastLine}</dd>
        </div>
      </dl>
      <div className="dm-chips">
        <HandEntryButton name="settlement-pay" label={t(lang, "recordPayment")} worker={{ lang, pack }} employers={employers}
          icon={<HandCoinsIcon className="dm-i" weight="bold" aria-hidden />}
          preset={{ kind: "payment", employerId: employer.id,
            item: { kind: "payment", employer: { id: employer.id }, date: todayIST(new Date()), amount: rupeesText(settlement.owedPaise) } }} />
        <Link href={`/employer/${encodeURIComponent(employer.id)}`} replace className="dm-btn dm-btn-quiet dm-press">
          {t(lang, "agentSettlementClose")}
        </Link>
      </div>
    </section>
  );
}
