import { digitsIn, normalize } from "./text.ts";

export type Verdict = "yes" | "change" | "no" | "unclear" | "other";
export type AnswerCall = { cardId: string; verdict: Verdict; quote: string; numbers: number[] };
export type Heard = { text: string; at: number }; // the worker's own words from the SDK, ms since epoch
export type OpenCard = { id: string; say: string; numbers: number[]; openedAt: number };
export type AnswerWhy = "not_yes" | "wrong_card" | "no_quote" | "quote_not_heard" | "echo" | "number_mismatch";

// Whether `words` appear in `text` as whole words once both are normalised: the same words, in the same order.
const appearsIn = (words: string, text: string) => ` ${normalize(text)} `.includes(` ${normalize(words)} `);

// A number the agent wrote agrees with the card when the card has it. A decimal also agrees when the card has its
// whole part and its fraction, as written or padded to two places: a card's numbers hold 4.5 hours as 4 and 5, and
// ₹362.50 as 362 and 50, which JSON sends as 362.5.
function agrees(n: number, numbers: number[]): boolean {
  if (numbers.includes(n)) return true;
  const written = String(n);
  const point = written.indexOf(".");
  if (point === -1) return false;
  const fraction = written.slice(point + 1);
  return numbers.includes(Number(written.slice(0, point)))
    && [fraction, fraction.padEnd(2, "0")].some((f) => numbers.includes(Number(f)));
}

export function checkAnswer(open: OpenCard, call: AnswerCall, heard: Heard[]): { save: true } | { save: false; why: AnswerWhy } {
  if (call.verdict !== "yes") return { save: false, why: "not_yes" };
  if (call.cardId !== open.id) return { save: false, why: "wrong_card" };
  if (normalize(call.quote) === "") return { save: false, why: "no_quote" };
  // Only the worker's words since the card opened count.
  const since = heard.filter((h) => h.at >= open.openedAt);
  if (!appearsIn(call.quote, since.map((h) => h.text).join(" "))) return { save: false, why: "quote_not_heard" };
  // An echo is the read-back coming back as the worker's words. The quote lies within the heard words, so heard words
  // that all lie within the read-back put the quote there too, and this one check covers both.
  if (appearsIn(call.quote, open.say)) return { save: false, why: "echo" };
  // Each figure is read from the worker's own text, where a comma between digits still groups them ("1,500").
  if (!since.flatMap((h) => digitsIn(h.text)).every((n) => open.numbers.includes(n))
    || !call.numbers.every((n) => agrees(n, open.numbers))) return { save: false, why: "number_mismatch" };
  return { save: true };
}
