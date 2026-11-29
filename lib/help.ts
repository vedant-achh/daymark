import type { Worker } from "./engine/types.ts";
import { type MessageKey, t } from "./i18n.ts";

export type HelpTopic = "wages" | "board" | "eshram" | "distress" | "general";

export type HelpRow = {
  id: string; name: string;
  dial: string | null; web: string | null; // a row has one or both
  shown: string; // what the card prints: the number as people write it, or the site
  hours: MessageKey | null; does: MessageKey; topics: HelpTopic[];
  states: string[] | "all";
};

// Every number comes from docs/research/domain-rules.md section 8, and each row names its line there. Nothing else is added.
export const HELP: readonly HelpRow[] = [
  // line 227
  { id: "nalsa", name: "NALSA", dial: "15100", web: null, shown: "15100", hours: null, does: "helpDoesNalsa",
    topics: ["wages", "general"], states: "all" },
  // line 232
  { id: "labourline", name: "India Labourline", dial: "18008339020", web: null, shown: "1800-833-9020", hours: null,
    does: "helpDoesLabourline", topics: ["wages", "general"], states: "all" },
  // line 228
  { id: "eshram", name: "e-Shram", dial: "14434", web: null, shown: "14434", hours: null, does: "helpDoesEshram",
    topics: ["eshram", "board"], states: "all" },
  { id: "eshram-toll", name: "e-Shram", dial: "18008896811", web: null, shown: "1800-889-6811", hours: "helpHoursDay",
    does: "helpDoesEshram", topics: ["eshram", "board"], states: "all" },
  // line 236
  { id: "telemanas", name: "Tele-MANAS", dial: "14416", web: null, shown: "14416", hours: null, does: "helpDoesTelemanas",
    topics: ["distress", "general"], states: "all" },
  { id: "telemanas-toll", name: "Tele-MANAS", dial: "18008914416", web: null, shown: "1800-89-14416", hours: null,
    does: "helpDoesTelemanas", topics: ["distress", "general"], states: "all" },
  // line 229
  { id: "dl-labour", name: "दिल्ली श्रम विभाग", dial: "155214", web: null, shown: "155214", hours: null,
    does: "helpDoesState", topics: ["wages"], states: ["DL"] },
  // line 230
  { id: "ka-labour", name: "Karnataka labour helpline", dial: "155214", web: null, shown: "155214", hours: "helpHoursAllDay",
    does: "helpDoesState", topics: ["wages"], states: ["KA"] },
  // line 231
  { id: "rj-labourline", name: "Rajasthan Labour Line", dial: "18001800999", web: null, shown: "1800-1800-999", hours: null,
    does: "helpDoesState", topics: ["wages"], states: ["RJ"] },
  // line 234
  { id: "rj-bocw", name: "Rajasthan BOCW support", dial: "01412222961", web: null, shown: "0141-2222961", hours: null,
    does: "helpDoesBocw", topics: ["board"], states: ["RJ"] },
  // line 235
  { id: "samadhan", name: "SAMADHAN", dial: null, web: "https://samadhan.labour.gov.in", shown: "samadhan.labour.gov.in",
    hours: null, does: "helpDoesSamadhan", topics: ["wages"], states: "all" },
];

const ownsState = (row: HelpRow, state: string): boolean => row.states !== "all" && row.states.includes(state);

// Work for railways, mines, ports, a central company or their contractor is in the central sphere, and SAMADHAN is the
// central number (domain-rules.md section 8 and line 261). A row that belongs to one state is a state body's. The rest
// serve both.
export type Sphere = "central" | "state";
export const sphereOf = (row: HelpRow): Sphere | null => (row.id === "samadhan" ? "central" : row.states !== "all" ? "state" : null);

// The state's rows that apply, then the national ones. With a topic, the rows for it come first, and the rest follow, so
// Tele-MANAS and every other number stay one scroll away. With a sphere, that sphere's own rows go before all of them.
// A state with no row in section 8 gets the national rows only.
export function helpFor(state: string, topic: HelpTopic | null, sphere: Sphere | null = null): HelpRow[] {
  const rank = (row: HelpRow): number => (topic !== null && row.topics.includes(topic) ? 0 : 2) + (ownsState(row, state) ? 0 : 1)
    - (sphere !== null && sphereOf(row) === sphere ? 4 : 0);
  return HELP.filter((row) => row.states === "all" || ownsState(row, state))
    .map((row, index) => ({ row, index }))
    .sort((a, b) => rank(a.row) - rank(b.row) || a.index - b.index)
    .map(({ row }) => row);
}

// "tel:" plus the digits and a leading +, from a number written with spaces or hyphens. Anything else throws, so a
// scheme such as "javascript:" can never reach an href.
export function telHref(dial: string): string {
  if (!/^\+?[\d\s-]+$/.test(dial) || !/\d/.test(dial)) throw new Error(`telHref: not a phone number: ${JSON.stringify(dial)}`);
  return `tel:${dial.replace(/[^\d+]/g, "")}`;
}

// What the agent says when someone asks for help, and the numbers it can offer as taps, each labelled with its name and
// the number as printed. A row with no number, such as SAMADHAN, has nothing to tap and is left out.
export function helpHook(worker: Pick<Worker, "state">, topic: HelpTopic | null, lang: Worker["lang"]):
  { say: string; numbers: Array<{ id: string; label: string }> } {
  return {
    say: t(lang, topic === "distress" ? "helpSayDistress" : "helpSay"),
    numbers: helpFor(worker.state, topic).filter((row) => row.dial !== null)
      .map((row) => ({ id: row.id, label: `${row.name} ${row.shown}` })),
  };
}
