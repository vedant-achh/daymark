import test from "node:test";
import assert from "node:assert/strict";
import { readBack, sentence } from "./readback.ts";
import { validate } from "./validate.ts";
import { digitsIn } from "./text.ts";
import type { BaseBody, Lang, RecordView } from "./types.ts";
import { e1, e2, entry, now, ramesh, selvi } from "./fixture.ts";

// A card's read-back, from the draft validate makes of its items.
function back(items: unknown[], view = ramesh, lang: Lang = "hi") {
  const result = validate({ items }, view, now);
  if (!result.ok) assert.fail(`problems: ${JSON.stringify(result.problems)}`);
  return readBack(result.draft, view, now, lang);
}

test("today, rate given", () => {
  const card = back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate: 700 }]);
  assert.equal(card.text, "आज शर्मा जी के यहाँ पूरा दिन, ₹700। लिख दूँ?");
  assert.equal(card.say, "आज शर्मा जी के यहाँ पूरा दिन, सात सौ रुपये। लिख दूँ?");
  assert.equal(card.verb, "write");
  assert.ok(card.numbers.includes(700) && card.numbers.includes(28), JSON.stringify(card.numbers));
});

test("a week at the remembered rate, plus an advance today", () => {
  const card = back([
    { kind: "work", employer: { id: "e1" }, date: "2026-11-23", to: "2026-11-28" },
    { kind: "advance", employer: { id: "e1" }, date: "2026-11-28", amount: 500 },
  ]);
  assert.equal(card.text, "23 से 28 नवंबर तक शर्मा जी के यहाँ 6 पूरे दिन, ₹700 रोज़, पिछली बार जैसा। आज शर्मा जी से ₹500 एडवांस मिला। लिख दूँ?");
  assert.equal(card.say,
    "तेईस से अट्ठाईस नवंबर तक शर्मा जी के यहाँ छह पूरे दिन, सात सौ रुपये रोज़, पिछली बार जैसा। आज शर्मा जी से पाँच सौ रुपये एडवांस मिला। लिख दूँ?");
  assert.deepEqual(new Set(card.numbers), new Set([6, 700, 500, 23, 24, 25, 26, 27, 28]));
});

test("yesterday, half day, a new employer", () => {
  const card = back([{ kind: "work", employer: { newName: "वर्मा जी" }, date: "2026-11-27", part: "half", rate: 650 }]);
  assert.equal(card.text, "कल वर्मा जी के यहाँ आधा दिन, ₹650। वर्मा जी नए ठेकेदार हैं। लिख दूँ?");
});

test("payment and deduction", () => {
  const money = (kind: string, amount: number) => back([{ kind, employer: { id: "e2" }, date: "2026-11-28", amount }]).text;
  assert.equal(money("payment", 2000), "आज गुप्ता जी से ₹2,000 मिले। लिख दूँ?");
  assert.equal(money("deduction", 200), "आज गुप्ता जी ने ₹200 काटे। लिख दूँ?");
});

test("late (13 Nov is a Friday)", () => {
  const card = back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-13" }]);
  assert.equal(card.text, "शुक्रवार, 13 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700, पिछली बार जैसा। यह 15 दिन बाद लिखा जा रहा है। लिख दूँ?");
});

// With a day at गुप्ता जी at ₹400 saved first.
const withGupta = { ...ramesh, entries: [...ramesh.entries, entry(2, { kind: "work", employerId: "e2", date: "2026-11-26", part: "full", ratePaise: 40000 })] };

test("unusual (with a day at गुप्ता जी at ₹400 saved first)", () => {
  const card = back([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 4000 }], withGupta);
  assert.equal(card.text, "आज गुप्ता जी के यहाँ पूरा दिन, ₹4,000। ध्यान दें, आमतौर पर ₹400 होता है। लिख दूँ?");
});

