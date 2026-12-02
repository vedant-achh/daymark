import type { BaseBody, Lang, RecordView } from "./types.ts";
import type { Draft } from "./validate.ts";
import { NEW_EMPLOYER, datesOf } from "./validate.ts";
import { packs } from "../packs.ts";
import { dayOfMonth, rangePhrase, todayIST, whenPhrase } from "./dates.ts";
import { numberWords, rupees, spokenRupees } from "./money.ts";
import { inEffect } from "./projections.ts";
import { digitsIn } from "./text.ts";
import { fill, rb } from "./rb/index.ts";
import type { ReadbackTemplates } from "./rb/types.ts";

export type Verb = "write" | "change" | "remove";

// How a read-back puts figures and dates: in digits with ₹ for the screen, or in words for the voice.
type Style = {
  money: (paise: number) => string;
  count: (n: number) => string;
  hours: (hours: number) => string;
  when: (date: string) => string;
  range: (from: string, to: string) => string;
};
// One item as a read-back says it: its body, and the dates it covers, one for a day and several for a range.
type Phrase = { body: BaseBody; dates: string[]; employer: string; remembered: boolean };
// One sentence of a read-back, before it is put into words.
type Line =
  | { kind: "phrase"; phrase: Phrase; label?: "before" | "now" }
  | { kind: "note"; note: string }
  | { kind: "reason"; reason: string }
  | { kind: "new_employer"; name: string; noun: { hi: string; en: string }; platform: boolean }
  | { kind: "unusual"; usualPaise: number }
  | { kind: "repeat" }
  | { kind: "late"; days: number; change: boolean };

function hindi(line: Line, s: Style): string {
  switch (line.kind) {
    case "note":
      return `नोट: ${line.note}`;
    case "reason":
      return `कारण: ${line.reason}`;
    case "new_employer":
      return line.platform ? `${line.name} नया ${line.noun.hi} है` : `${line.name} नए ${line.noun.hi} हैं`;
    case "unusual":
      return `ध्यान दें, आमतौर पर ${s.money(line.usualPaise)} होता है`;
    case "repeat":
      return "ध्यान दें, ऐसा ही एक पहले से लिखा है";
    case "late":
      return `यह ${s.count(line.days)} दिन बाद ${line.change ? "बदला" : "लिखा"} जा रहा है`;
    case "phrase": {
      const said = hindiPhrase(line.phrase, s);
      return line.label === "before" ? `पहले: ${said}` : line.label === "now" ? `अब: ${said}` : said;
    }
  }
}

// More than one date reads as a range; one date, or none, reads as the body's own date.
function whenOf(dates: string[], own: string, s: Style): string {
  const [from = own, ...later] = dates;
  const to = later.at(-1);
  return to === undefined ? s.when(own) : s.range(from, to);
}

function hindiPhrase({ body, dates, employer, remembered }: Phrase, s: Style): string {
  const days = dates.length;
  const when = whenOf(dates, body.date, s);
  const daily = days > 1 ? " रोज़" : "";
  switch (body.kind) {
    case "work": {
      const part = days > 1 ? `${s.count(days)} ${body.part === "full" ? "पूरे" : "आधे"} दिन` : body.part === "full" ? "पूरा दिन" : "आधा दिन";
      const whose = body.person === undefined ? "" : `${body.person} ${days > 1 ? "के" : "का"} `;
      const hours = body.hours === undefined ? [] : [`${s.hours(body.hours)} ${body.hours === 1 ? "घंटा" : "घंटे"}${daily}`];
      return [`${when} ${employer} के यहाँ ${whose}${part}`, ...hours, `${s.money(body.ratePaise)}${daily}`,
        ...(remembered ? ["पिछली बार जैसा"] : []),
        ...(body.overtimePaise === undefined ? [] : [`ओवरटाइम ${s.money(body.overtimePaise)}${daily}`])].join(", ");
    }
    case "platform_day":
      return [`${when} ${employer} पर ${days > 1 ? `${s.count(days)} दिन ` : ""}काम`,
        ...(body.earnedPaise === undefined ? [] : [`${s.money(body.earnedPaise)}${daily} कमाए`])].join(", ");
    case "payment":
      return `${when} ${employer} से ${s.money(body.amountPaise)} मिले`;
    case "advance":
      return `${when} ${employer} से ${s.money(body.amountPaise)} एडवांस मिला`;
    case "deduction":
      return `${when} ${employer} ने ${s.money(body.amountPaise)} काटे`;
  }
}

