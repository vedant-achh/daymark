import type { Lang, Work } from "./engine/types.ts";

// The language a screen is written in.
// ponytail: Tamil screens read in English, because only Hindi and English have strings yet. Once the Tamil strings
// arrive, add "ta" to ScreenLang with its own table here, and do the same for each language after it.
export type ScreenLang = "hi" | "en";
export const screenLang = (lang: Lang): ScreenLang => (lang === "hi" ? "hi" : "en");
export const LOCALE = { hi: "hi-IN", en: "en-IN" } as const;

// A string that depends on a count has a form for each plural category, picked with Intl.PluralRules.
type Message = string | { one: string; other: string };

const hi = {
  greeting: "नमस्ते,",
  everything: "सब कुछ",
  log: "सारी एंट्री",
  employers: "{noun}",
  board: "बोर्ड",
  newEntry: "नई एंट्री",
  type: "लिखें",
  talk: "बात करें",
  addByHand: "हाथ से जोड़ें",
  close: "बंद करें",
  keyNotSet: "key not set", // in English everywhere, as the rules word it
  noKey: "बात करने और टाइप करने के लिए ElevenLabs की key चाहिए, जो इस कॉपी में नहीं है। बाकी सब चलता है।",
  demo: "यह डेमो है",
  otherDemo: "दूसरा डेमो देखें",
  opening: "खुल रहा है…",
  demoFailed: "दूसरा डेमो नहीं खुला। फिर से दबाइए।",
  cardWaiting: { one: "एक कार्ड आपके ✓ का इंतज़ार कर रहा है", other: "{count} कार्ड आपके ✓ का इंतज़ार कर रहे हैं" },
  boardLeft: "बोर्ड: {count} / {need} दिन, {left} बाकी",
  boardDone: "बोर्ड: {count} / {need} दिन, गिनती पूरी",
  boardZero: "हर लिखा हुआ दिन यहाँ गिना जाएगा।",
  platformDays: "प्लेटफ़ॉर्म दिन, इस साल: {count}",
  owed: "बाकी",
  moreThanOwed: "ज़्यादा मिले",
  settled: "हिसाब पूरा",
  settledReceived: "हिसाब पूरा। {amount} मिल गए।",
  earned: "कमाए",
  daysSoFar: "अब तक {count} दिन काम किया",
  firstEmployer: "पहला {noun} जोड़ें",
  recent: "हाल की एंट्री",
  noEntries: "अभी कुछ नहीं लिखा। माइक दबाकर बोलिए: “आज शर्मा जी के यहाँ पूरा दिन, 700।”",
  fullDay: "पूरा दिन",
  halfDay: "आधा दिन",
  personPart: "{person} का {part}",
  dayAndPart: "{day}, {part}",
  receivedFrom: "{employer} से मिले",
  advanceFrom: "{employer} से एडवांस मिला",
  deductedBy: "{employer} ने काटे",
  stripLabel: "{month} में {count} दिन काम",
  stripWeeks: "{weeks} हफ़्ते में {count} दिन काम",
} satisfies Record<string, Message>;

export type MessageKey = keyof typeof hi;

const en: Record<MessageKey, Message> = {
  greeting: "Hello,",
  everything: "Everything",
  log: "All entries",
  employers: "Your {noun}s",
  board: "Board",
  newEntry: "New entry",
  type: "Type",
  talk: "Talk",
  addByHand: "Add by hand",
  close: "Close",
  keyNotSet: "key not set",
  noKey: "Talking and typing to Daymark need a key that isn't set in this copy. Everything else works.",
  demo: "This is a demo",
  otherDemo: "See the other demo",
  opening: "Opening…",
  demoFailed: "The other demo didn't open. Tap again.",
  cardWaiting: { one: "A card is waiting for your ✓", other: "{count} cards are waiting for your ✓" },
  boardLeft: "Board: {count} / {need} days, {left} to go",
  boardDone: "Board: {count} / {need} days, count complete",
  boardZero: "Every day you record counts here.",
  platformDays: "Platform days this year: {count}",
  owed: "owed",
  moreThanOwed: "more than owed",
  settled: "Settled",
  settledReceived: "Settled. {amount} received.",
  earned: "earned",
  daysSoFar: { one: "{count} day worked so far", other: "{count} days worked so far" },
  firstEmployer: "Add your first {noun}",
  recent: "Recent entries",
  noEntries: "Nothing recorded yet. Press the mic and say: “Full day at Sharma ji’s today, 700.”",
  fullDay: "full day",
  halfDay: "half day",
  personPart: "{person}'s {part}",
  dayAndPart: "{day}, {part}",
  receivedFrom: "Received from {employer}",
  advanceFrom: "Advance from {employer}",
  deductedBy: "Deducted by {employer}",
  stripLabel: { one: "{count} day worked in {month}", other: "{count} days worked in {month}" },
  stripWeeks: { one: "{count} day worked in {weeks} weeks", other: "{count} days worked in {weeks} weeks" },
};

// A message in the worker's screen language, with each {name} filled in. Numbers go through Intl.NumberFormat.
export function t(lang: Lang, key: MessageKey, vars: Record<string, string | number> = {}): string {
  const screen = screenLang(lang);
  const message = (screen === "hi" ? hi : en)[key];
  const template = typeof message === "string" ? message
    : new Intl.PluralRules(LOCALE[screen]).select(Number(vars.count)) === "one" ? message.one : message.other;
  const numbers = new Intl.NumberFormat(LOCALE[screen]);
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = vars[name];
    return value === undefined ? placeholder : typeof value === "number" ? numbers.format(value) : value;
  });
}

// A work day's part, full or half. A co-worker's day names the person, as the read-back does, so it doesn't read as
// the worker's own.
export function dayPart(lang: Lang, work: Pick<Work, "part" | "person">): string {
  const part = t(lang, work.part === "full" ? "fullDay" : "halfDay");
  return work.person === undefined ? part : t(lang, "personPart", { person: work.person, part });
}