test("fix", () => {
  const card = back([{ kind: "fix", of: 1, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-21", part: "half" } }]);
  assert.equal(card.text, "पहले: शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700। अब: शनिवार, 21 नवंबर को शर्मा जी के यहाँ आधा दिन, ₹700। बदल दूँ?");
  assert.equal(card.verb, "change");
});

test("removal", () => {
  const card = back([{ kind: "removal", of: 1, reason: "दो बार लिखा" }]);
  assert.equal(card.text, "शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700। कारण: दो बार लिखा। हटा दूँ?");
  assert.equal(card.verb, "remove");
});

// The fixture in English, with शर्मा जी named "Sharma ji" and गुप्ता जी named "Gupta ji".
const inEnglish: RecordView = {
  ...ramesh, worker: { ...ramesh.worker, lang: "en" }, employers: [{ ...e1, name: "Sharma ji" }, { ...e2, name: "Gupta ji" }],
};

test("English", () => {
  const card = back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate: 700 }], inEnglish, "en");
  assert.equal(card.text, "Today, full day at Sharma ji's, ₹700. Shall I write it down?");
  assert.equal(card.say, "Today, full day at Sharma ji's, seven hundred rupees. Shall I write it down?");
});

test("Selvi, a platform day (Hindi, then English)", () => {
  const day = [{ kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28", earned: 840 }];
  assert.equal(back(day, selvi, "hi").text, "आज Swiggy पर काम, ₹840 कमाए। लिख दूँ?");
  assert.equal(back(day, selvi, "en").text, "Today, worked on Swiggy, earned ₹840. Shall I write it down?");
});

test("Tamil reads back in English until Phase 3", () => {
  const card = back([{ kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28", earned: 840 }], selvi, "ta");
  assert.equal(card.text, "Today, worked on Swiggy, earned ₹840. Shall I write it down?");
  assert.equal(card.say, "Today, worked on Swiggy, earned eight hundred forty rupees. Shall I write it down?");
  assert.equal(sentence(ramesh.entries[0]!.body as BaseBody, inEnglish, now, "ta"), "On Saturday, 21 November, full day at Sharma ji's, ₹700");
});

test("sentence of the saved 21 Nov entry", () => {
  assert.equal(sentence(ramesh.entries[0]!.body as BaseBody, ramesh, now, "hi"), "शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700");
});

test("say puts the app's own figures in words, both are NFC, and numbers hold every figure in the text outside the unusual warning", () => {
  const cards = [
    back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate: 700 }]),
    back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-23", to: "2026-11-28" }, { kind: "advance", employer: { id: "e1" }, date: "2026-11-28", amount: 500 }]),
    back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", to: "2026-11-28" }]),
    back([{ kind: "work", employer: { newName: "वर्मा जी" }, date: "2026-11-27", part: "half", rate: 650 }]),
    back([{ kind: "payment", employer: { id: "e2" }, date: "2026-11-22", amount: "1,25,000" }]),
    back([{ kind: "deduction", employer: { id: "e2" }, date: "2026-11-26", amount: "362.50" }]),
    back([{ kind: "removal", of: 1, reason: "दो बार लिखा" }]),
    back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate: 700 }], inEnglish, "en"),
    back([{ kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28", earned: 840 }], selvi, "hi"),
    back([{ kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28", earned: 840 }], selvi, "en"),
    // Cards with a warning or a fix, and an English card that says "2 days ago".
    back([{ kind: "payment", employer: { id: "e2" }, date: "2026-11-20", amount: "1,25,000" }]),
    back([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 4000 }], withGupta),
    back([{ kind: "fix", of: 1, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-21", rate: 750 } }]),
    back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-26", rate: 700 }], inEnglish, "en"),
  ];
  for (const { text, say, numbers } of cards) {
    assert.equal(text, text.normalize("NFC"));
    assert.equal(say, say.normalize("NFC"));
    assert.doesNotMatch(say, /[₹\p{Nd}]/u, say);
    // A yes agrees to every line but the unusual warning, which asks a question of its own. None of these cards is a
    // fix that carries the warning; a test below covers that case.
    const agreed = text.replace(/ध्यान दें, आमतौर पर [^।]+।/u, "");
    assert.deepEqual(digitsIn(agreed).filter((n) => !numbers.includes(n)), [], text);
  }
  // Paise are two figures, as digitsIn reads them. A date said as "2 days ago" still gives its day of the month.
  assert.ok(cards[5]!.numbers.includes(362) && cards[5]!.numbers.includes(50), JSON.stringify(cards[5]!.numbers));
  assert.ok(cards[13]!.numbers.includes(26), JSON.stringify(cards[13]!.numbers));
});

test("English mirrors every Hindi template", () => {
  const en = (items: unknown[], view = inEnglish) => back(items, view, "en");
  const week = en([{ kind: "work", employer: { id: "e1" }, date: "2026-11-23", to: "2026-11-28" },
    { kind: "advance", employer: { id: "e1" }, date: "2026-11-28", amount: 500 }]);
  assert.equal(week.text, "From 23 to 28 November, 6 full days at Sharma ji's, ₹700 a day, same as last time. " +
    "Today, received an advance of ₹500 from Sharma ji. Shall I write it down?");
  assert.equal(week.say, "From twenty-third to twenty-eighth November, six full days at Sharma ji's, seven hundred rupees a day, " +
    "same as last time. Today, received an advance of five hundred rupees from Sharma ji. Shall I write it down?");
  assert.equal(en([{ kind: "work", employer: { newName: "Verma ji" }, date: "2026-11-27", part: "half", rate: 650 }]).text,
    "Yesterday, half day at Verma ji's, ₹650. Verma ji is a new contractor. Shall I write it down?");
  assert.equal(en([{ kind: "payment", employer: { id: "e2" }, date: "2026-11-28", amount: 2000 }]).text,
    "Today, received ₹2,000 from Gupta ji. Shall I write it down?");
  assert.equal(en([{ kind: "deduction", employer: { id: "e2" }, date: "2026-11-28", amount: 200 }]).text,
    "Today, Gupta ji deducted ₹200. Shall I write it down?");
  assert.equal(en([{ kind: "work", employer: { id: "e1" }, date: "2026-11-13" }]).text,
    "On Friday, 13 November, full day at Sharma ji's, ₹700, same as last time. You're adding this 15 days later. Shall I write it down?");
  assert.equal(en([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 4000 }], { ...inEnglish, entries: withGupta.entries }).text,
    "Today, full day at Gupta ji's, ₹4,000. Please check, it's usually ₹400. Shall I write it down?");
  assert.equal(en([{ kind: "fix", of: 1, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-21", part: "half" } }]).text,
    "Before: on Saturday, 21 November, full day at Sharma ji's, ₹700. Now: on Saturday, 21 November, half day at Sharma ji's, ₹700. " +
    "Shall I change it?");
  assert.equal(en([{ kind: "removal", of: 1, reason: "written twice" }]).text,
    "On Saturday, 21 November, full day at Sharma ji's, ₹700. Reason: written twice. Shall I remove it?");
});

test("a note comes right after its item's sentence, and sentence leaves it out", () => {
  assert.equal(back([{ kind: "work", employer: { newName: "वर्मा जी" }, date: "2026-11-27", part: "half", rate: 650, note: " छत का काम " }]).text,
    "कल वर्मा जी के यहाँ आधा दिन, ₹650। नोट: छत का काम। वर्मा जी नए ठेकेदार हैं। लिख दूँ?");
  assert.equal(back([{ kind: "payment", employer: { id: "e2" }, date: "2026-11-28", amount: 2000, note: "for the roof" }], inEnglish, "en").text,
    "Today, received ₹2,000 from Gupta ji. Note: for the roof. Shall I write it down?");
  const noted: BaseBody = { kind: "work", employerId: "e1", date: "2026-11-21", part: "full", ratePaise: 70000, note: "छत" };
  assert.equal(sentence(noted, ramesh, now, "hi"), "शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700");
});

test("a figure in the worker's own note is quoted as typed in text and say, and goes into numbers", () => {
  const card = back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate: 700, note: "सीमेंट 50 बोरी" }]);
  assert.ok(card.text.includes("नोट: सीमेंट 50 बोरी।"), card.text);
  assert.ok(card.say.includes("नोट: सीमेंट 50 बोरी।"), card.say);
  assert.ok(card.numbers.includes(50) && card.numbers.includes(700), JSON.stringify(card.numbers));
});

test("a day with a person names that person", () => {
  const day = { kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate: 600, person: "सुनीता" };
  const week = { date: "2026-11-23", to: "2026-11-28" };
  assert.equal(back([day]).text, "आज शर्मा जी के यहाँ सुनीता का पूरा दिन, ₹600। लिख दूँ?");
  assert.equal(back([{ ...day, ...week }]).text, "23 से 28 नवंबर तक शर्मा जी के यहाँ सुनीता के 6 पूरे दिन, ₹600 रोज़। लिख दूँ?");
  assert.equal(back([{ ...day, person: "Sunita" }], inEnglish, "en").text, "Today, Sunita's full day at Sharma ji's, ₹600. Shall I write it down?");
  assert.equal(back([{ ...day, ...week, person: "Sunita" }], inEnglish, "en").text,
    "From 23 to 28 November, Sunita's 6 full days at Sharma ji's, ₹600 a day. Shall I write it down?");
});

test("hours are in text and say whenever set, a day each for a range, and their digits go into numbers", () => {
  const day = { kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate: 700, hours: 4 };
  const card = back([day]);
  assert.equal(card.text, "आज शर्मा जी के यहाँ आधा दिन, 4 घंटे, ₹700। लिख दूँ?");
  assert.equal(card.say, "आज शर्मा जी के यहाँ आधा दिन, चार घंटे, सात सौ रुपये। लिख दूँ?");
  assert.equal(back([{ ...day, hours: 1 }]).text, "आज शर्मा जी के यहाँ आधा दिन, 1 घंटा, ₹700। लिख दूँ?");
  const decimal = back([{ ...day, hours: 4.5 }]);
  assert.equal(decimal.say, "आज शर्मा जी के यहाँ आधा दिन, चार दशमलव पाँच घंटे, सात सौ रुपये। लिख दूँ?");
  assert.ok(decimal.numbers.includes(4) && decimal.numbers.includes(5), JSON.stringify(decimal.numbers));
  assert.equal(back([{ ...day, date: "2026-11-23", to: "2026-11-28", hours: 9 }]).text,
    "23 से 28 नवंबर तक शर्मा जी के यहाँ 6 पूरे दिन, 9 घंटे रोज़, ₹700 रोज़। लिख दूँ?");
  const en = back([{ ...day, hours: 4.25 }], inEnglish, "en");
  assert.equal(en.text, "Today, half day at Sharma ji's, 4.25 hours, ₹700. Shall I write it down?");
  assert.equal(en.say, "Today, half day at Sharma ji's, four point two five hours, seven hundred rupees. Shall I write it down?");
  assert.equal(back([{ ...day, hours: 1 }], inEnglish, "en").text, "Today, half day at Sharma ji's, 1 hour, ₹700. Shall I write it down?");
  assert.equal(back([{ ...day, hours: 0.5 }], inEnglish, "en").say,
    "Today, half day at Sharma ji's, zero point five hours, seven hundred rupees. Shall I write it down?");
});

test("overtime follows the rate in text and say, a day each for a range, and goes into numbers", () => {
  const day = { kind: "work", employer: { id: "e1" }, date: "2026-11-28", overtime: 500 };
  const card = back([{ ...day, rate: 700 }]);
  assert.equal(card.text, "आज शर्मा जी के यहाँ पूरा दिन, ₹700, ओवरटाइम ₹500। लिख दूँ?");
  assert.equal(card.say, "आज शर्मा जी के यहाँ पूरा दिन, सात सौ रुपये, ओवरटाइम पाँच सौ रुपये। लिख दूँ?");
  assert.ok(card.numbers.includes(500), JSON.stringify(card.numbers));
  assert.equal(back([{ ...day, overtime: 100 }]).text, "आज शर्मा जी के यहाँ पूरा दिन, ₹700, पिछली बार जैसा, ओवरटाइम ₹100। लिख दूँ?");
  const week = { date: "2026-11-23", to: "2026-11-28", rate: 700, overtime: 100 };
  assert.equal(back([{ ...day, ...week }]).text, "23 से 28 नवंबर तक शर्मा जी के यहाँ 6 पूरे दिन, ₹700 रोज़, ओवरटाइम ₹100 रोज़। लिख दूँ?");
  const en = back([{ ...day, rate: 700 }], inEnglish, "en");
  assert.equal(en.text, "Today, full day at Sharma ji's, ₹700, overtime ₹500. Shall I write it down?");
  assert.equal(en.say, "Today, full day at Sharma ji's, seven hundred rupees, overtime five hundred rupees. Shall I write it down?");
  assert.equal(back([{ ...day, ...week }], inEnglish, "en").text,
    "From 23 to 28 November, 6 full days at Sharma ji's, ₹700 a day, overtime ₹100 a day. Shall I write it down?");
});

test("a platform range counts its days, and what it earned is a day's", () => {
  const week = { kind: "platform_day", employer: { id: "p1" }, date: "2026-11-23", to: "2026-11-28" };
  const card = back([{ ...week, earned: 840 }], selvi, "hi");
  assert.equal(card.text, "23 से 28 नवंबर तक Swiggy पर 6 दिन काम, ₹840 रोज़ कमाए। लिख दूँ?");
  assert.deepEqual(new Set(card.numbers), new Set([6, 840, 23, 24, 25, 26, 27, 28]));
  assert.equal(back([week], selvi, "hi").text, "23 से 28 नवंबर तक Swiggy पर 6 दिन काम। लिख दूँ?");
  assert.equal(back([{ ...week, earned: 840 }], selvi, "en").text,
    "From 23 to 28 November, worked 6 days on Swiggy, earned ₹840 a day. Shall I write it down?");
  assert.equal(back([week], selvi, "en").text, "From 23 to 28 November, worked 6 days on Swiggy. Shall I write it down?");
});

test("a new platform, a half-day range, and a range whose to is its date, which reads as one day", () => {
  const zomato = [{ kind: "platform_day", employer: { newName: "Zomato" }, date: "2026-11-28", earned: 500 }];
  assert.equal(back(zomato, selvi, "hi").text, "आज Zomato पर काम, ₹500 कमाए। Zomato नया प्लेटफ़ॉर्म है। लिख दूँ?");
  assert.equal(back(zomato, selvi, "en").text, "Today, worked on Zomato, earned ₹500. Zomato is a new platform. Shall I write it down?");
  // English capitalizes its own words at the start of a sentence, never a name the worker typed.
  assert.equal(back([{ ...zomato[0], employer: { newName: "magicpin" } }], selvi, "en").text,
    "Today, worked on magicpin, earned ₹500. magicpin is a new platform. Shall I write it down?");
  const halves = [{ kind: "work", employer: { id: "e1" }, date: "2026-11-23", to: "2026-11-28", part: "half", rate: 700 }];
  assert.equal(back(halves).text, "23 से 28 नवंबर तक शर्मा जी के यहाँ 6 आधे दिन, ₹700 रोज़। लिख दूँ?");
  assert.equal(back(halves, inEnglish, "en").text, "From 23 to 28 November, 6 half days at Sharma ji's, ₹700 a day. Shall I write it down?");
  assert.equal(back([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", to: "2026-11-28", rate: 700 }]).text,
    "आज शर्मा जी के यहाँ पूरा दिन, ₹700। लिख दूँ?");
});

test("each item reads its sentence, note, new employer and unusual warning; then the late warning, then the verb", () => {
  const card = back([
    { kind: "work", employer: { newName: "वर्मा जी" }, date: "2026-11-15", rate: 650, note: "छत" },
    { kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 4000 },
    { kind: "payment", employer: { newName: "वर्मा जी" }, date: "2026-11-28", amount: 500 },
  ], withGupta);
  assert.equal(card.text, "रविवार, 15 नवंबर को वर्मा जी के यहाँ पूरा दिन, ₹650। नोट: छत। वर्मा जी नए ठेकेदार हैं। " +
    "आज गुप्ता जी के यहाँ पूरा दिन, ₹4,000। ध्यान दें, आमतौर पर ₹400 होता है। आज वर्मा जी से ₹500 मिले। " +
    "यह 13 दिन बाद लिखा जा रहा है। लिख दूँ?");
});

test("figures in a name or a reason, also quoted as typed, go into numbers too", () => {
  const named = back([{ kind: "work", employer: { newName: "Plot 7 wale" }, date: "2026-11-28", rate: 600, person: "Raju 2" }]);
  assert.ok([7, 2, 600, 28].every((n) => named.numbers.includes(n)), JSON.stringify(named.numbers));
  const removal = back([{ kind: "removal", of: 1, reason: "3 बार लिखा" }]);
  assert.ok(removal.numbers.includes(3), JSON.stringify(removal.numbers));
});

// A yes agrees to the card as it stands, and the unusual warning asks a question of its own.
test("the usual rate in an unusual warning stays out of numbers", () => {
  const card = back([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 4000 }], withGupta);
  assert.ok(card.numbers.includes(4000) && card.numbers.includes(28), JSON.stringify(card.numbers));
  assert.equal(card.numbers.includes(400), false, JSON.stringify(card.numbers));
});

test("the usual rate stays in numbers when another line of the card writes it", () => {
  const card = back([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 4000 },
    { kind: "advance", employer: { id: "e2" }, date: "2026-11-28", amount: 400 }], withGupta);
  assert.ok(card.numbers.includes(400), JSON.stringify(card.numbers));
});

test("on a card with an unusual warning, the rate a fix replaces stays out of numbers too", () => {
  const card = back([{ kind: "fix", of: 2, item: { kind: "work", employer: { id: "e2" }, date: "2026-11-26", rate: 4000 } }], withGupta);
  assert.ok(card.numbers.includes(4000) && card.numbers.includes(26), JSON.stringify(card.numbers));
  assert.equal(card.numbers.includes(400), false, JSON.stringify(card.numbers));
});

// readBack groups the draft's bodies with validate's datesOf, which reads the item's `to` as given, so it relies on
// validate passing only a `to` that is blank or a real date.
test("a to with spaces round it is refused as date_invalid, so readBack never counts days from it", () => {
  const item = { kind: "work", employer: { id: "e1" }, date: "2026-11-23", to: " 2026-11-28 ", rate: 700 };
  assert.deepEqual(validate({ items: [item] }, ramesh, now), { ok: false, problems: [{ code: "date_invalid", item: 0, field: "to" }] });
});

test("a fix reads the replaced entry's note after its पहले sentence, and the new note after its अब sentence", () => {
  const noted = (note: string) => [entry(1, { kind: "work", employerId: "e1", date: "2026-11-21", part: "full", ratePaise: 70000, note })];
  const fix = (note?: string) =>
    [{ kind: "fix", of: 1, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-21", part: "half", ...(note === undefined ? {} : { note }) } }];
  assert.equal(back(fix(), { ...ramesh, entries: noted("छत का काम") }).text,
    "पहले: शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700। नोट: छत का काम। " +
    "अब: शनिवार, 21 नवंबर को शर्मा जी के यहाँ आधा दिन, ₹700। बदल दूँ?");
  assert.equal(back(fix(), { ...inEnglish, entries: noted("roof work") }, "en").text,
    "Before: on Saturday, 21 November, full day at Sharma ji's, ₹700. Note: roof work. " +
    "Now: on Saturday, 21 November, half day at Sharma ji's, ₹700. Shall I change it?");
  assert.equal(back(fix("पूरी छत"), { ...ramesh, entries: noted("छत का काम") }).text,
    "पहले: शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700। नोट: छत का काम। " +
    "अब: शनिवार, 21 नवंबर को शर्मा जी के यहाँ आधा दिन, ₹700। नोट: पूरी छत। बदल दूँ?");
});

test("the late warning on a fix says the entry is being changed", () => {
  const old = [...ramesh.entries, entry(2, { kind: "work", employerId: "e1", date: "2026-11-13", part: "full", ratePaise: 70000 })];
  const fix = [{ kind: "fix", of: 2, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-13", part: "half" } }];
  const card = back(fix, { ...ramesh, entries: old });
  assert.equal(card.text, "पहले: शुक्रवार, 13 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700। " +
    "अब: शुक्रवार, 13 नवंबर को शर्मा जी के यहाँ आधा दिन, ₹700। यह 15 दिन बाद बदला जा रहा है। बदल दूँ?");
  assert.equal(card.say, "पहले: शुक्रवार, तेरह नवंबर को शर्मा जी के यहाँ पूरा दिन, सात सौ रुपये। " +
    "अब: शुक्रवार, तेरह नवंबर को शर्मा जी के यहाँ आधा दिन, सात सौ रुपये। यह पंद्रह दिन बाद बदला जा रहा है। बदल दूँ?");
  const en = back(fix, { ...inEnglish, entries: old }, "en");
  assert.equal(en.text, "Before: on Friday, 13 November, full day at Sharma ji's, ₹700. " +
    "Now: on Friday, 13 November, half day at Sharma ji's, ₹700. You're changing this 15 days later. Shall I change it?");
  assert.equal(en.say, "Before: on Friday, thirteenth November, full day at Sharma ji's, seven hundred rupees. " +
    "Now: on Friday, thirteenth November, half day at Sharma ji's, seven hundred rupees. You're changing this fifteen days later. " +
    "Shall I change it?");
});
