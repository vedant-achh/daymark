import test from "node:test";
import assert from "node:assert/strict";
import { answerOf, checkAnswer } from "./answer.ts";
import type { AnswerCall, Heard, OpenCard } from "./answer.ts";

// The one open card: a full day today at शर्मा जी for ₹700, read back at 1000.
const card: OpenCard = { id: "c1", say: "आज शर्मा जी के यहाँ पूरा दिन, सात सौ रुपये। लिख दूँ?", numbers: [700, 28], openedAt: 1000 };
// The agent's report of a yes to the open card, with the worker's words that carry it and the numbers it heard.
const yes = (quote: string, numbers: number[] = []): AnswerCall => ({ cardId: card.id, verdict: "yes", quote, numbers });
const at1500 = (text: string): Heard[] => [{ text, at: 1500 }];

test('yes, quote "हाँ जी", heard "हाँ जी, लिख दो" at 1500 → save', () => {
  assert.deepEqual(checkAnswer(card, yes("हाँ जी"), at1500("हाँ जी, लिख दो")), { save: true });
});

test('yes, quote "haan ji sahi hai", heard "Haan ji, sahi hai!" at 1500 → save', () => {
  assert.deepEqual(checkAnswer(card, yes("haan ji sahi hai"), at1500("Haan ji, sahi hai!")), { save: true });
});

test('yes, quote "हाँ", heard only at 900 → quote_not_heard', () => {
  assert.deepEqual(checkAnswer(card, yes("हाँ"), [{ text: "हाँ", at: 900 }]), { save: false, why: "quote_not_heard" });
});

test('yes, quote "हाँ", heard "हाँ" at 1000, as the card opened → save', () => {
  assert.deepEqual(checkAnswer(card, yes("हाँ"), [{ text: "हाँ", at: 1000 }]), { save: true });
});

test('yes, quote "" → no_quote', () => {
  assert.deepEqual(checkAnswer(card, yes(""), at1500("हाँ जी, लिख दो")), { save: false, why: "no_quote" });
});

test('yes, quote "!!" → no_quote', () => {
  assert.deepEqual(checkAnswer(card, yes("!!"), at1500("हाँ जी, लिख दो")), { save: false, why: "no_quote" });
});

test('yes, quote "लिख दूँ", heard "लिख दूँ" at 1500 → echo', () => {
  assert.deepEqual(checkAnswer(card, yes("लिख दूँ"), at1500("लिख दूँ")), { save: false, why: "echo" });
});

test('yes, quote "शर्मा जी", heard "आज शर्मा जी के यहाँ पूरा दिन" at 1500 → echo', () => {
  assert.deepEqual(checkAnswer(card, yes("शर्मा जी"), at1500("आज शर्मा जी के यहाँ पूरा दिन")), { save: false, why: "echo" });
});

test('yes, quote "हाँ", heard "हाँ, 600 था" → number_mismatch', () => {
  assert.deepEqual(checkAnswer(card, yes("हाँ"), at1500("हाँ, 600 था")), { save: false, why: "number_mismatch" });
});

test('yes, quote "हाँ", heard "हाँ ७००" → save', () => {
  assert.deepEqual(checkAnswer(card, yes("हाँ"), at1500("हाँ ७००")), { save: true });
});

test('yes, quote "हाँ", heard "हाँ", agent numbers [600] → number_mismatch', () => {
  assert.deepEqual(checkAnswer(card, yes("हाँ", [600]), at1500("हाँ")), { save: false, why: "number_mismatch" });
});

test('verdict change → not_yes; cardId "other" → wrong_card', () => {
  const heard = at1500("हाँ जी, लिख दो");
  assert.deepEqual(checkAnswer(card, { ...yes("हाँ जी"), verdict: "change" }, heard), { save: false, why: "not_yes" });
  assert.deepEqual(checkAnswer(card, { ...yes("हाँ जी"), cardId: "other" }, heard), { save: false, why: "wrong_card" });
});

// The record finds a card by its id in either case, so the agent may send the id in upper case.
test("yes, with the open card's id in upper case as its cardId → save", () => {
  assert.deepEqual(checkAnswer(card, { ...yes("हाँ जी"), cardId: card.id.toUpperCase() }, at1500("हाँ जी, लिख दो")), { save: true });
});

test('yes, quote "जी", heard "जी" at 1500 → echo (the read-back says "शर्मा जी", so a bare "जी" gets asked again, or the worker taps)', () => {
  assert.deepEqual(checkAnswer(card, yes("जी"), at1500("जी")), { save: false, why: "echo" });
});