function english(line: Line, s: Style): string {
  switch (line.kind) {
    case "note":
      return `Note: ${line.note}`;
    case "reason":
      return `Reason: ${line.reason}`;
    case "new_employer":
      return `${line.name} is a new ${line.noun.en}`;
    case "unusual":
      return `Please check, it's usually ${s.money(line.usualPaise)}`;
    case "repeat":
      return "Please check, one just like this is already written";
    case "late":
      return `You're ${line.change ? "changing" : "adding"} this ${s.count(line.days)} days later`;
    case "phrase": {
      const said = englishPhrase(line.phrase, s);
      return line.label === "before" ? `Before: ${said}` : line.label === "now" ? `Now: ${said}` : capitalized(said);
    }
  }
}

// A phrase starts with its date, in the app's own words, so its first letter can be made a capital. A line that
// starts with a name the worker typed keeps the name as typed.
function englishPhrase({ body, dates, employer, remembered }: Phrase, s: Style): string {
  const days = dates.length;
  const when = whenOf(dates, body.date, s);
  const daily = days > 1 ? " a day" : "";
  switch (body.kind) {
    case "work": {
      const part = body.part === "full" ? "full day" : "half day";
      const whose = body.person === undefined ? "" : `${body.person}'s `;
      const hours = body.hours === undefined ? [] : [`${s.hours(body.hours)} ${body.hours === 1 ? "hour" : "hours"}${daily}`];
      return [`${when}, ${whose}${days > 1 ? `${s.count(days)} ${part}s` : part} at ${employer}'s`, ...hours,
        `${s.money(body.ratePaise)}${daily}`, ...(remembered ? ["same as last time"] : []),
        ...(body.overtimePaise === undefined ? [] : [`overtime ${s.money(body.overtimePaise)}${daily}`])].join(", ");
    }
    case "platform_day":
      return [`${when}, worked ${days > 1 ? `${s.count(days)} days ` : ""}on ${employer}`,
        ...(body.earnedPaise === undefined ? [] : [`earned ${s.money(body.earnedPaise)}${daily}`])].join(", ");
    case "payment":
      return `${when}, received ${s.money(body.amountPaise)} from ${employer}`;
    case "advance":
      return `${when}, received an advance of ${s.money(body.amountPaise)} from ${employer}`;
    case "deduction":
      return `${when}, ${employer} deducted ${s.money(body.amountPaise)}`;
  }
}

// Tamil's templates are Claude's draft until the Tamil speaker's check. A line ends with "." and starts with the date.
function tamil(line: Line, s: Style): string {
  switch (line.kind) {
    case "note":
      return `குறிப்பு: ${line.note}`;
    case "reason":
      return `காரணம்: ${line.reason}`;
    case "new_employer":
      return `${line.name} புதியது`;
    case "unusual":
      return `கவனிக்கவும், வழக்கமாக ${s.money(line.usualPaise)}`;
    case "repeat":
      return "கவனிக்கவும், இதைப் போன்றது ஏற்கனவே எழுதப்பட்டுள்ளது";
    case "late":
      return `இது ${s.count(line.days)} நாள் கழித்து ${line.change ? "மாற்றப்படுகிறது" : "எழுதப்படுகிறது"}`;
    case "phrase": {
      const said = tamilPhrase(line.phrase, s);
      return line.label === "before" ? `முன்பு: ${said}` : line.label === "now" ? `இப்போது: ${said}` : said;
    }
  }
}

