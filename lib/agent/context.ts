import { demoWeek, dateLabel, todayIST } from "../engine/dates.ts";
import { languageOf } from "../engine/languages.ts";
import { rupees } from "../engine/money.ts";
import { inEffect } from "../engine/projections.ts";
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
  const employers = view.employers.map((e) =>
    `${e.name}${e.aliases.length > 0 ? ` (also: ${e.aliases.join(", ")})` : ""}, rate ${rateOf(view, e)}, id ${e.id}`).join("; ");
  const waiting = view.openCards?.length ? view.openCards.map((c) => c.id).join(", ") : "none";
  const { worker } = view;
  return [
    "Context update:",
    `Worker ${worker.name}, pack ${worker.pack}, state ${worker.state}, speaks ${languageOf(lang)?.english ?? lang}.`,
    `Employers: ${employers || "none yet"}.`,
    `Today is ${english(today)} ${today.slice(0, 4)}.`,
    `A past Monday to Saturday with no date means ${english(week.monday)} to ${english(week.saturday)}.`,
    `Waiting cards: ${waiting}.`,
    `screen: ${screen}.`,
  ].join(" ");
}


