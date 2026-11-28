import { digitsIn, normalize } from "./text.ts";
import { isPlainObject } from "./validate.ts";

export const VERDICTS = ["yes", "change", "no", "unclear", "other"] as const;
export type Verdict = (typeof VERDICTS)[number];
export type AnswerCall = { cardId: string; verdict: Verdict; quote: string; numbers: number[] };
export type Heard = { text: string; at: number }; // the worker's own words from the SDK, ms since epoch
// The agent's report of the worker's answer to the open card, with the words the worker said once it opened.
export type Answer = { call: AnswerCall; heard: Heard[] };
export type OpenCard = { id: string; say: string; numbers: number[]; openedAt: number };
export type AnswerWhy = "not_yes" | "wrong_card" | "no_quote" | "quote_not_heard" | "echo" | "number_mismatch";

const isVerdict = (value: unknown): value is Verdict => VERDICTS.some((verdict) => verdict === value);
const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
// A word the worker said and when: a finite time in ms since the epoch, from 0 on. confirm checks the words from time 0
// on, so it would leave out a word timed before that.
const isHeard = (value: unknown): value is Heard =>
  isPlainObject(value) && typeof value.text === "string" && isFiniteNumber(value.at) && value.at >= 0;

// The agent's answer, or null when the value isn't shaped like one.
export function answerOf(value: unknown): Answer | null {
  if (!isPlainObject(value) || !isPlainObject(value.call)) return null;
  const { cardId, verdict, quote, numbers } = value.call;
  const { heard } = value;
  if (typeof cardId !== "string" || !isVerdict(verdict) || typeof quote !== "string" || !Array.isArray(numbers)
    || !numbers.every(isFiniteNumber) || !Array.isArray(heard) || !heard.every(isHeard)) return null;
  return { call: { cardId, verdict, quote, numbers }, heard };
}

// Whether `words` appear in `text` as whole words once both are normalised: the same words, in the same order.
const appearsIn = (words: string, text: string) => ` ${normalize(text)} `.includes(` ${normalize(words)} `);

export function checkAnswer(open: OpenCard, call: AnswerCall, heard: Heard[]): { save: true } | { save: false; why: AnswerWhy } {
  if (call.verdict !== "yes") return { save: false, why: "not_yes" };
  // The record finds a card by its id in either case, so the two ids are compared without regard to case.
  if (call.cardId.toLowerCase() !== open.id.toLowerCase()) return { save: false, why: "wrong_card" };
  if (normalize(call.quote) === "") return { save: false, why: "no_quote" };
  // Only the worker's words since the card opened count.
  const since = heard.filter((h) => h.at >= open.openedAt);
  if (!appearsIn(call.quote, since.map((h) => h.text).join(" "))) return { save: false, why: "quote_not_heard" };
  // An echo is the read-back coming back as the worker's words. The quote lies within the heard words, so heard words
  // that all lie within the read-back put the quote there too, and this one check covers both.
  if (appearsIn(call.quote, open.say)) return { save: false, why: "echo" };
  // Each figure is read from the worker's own text, where a comma between digits still groups them ("1,500") and a
  // point between digits makes a decimal ("4.5"). The card must have each of them, and each number the agent passed.
  const figures = [...since.flatMap((h) => digitsIn(h.text)), ...call.numbers];
  if (!figures.every((n) => open.numbers.includes(n))) return { save: false, why: "number_mismatch" };
  return { save: true };
}