function tamilPhrase({ body, dates, employer, remembered }: Phrase, s: Style): string {
  const days = dates.length;
  const when = whenOf(dates, body.date, s);
  const daily = days > 1 ? " தினமும்" : "";
  switch (body.kind) {
    case "work": {
      const part = body.part === "full" ? "முழு நாள்" : "அரை நாள்";
      const whose = body.person === undefined ? "" : `${body.person}-இன் `;
      const hours = body.hours === undefined ? [] : [`${s.hours(body.hours)} மணி நேரம்${daily}`];
      return [`${when} ${employer}-இடம் ${whose}${days > 1 ? `${s.count(days)} ` : ""}${part} வேலை`, ...hours,
        `${s.money(body.ratePaise)}${daily}`, ...(remembered ? ["கடந்த முறை போல"] : []),
        ...(body.overtimePaise === undefined ? [] : [`கூடுதல் நேரம் ${s.money(body.overtimePaise)}${daily}`])].join(", ");
    }
    case "platform_day":
      return [`${when} ${employer}-ல் ${days > 1 ? `${s.count(days)} நாள் ` : ""}வேலை`,
        ...(body.earnedPaise === undefined ? [] : [`${s.money(body.earnedPaise)}${daily} வருமானம்`])].join(", ");
    case "payment":
      return `${when} ${employer}-இடமிருந்து ${s.money(body.amountPaise)} கிடைத்தது`;
    case "advance":
      return `${when} ${employer}-இடமிருந்து ${s.money(body.amountPaise)} முன்பணம் கிடைத்தது`;
    case "deduction":
      return `${when} ${employer} ${s.money(body.amountPaise)} பிடித்தம் செய்தது`;
  }
}

// The 20 other languages: every line is one of the language's templates, filled. Its words are Claude's draft until a
// native reader checks them. A figure that repeats on each day of a range is followed by the language's `daily`.
function templated(t: ReadbackTemplates, line: Line, s: Style): string {
  switch (line.kind) {
    case "note":
      return fill(t.note, { note: line.note });
    case "reason":
      return fill(t.reason, { reason: line.reason });
    case "new_employer":
      return fill(t.newEmployer, { name: line.name });
    case "unusual":
      return fill(t.unusual, { money: s.money(line.usualPaise) });
    case "repeat": // no template yet: English, and it holds no figure to confuse a yes
      return "Please check, one just like this is already written";
    case "late":
      return fill(line.change ? t.lateChange : t.lateWrite, { n: s.count(line.days) });
    case "phrase": {
      const said = templatedPhrase(t, line.phrase, s);
      return line.label === "before" ? `${t.before} ${said}` : line.label === "now" ? `${t.now} ${said}` : said;
    }
  }
}

function templatedPhrase(t: ReadbackTemplates, { body, dates, employer, remembered }: Phrase, s: Style): string {
  const days = dates.length;
  const when = whenOf(dates, body.date, s);
  const daily = (text: string) => (days > 1 ? `${text} ${t.daily}` : text);
  switch (body.kind) {
    case "work": {
      const day = body.part === "full" ? t.fullDay : t.halfDay;
      const whose = body.person === undefined ? "" : `${fill(t.workFor, { person: body.person })} `;
      const part = `${whose}${days > 1 ? `${s.count(days)} ${day}` : day}`;
      return [fill(t.work, { when, employer, part }),
        ...(body.hours === undefined ? [] : [daily(fill(t.workHours, { h: s.hours(body.hours) }))]),
        daily(s.money(body.ratePaise)), ...(remembered ? [t.workSame] : []),
        ...(body.overtimePaise === undefined ? [] : [daily(fill(t.workOvertime, { money: s.money(body.overtimePaise) }))])].join(", ");
    }
    case "platform_day":
      return [days > 1 ? fill(t.platformDay, { when, employer, n: s.count(days) }) : fill(t.platformOne, { when, employer }),
        ...(body.earnedPaise === undefined ? [] : [daily(fill(t.platformEarned, { money: s.money(body.earnedPaise) }))])].join(", ");
    case "payment":
      return fill(t.payment, { when, employer, money: s.money(body.amountPaise) });
    case "advance":
      return fill(t.advance, { when, employer, money: s.money(body.amountPaise) });
    case "deduction":
      return fill(t.deduction, { when, employer, money: s.money(body.amountPaise) });
  }
}

