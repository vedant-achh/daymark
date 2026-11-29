import type { ReactElement } from "react";
import { VouchAsk } from "@/components/vouch-ask";
import { getDb } from "@/lib/db/client";
import { dayMonth, workDays } from "@/lib/engine/vouch";
import type { Lang, RecordView } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { vouchRows } from "@/lib/record/vouch";
import { todayIST } from "@/lib/engine/dates";

// What co-workers have said about the worker's days, one line each: "रमेश ने 12 दिन की गवाही दी, 28 नवंबर". The employer
// screen passes its employer and a record to ask from; the board screen passes neither and sees them all. Read only.
// `open` shows the ask form already open, with that co-worker picked: the agent's ask_vouch sends it as ?check=vouch&who=.
export async function VouchSection({ workerId, lang, employerId, ask, open }:
  { workerId: string; lang: Lang; employerId?: string; ask?: { record: RecordView; names: string[] }; open?: { who: string } }): Promise<ReactElement | null> {
  const rows = (await vouchRows(await getDb(), workerId)).filter((r) => employerId === undefined || r.employerId === employerId);
  const days = ask && employerId ? workDays(ask.record, employerId) : [];
  if (rows.length === 0 && days.length === 0) return null;
  // Ask about the last 90 days worked by default, which is what the board counts.
  const recent = days.slice(-90);
  return (
    <section className="dm-card dm-stack" aria-labelledby="vouch-h">
      <h2 className="label dm-2" id="vouch-h">{t(lang, "vouchHeading")}</h2>
      {rows.length > 0 && (
        <ul className="dm-stack">
          {rows.map((row, i) => {
            const { answer } = row;
            const date = answer ? dayMonth(todayIST(new Date(answer.at)), lang) : "";
            return (
              <li key={i} className="dm-stack">
                <p className={answer?.verdict === "yes" ? "body dm-strong dm-paid" : "body"}>
                  {answer === null ? t(lang, "vouchWorkerWaiting", { name: row.asked, count: row.count })
                    : t(lang, answer.verdict === "yes" ? "vouchWorkerYes" : "vouchWorkerNo", { name: answer.name, count: row.count, date })}
                </p>
                {answer?.last4 && <p className="dm-tag">{t(lang, "vouchWorkerPhone", { last4: answer.last4 })}</p>}
                {employerId === undefined && <p className="dm-tag">{row.employerName}</p>}
              </li>
            );
          })}
        </ul>
      )}
      {ask && employerId && recent.length > 0 && (
        <VouchAsk key={open === undefined ? "ask" : `ask-${open.who}`} start={open} employerId={employerId} lang={lang} names={ask.names}
          range={{ from: recent[0] ?? "", to: recent.at(-1) ?? "", min: days[0] ?? "", max: days.at(-1) ?? "" }} />
      )}
    </section>
  );
}