// The read-back writes "लिख दूँ" with a candrabindu (U+0901). Speech to text often writes an anusvara (U+0902) instead.
test('yes, quote and heard "लिख दू\u0902", with an anusvara, at 1500 → echo', () => {
  assert.deepEqual(checkAnswer(card, yes("लिख दू\u0902"), at1500("लिख दू\u0902")), { save: false, why: "echo" });
});

test('yes, quote "लिख दूँ", heard it with a zero-width non-joiner after लिख, at 1500 → echo', () => {
  assert.deepEqual(checkAnswer(card, yes("लिख दूँ"), at1500("लिख\u200C दूँ")), { save: false, why: "echo" });
});

test('yes, quote "हा\u0901", heard "हा\u0902 जी" at 1500 → save', () => {
  assert.deepEqual(checkAnswer(card, yes("हा\u0901"), at1500("हा\u0902 जी")), { save: true });
});

// Cards with a decimal on them, whose numbers hold each decimal as one figure.
const hours: OpenCard = { ...card, say: "आज शर्मा जी के यहाँ आधा दिन, चार दशमलव पाँच घंटे, सात सौ रुपये। लिख दूँ?", numbers: [28, 4.5, 700] };

test("agent numbers [4.5] against a card with 4.5 hours → save", () => {
  assert.deepEqual(checkAnswer(hours, yes("हाँ", [4.5]), at1500("हाँ")), { save: true });
});

test('yes, quote "हाँ", heard "हाँ, 5.5 घंटे" against the card with 4.5 hours → number_mismatch', () => {
  assert.deepEqual(checkAnswer(hours, yes("हाँ"), at1500("हाँ, 5.5 घंटे")), { save: false, why: "number_mismatch" });
});

test("agent numbers [5.5] against the card with 4.5 hours → number_mismatch", () => {
  assert.deepEqual(checkAnswer(hours, yes("हाँ", [5.5]), at1500("हाँ")), { save: false, why: "number_mismatch" });
});

const paise: OpenCard = { ...card, say: "आज शर्मा जी से तीन सौ बासठ रुपये पचास पैसे मिले। लिख दूँ?", numbers: [28, 362.5] };

test("agent numbers [362.5] against a card with ₹362.50 → save", () => {
  assert.deepEqual(checkAnswer(paise, yes("हाँ", [362.5]), at1500("हाँ")), { save: true });
});

test("agent numbers [362.4] against that card → number_mismatch", () => {
  assert.deepEqual(checkAnswer(paise, yes("हाँ", [362.4]), at1500("हाँ")), { save: false, why: "number_mismatch" });
});

test('yes, quote "हाँ", heard "हाँ, 362.50" against the card with ₹362.50 → save', () => {
  assert.deepEqual(checkAnswer(paise, yes("हाँ"), at1500("हाँ, 362.50")), { save: true });
});

const fivePaise: OpenCard = { ...card, say: "आज शर्मा जी से तीन सौ बासठ रुपये पाँच पैसे मिले। लिख दूँ?", numbers: [28, 362.05] };

test("agent numbers [362.5] against a card with ₹362.05 → number_mismatch", () => {
  assert.deepEqual(checkAnswer(fivePaise, yes("हाँ", [362.5]), at1500("हाँ")), { save: false, why: "number_mismatch" });
});

test("refused, card read again, a bare हाँ saves", () => {
  const refused = at1500("हाँ, 600 था");
  assert.deepEqual(checkAnswer(card, yes("हाँ"), refused), { save: false, why: "number_mismatch" });
  // Reading the card again opens it again, so only the words after that count.
  const reread = { ...card, openedAt: 2000 };
  assert.deepEqual(checkAnswer(reread, yes("हाँ"), [...refused, { text: "हाँ", at: 2500 }]), { save: true });
});

// An answer as the confirm route's JSON body carries it, with the heard word's time written as JSON text.
const sent = (at: string): unknown =>
  JSON.parse(`{"call":{"cardId":"c1","verdict":"yes","quote":"हाँ जी","numbers":[700]},"heard":[{"text":"हाँ जी","at":${at}}]}`);

test("an answer whose word was heard at time 0 is taken as it came", () => {
  assert.deepEqual(answerOf(sent("0")), {
    call: { cardId: "c1", verdict: "yes", quote: "हाँ जी", numbers: [700] },
    heard: [{ text: "हाँ जी", at: 0 }],
  });
});

test("an answer with a word heard at time -1 is refused", () => {
  assert.equal(answerOf(sent("-1")), null);
});

test("an answer with a word heard at time -1e999, which JSON reads as -Infinity, is refused", () => {
  assert.equal(answerOf(sent("-1e999")), null);
});
