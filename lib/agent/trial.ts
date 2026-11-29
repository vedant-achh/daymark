import { datesFrom } from "../engine/dates.ts";
import { datesOf, isPlainObject } from "../engine/validate.ts";

// The first-call check's conversation, from Task 1. `pnpm agent:trial` runs it against the synced agent.
export const TRIAL_M1 =
  "Sharma ji ke yahan Monday se Saturday kaam kiya, 700 roz. Nahi nahi, Saturday ko aadha din tha. Aur aaj 500 advance liya.";
// The read-back that matches M1's items: five full days and a half Saturday. Never Task 1's SAY, which has six full days.
export const TRIAL_SAY =
  "तेईस से सत्ताईस नवंबर तक शर्मा जी के यहाँ पाँच पूरे दिन और अट्ठाईस नवंबर को आधा दिन, सात सौ रुपये रोज़। आज शर्मा जी से पाँच सौ रुपये एडवांस मिला। लिख दूँ?";
// The same shape as Task 4's context line.
export const TRIAL_CONTEXT = "Context update: today is Saturday, 28 November 2026. A past Monday to Saturday with no date "
  + "means Monday 23 November to Saturday 28 November. Employers: Sharma ji (id e1, other names Sharma and Sharmaji, rate "
  + "₹700 a day). Waiting cards: none. Screen: home.";

export type TrialRun = { readback: boolean; parsed: boolean; oneCall: boolean; textFirst: boolean; firstTextMs: number };

const WEEK = datesFrom("2026-11-23", "2026-11-28").map((date) => `${date} ${date === "2026-11-28" ? "half" : "full"}`);
const AGENT_TEXT = new Set(["agent_response", "agent_response_correction", "agent_chat_response_part"]);
// Missing, null or blank, which is how the engine reads an absent `to` or `part`.
const blank = (value: unknown) => value === undefined || value === null || (typeof value === "string" && value.trim() === "");

// Whether the run's prepare_entry calls, merged, hold M1 and nothing else: the work days 23 to 28 November at ₹700 for
// e1, the 28th a half day and the rest full, and one ₹500 advance on the 28th. A `to` or `part` that is missing, null
// or blank is absent, as the engine reads it: one day, and a full one.
export function parsedRight(calls: Array<{ name: string; params: unknown }>): boolean {
  const days: string[] = [];
  let advances = 0;
  for (const call of calls) {
    if (call.name !== "prepare_entry") continue;
    if (!isPlainObject(call.params) || !Array.isArray(call.params.items)) return false;
    for (const item of call.params.items) {
      if (!isPlainObject(item) || item.employer_id !== "e1") return false;
      if (item.kind === "advance" && item.amount_rupees === 500 && item.date === "2026-11-28") {
        advances += 1;
        continue;
      }
      const part = blank(item.part) ? "full" : item.part;
      if (item.kind !== "work" || item.rate_rupees !== 700 || typeof item.date !== "string"
        || (!blank(item.to) && typeof item.to !== "string") || (part !== "full" && part !== "half")) return false;
      const span = datesOf({ date: item.date, to: item.to });
      if (span.length === 0) return false;
      days.push(...span.map((date) => `${date} ${part}`));
    }
  }
  return advances === 1 && days.sort().join() === WEEK.join();
}

// The most runs `pnpm agent:trial` makes, so a typo can't run hundreds of conversations against the live agent.
export const MAX_RUNS = 40;

// The run count from the command line: 20 when none is given, and null unless it is a whole number from 1 to MAX_RUNS.
export function runCount(arg: string | undefined): number | null {
  const runs = Number(arg ?? "20");
  return Number.isInteger(runs) && runs >= 1 && runs <= MAX_RUNS ? runs : null;
}

// True when the agent wrote any words before the turn's first tool call. Words after it, and blank parts, don't count.
export function textBeforeTool(events: Array<{ type: string; text?: string }>): boolean {
  const first = events.findIndex((event) => event.type === "client_tool_call");
  return first > 0 && events.slice(0, first).some((event) => AGENT_TEXT.has(event.type) && (event.text ?? "").trim() !== "");
}
