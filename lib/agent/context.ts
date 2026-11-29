import { demoWeek, dateLabel, todayIST } from "../engine/dates.ts";
import { rupees } from "../engine/money.ts";
import type { Employer, Lang, RecordView } from "../engine/types.ts";

// en-IN puts a comma after the weekday; the sentence the agent is given has none.
const english = (date: string) => dateLabel(date, "en").replace(",", "");
const LANGUAGE = { hi: "Hindi", en: "English", ta: "Tamil" } as const;

// The latest rate saved for an employer, from its work entries.
function rateOf(view: RecordView, employer: Employer): string {
  for (const { body } of [...view.entries].reverse()) {
    if (body.kind === "work" && body.employerId === employer.id) return rupees(body.ratePaise);
  }
  return "none yet";
}

// §7.5's start-of-conversation update. Names and rates only: no phone number and no site. Dates are given in full so the
// model never works one out.
export function contextLine(view: RecordView & { openCards?: readonly { id: string }[] }, screen: string, now: Date,
  lang: Lang): string {
  const today = todayIST(now);
  const week = demoWeek(today);
  const employers = view.employers.map((e) =>
    `${e.name}${e.aliases.length > 0 ? ` (also: ${e.aliases.join(", ")})` : ""}, rate ${rateOf(view, e)}`).join("; ");
  const waiting = view.openCards?.length ? view.openCards.map((c) => c.id).join(", ") : "none";
  const { worker } = view;
  return [
    "Context update:",
    `Worker ${worker.name}, pack ${worker.pack}, state ${worker.state}, speaks ${LANGUAGE[lang]}.`,
    `Employers: ${employers || "none yet"}.`,
    `Today is ${english(today)} ${today.slice(0, 4)}.`,
    `A past Monday to Saturday with no date means ${english(week.monday)} to ${english(week.saturday)}.`,
    `Waiting cards: ${waiting}.`,
    `screen: ${screen}.`,
  ].join(" ");
}