// Each language's line writer, the mark that ends a line, and the question that ends the card.
type Card = { line: (line: Line, s: Style) => string; stop: string; verbs: Record<Verb, string> };
const LANGUAGE_OF_CARD = {
  hi: { line: hindi, stop: "।", verbs: { write: "लिख दूँ?", change: "बदल दूँ?", remove: "हटा दूँ?" } },
  en: { line: english, stop: ".", verbs: { write: "Shall I write it down?", change: "Shall I change it?", remove: "Shall I remove it?" } },
  ta: { line: tamil, stop: ".", verbs: { write: "எழுதட்டுமா?", change: "மாற்றட்டுமா?", remove: "நீக்கட்டுமா?" } },
} satisfies Record<Own, Card>;
const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// A card reads in Hindi, Tamil or English from code, or from a language's templates. A language with neither reads in English.
type Own = "hi" | "en" | "ta";
export type Words = Own | "tpl";
const ownWords = (lang: Lang): Own => (lang === "hi" || lang === "ta" ? lang : "en");
export const wordsFor = (lang: Lang): Words => (rb[lang] ? "tpl" : ownWords(lang));
// The language a card's text is actually written in: a filled template's own language, otherwise Hindi, Tamil or English.
export const textLang = (lang: Lang): Lang => (rb[lang] ? lang : ownWords(lang));
const cardOf = (lang: Lang): Card => {
  const t = rb[lang];
  return t ? { line: (line, s) => templated(t, line, s), stop: t.end, verbs: t.verbs } : LANGUAGE_OF_CARD[ownWords(lang)];
};

// ponytail: hours are spoken digit by digit after the point, "चार दशमलव पाँच". Natural Hindi fractions
// (साढ़े चार, सवा चार) wait for the Hindi speaker's check.
const POINT: Record<Own, string> = { hi: "दशमलव", en: "point", ta: "புள்ளி" };
function spokenDecimal(n: number, words: Own): string {
  const [whole, fraction = ""] = String(n).split(".");
  return [numberWords(Number(whole), words), ...(fraction ? [POINT[words]] : []),
    ...[...fraction].map((digit) => numberWords(Number(digit), words))].join(" ");
}

// Tamil money is spoken as its digits then "ரூபாய்", so money.ts keeps its own Tamil as it is.
const tamilSpokenMoney = (paise: number) => `${rupees(paise).replace("₹", "")} ரூபாய்`;

function style(lang: Lang, today: string, spoken: boolean): Style {
  const t = rb[lang];
  if (t) {
    // A templated language speaks figures as digits, and money as digits then its rupee word.
    return {
      money: spoken ? (paise) => `${rupees(paise).replace("₹", "")} ${t.rupee}` : rupees,
      count: String,
      hours: String,
      when: (date) => whenPhrase(date, today, lang, spoken),
      range: (from, to) => rangePhrase(from, to, lang, spoken),
    };
  }
  const words = ownWords(lang);
  return {
    money: spoken ? (paise) => (words === "ta" ? tamilSpokenMoney(paise) : spokenRupees(paise, words)) : rupees,
    count: spoken ? (n) => numberWords(n, words) : String,
    hours: spoken ? (hours) => spokenDecimal(hours, words) : String,
    when: (date) => whenPhrase(date, today, words, spoken),
    range: (from, to) => rangePhrase(from, to, words, spoken),
  };
}
const nameOf = (view: RecordView, id: string) => view.employers.find((e) => e.id === id)?.name ?? id;

