import { dateLabel, todayIST } from "@/lib/engine/dates";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import type { HisaabStatus as Status } from "@/lib/record/hisaab";

// Where the employer's answer to the newest weekly hisaab stands: waiting, confirmed on a date, or marked wrong with the
// note. The note is the employer's own words, shown as text.
export function HisaabStatus({ status, lang }: { status: Status; lang: Lang }) {
  if (status.status === "waiting") return <p className="dm-tag">{t(lang, "hisaabStatusWaiting")}</p>;
  const date = dateLabel(todayIST(new Date(status.at)), lang);
  const ok = status.status === "ok";
  return (
    <div className="dm-stack">
      <p className={ok ? "dm-tag dm-paid" : "dm-tag"}>{t(lang, ok ? "hisaabStatusOk" : "hisaabStatusWrong", { date })}</p>
      {status.note !== null && <p className="dm-tag" dir="auto">{t(lang, "hisaabStatusNote", { note: status.note })}</p>}
    </div>
  );
}
