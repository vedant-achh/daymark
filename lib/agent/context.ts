import { addDays, demoWeek, dateLabel, todayIST } from "../engine/dates.ts";
import { languageOf } from "../engine/languages.ts";
import { rupees } from "../engine/money.ts";
import { balances, boardDays, inEffect } from "../engine/projections.ts";
import type { Employer, Lang, RecordView } from "../engine/types.ts";

// en-IN puts a comma after the weekday; the sentence the agent is given has none.
const english = (date: string) => dateLabel(date, "en").replace(",", "");

// The latest rate in effect for an employer: corrected days count at their corrected rate, removed days not at all.
function rateOf(view: RecordView, employer: Employer): string {
  const days = inEffect(view.entries).filter((x) => x.body.kind === "work" && x.body.employerId === employer.id);
  const latest = days.reduce<(typeof days)[number] | undefined>((a, b) => (a === undefined || b.seq > a.seq ? b : a), undefined);
  return latest?.body.kind === "work" ? rupees(latest.body.ratePaise) : "none yet";
}
// §7.5's start-of-conversation update. Names, rates and ids (prepare_entry takes the id from here), no phone number and no site. Dates are given in full so the
// model never works one out.
export function contextLine(view: RecordView & { openCards?: readonly { id: string }[] }, screen: string, now: Date,
  lang: Lang): string {
  const today = todayIST(now);
  const week = demoWeek(today);
  // The last seven days, so a bare weekday name (सोमवार) is looked up and never worked out.
  const recent = [1, 2, 3, 4, 5, 6, 7].map((n) => `${english(addDays(today, -n)).split(" ")[0]} ${addDays(today, -n)}`).join(", ");
  const live = inEffect(view.entries);
  const owed = new Map(balances(view).byEmployer.map((b) => [b.employerId, b.owedPaise]));
  const lastDay = (id: string) => live.filter((x) => x.body.employerId === id)
    .reduce((latest, x) => (x.body.date > latest ? x.body.date : latest), "");
  const employers = view.employers.map((e) =>
    `${e.name}${e.aliases.length > 0 ? ` (also: ${e.aliases.join(", ")})` : ""}, rate ${rateOf(view, e)}, id ${e.id}, `
    + `owed ${rupees(Math.max(owed.get(e.id) ?? 0, 0))}, last entry ${lastDay(e.id) || "none"}`).join("; ");
  const nameOf = new Map(view.employers.map((e) => [e.id, e.name]));
  const last = live.toSorted((a, b) => b.seq - a.seq).slice(0, 5).map(({ body }) => {
    const what = body.kind === "work" ? `${body.part} day at ${rupees(body.ratePaise)}`
      : body.kind === "platform_day" ? "app day" : `${body.kind} ${rupees(body.amountPaise)}`;
    return `${body.date} ${nameOf.get(body.employerId) ?? body.employerId} ${what}`;
  });
  // The system prompt carries no clock so it stays cached (§7.5); this line is a per-conversation update, so the time
  // of the conversation's start is safe here. It's a start time and the worker may talk for a while.
  const hm = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(now);
  const hour = Number(hm.slice(0, 2));
  const part = hour < 5 ? "night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
  const board = view.worker.pack === "construction" ? ` Board days in the last 12 months: ${boardDays(view, today).count}.` : "";
  const waiting = view.openCards?.length ? view.openCards.map((c) => c.id).join(", ") : "none";
  const { worker } = view;
  return [
    "Context update:",
    `Worker ${worker.name}, pack ${worker.pack}, state ${worker.state}, speaks ${languageOf(lang)?.english ?? lang}.`,
    `Employers: ${employers || "none yet"}.`,
    `Today is ${english(today)} ${today.slice(0, 4)}, ${today}, ${hm} IST (${part}) when this conversation started.`,
    `Yesterday (कल) was ${addDays(today, -1)} and the day before (परसों) was ${addDays(today, -2)}. The latest past `
      + `weekdays: ${recent}.`,
    `A past Monday to Saturday with no date means ${english(week.monday)} to ${english(week.saturday)}.`,
    `Last entries, newest first: ${last.join("; ") || "none"}.${board}`,
    `Waiting cards: ${waiting}.`,
    `screen: ${screen}.`,
  ].join(" ");
}