export function readBack(draft: Draft, view: RecordView, now: Date, lang: Lang):
  { text: string; say: string; verb: Verb; numbers: number[] } {
  const today = todayIST(now);
  const pack = packs[view.worker.pack];
  const { newEmployer } = draft;
  const employer = (id: string) => (id === NEW_EMPLOYER && newEmployer ? newEmployer.name : nameOf(view, id));
  const phrase = (body: BaseBody, dates: string[], remembered = false): Phrase =>
    ({ body, dates, employer: employer(body.employerId), remembered });
  const inForce = (seq: number) => inEffect(view.entries).find((x) => x.seq === seq)?.body;
  const lines: Line[] = [];
  const add = (p: Phrase, label?: "before" | "now") => lines.push({ kind: "phrase", phrase: p, ...(label === undefined ? {} : { label }) });
  let at = 0;
  let announced = false;
  draft.input.items.forEach((item, i) => {
    // A base item has one body for each of its dates, as validate expanded them. A fix or a removal has one.
    const span = item.kind === "fix" || item.kind === "removal" ? 1 : datesOf(item).length;
    const bodies = draft.bodies.slice(at, at + span);
    at += span;
    const first = bodies[0];
    if (first === undefined) throw new Error(`readBack: draft item ${i} has no body; validate gives every item at least one`);
    if (first.kind === "removal") {
      const removed = inForce(first.of);
      if (removed) add(phrase(removed, [removed.date]));
      lines.push({ kind: "reason", reason: first.reason });
      return;
    }
    const before = first.kind === "fix" ? inForce(first.of) : undefined;
    if (before) add(phrase(before, [before.date]), "before");
    // The replaced entry's note goes with it, so the worker hears it go.
    if (before?.note !== undefined) lines.push({ kind: "note", note: before.note });
    const body = first.kind === "fix" ? first.body : first;
    const dates = first.kind === "fix" ? [body.date] : (bodies as BaseBody[]).map((b) => b.date);
    add(phrase(body, dates, draft.remembered.some((r) => r.item === i)), before ? "now" : undefined);
    if (body.note !== undefined) lines.push({ kind: "note", note: body.note });
    // The new employer is introduced at the first item that names it.
    if (body.employerId === NEW_EMPLOYER && newEmployer && !announced) {
      announced = true;
      lines.push({ kind: "new_employer", name: newEmployer.name, noun: pack.employerNoun, platform: newEmployer.kind === "platform" });
    }
    for (const w of draft.warnings) if (w.code === "unusual_amount" && w.item === i) lines.push({ kind: "unusual", usualPaise: w.usualPaise });
    for (const w of draft.warnings) if (w.code === "repeat" && w.item === i) lines.push({ kind: "repeat" });
  });
  const verb: Verb = draft.bodies[0]?.kind === "fix" ? "change" : draft.bodies[0]?.kind === "removal" ? "remove" : "write";
  for (const w of draft.warnings) if (w.code === "late") lines.push({ kind: "late", days: w.days, change: verb === "change" });
  const render = (s: Style, card: Card, shown = lines) =>
    [...shown.map((line) => `${card.line(line, s)}${card.stop}`), card.verbs[verb]].join(" ");
  const card = cardOf(lang);
  const written = style(lang, today, false);
  // The figures a yes may repeat: each one the text shows, the worker's own words included, and the day of the month
  // of every date, which "आज" or "2 days ago" doesn't show. The unusual warning's line is left out of the scan. It
  // stands in for a question of its own, and a reply that repeats the usual rate is answering that question. On a card
  // with that warning, a fix's "before" line is left out as well, so a reply that repeats the old rate isn't a yes.
  const days = lines.flatMap((line) => (line.kind === "phrase" ? line.phrase.dates.map(dayOfMonth) : []));
  const warned = draft.warnings.some((w) => w.code === "unusual_amount");
  const agreed = (line: Line) => line.kind !== "unusual" && !(warned && line.kind === "phrase" && line.label === "before");
  // A templated language's figures are scanned in English's words, so its numbers are English's for the same draft.
  const scanned = wordsFor(lang) === "tpl"
    ? render(style("en", today, false), cardOf("en"), lines.filter(agreed))
    : render(written, card, lines.filter(agreed));
  return { text: render(written, card), say: render(style(lang, today, true), card), verb, numbers: [...new Set([...days, ...digitsIn(scanned)])] };
}

// One body in the read-back's words, without the remembered note, warnings or the verb. The entry sheet shows it.
export function sentence(body: BaseBody, view: RecordView, now: Date, lang: Lang): string {
  const words = wordsFor(lang);
  const said: Phrase = { body, dates: [body.date], employer: nameOf(view, body.employerId), remembered: false };
  const s = style(lang, todayIST(now), false);
  const t = rb[lang];
  if (t) return templatedPhrase(t, said, s);
  return words === "hi" ? hindiPhrase(said, s) : words === "ta" ? tamilPhrase(said, s) : capitalized(englishPhrase(said, s));
}
