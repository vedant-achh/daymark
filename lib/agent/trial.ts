import { datesFrom } from "../engine/dates.ts";
import { isPlainObject } from "../engine/validate.ts";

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

// Whether the run's prepare_entry calls, merged, hold M1 and nothing else: the work days 23 to 28 November at ₹700 for
// e1, the 28th a half day and the rest full (a missing part is full), and one ₹500 advance on the 28th.
export function parsedRight(calls: Array<{ name: string; params: unknown }>): boolean {
  const days: string[] = [];
  let advances = 0;
  for (const call of calls) {
    if (call.name !== "prepare_entry") continue;
    if (!isPlainObject(call.params) || !Array.isArray(call.params.items)) return false;
    for (const item of call.params.items) {
      if (!isPlainObject(item) || item.employer_id !== "e1") return false;
      if (item.kind === "advance" && item.amount === 500 && item.date === "2026-11-28") {
        advances += 1;
        continue;
      }
      const to = item.to ?? item.date;
      const part = item.part ?? "full";
      if (item.kind !== "work" || item.rate !== 700 || typeof item.date !== "string" || typeof to !== "string"
        || (part !== "full" && part !== "half")) return false;
      const span = datesFrom(item.date, to);
      if (span.length === 0) return false;
      days.push(...span.map((date) => `${date} ${part}`));
    }
  }
  return advances === 1 && days.sort().join() === WEEK.join();
}

// True when the agent wrote any words before the turn's first tool call. Words after it, and blank parts, don't count.
export function textBeforeTool(events: Array<{ type: string; text?: string }>): boolean {
  const first = events.findIndex((event) => event.type === "client_tool_call");
  return first > 0 && events.slice(0, first).some((event) => AGENT_TEXT.has(event.type) && (event.text ?? "").trim() !== "");
}
