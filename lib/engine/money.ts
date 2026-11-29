import { LOCALE } from "./languages.ts";
import type { Lang } from "./types.ts";
import { asciiDigits } from "./text.ts";

// 0 to 99, from https://englishtohindi.net/hindi-numbers; 6 is spelled छह and 28 अट्ठाईस, as the read-backs pin.
const HI_99 = [
  "शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ",
  "दस", "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह", "सोलह", "सत्रह", "अठारह", "उन्नीस",
  "बीस", "इक्कीस", "बाईस", "तेईस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताईस", "अट्ठाईस", "उनतीस",
  "तीस", "इकतीस", "बत्तीस", "तैंतीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अड़तीस", "उनतालीस",
  "चालीस", "इकतालीस", "बयालीस", "तैंतालीस", "चौवालीस", "पैंतालीस", "छियालीस", "सैंतालीस", "अड़तालीस", "उनचास",
  "पचास", "इक्यावन", "बावन", "तिरेपन", "चौवन", "पचपन", "छप्पन", "सत्तावन", "अट्ठावन", "उनसठ",
  "साठ", "इकसठ", "बासठ", "तिरेसठ", "चौंसठ", "पैंसठ", "छियासठ", "सड़सठ", "अड़सठ", "उनहत्तर",
  "सत्तर", "इकहत्तर", "बहत्तर", "तिहत्तर", "चौहत्तर", "पचहत्तर", "छिहत्तर", "सतहत्तर", "अठहत्तर", "उन्यासी",
  "अस्सी", "इक्यासी", "बयासी", "तिरासी", "चौरासी", "पचासी", "छियासी", "सत्तासी", "अट्ठासी", "नवासी",
  "नब्बे", "इक्यानवे", "बानवे", "तिरानवे", "चौरानवे", "पचानवे", "छियानवे", "सत्तानवे", "अट्ठानवे", "निन्यानवे",
];
const HI_UNITS = { crore: "करोड़", lakh: "लाख", thousand: "हज़ार", hundred: "सौ" };

const EN_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven",
  "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_UNITS = { crore: "crore", lakh: "lakh", thousand: "thousand", hundred: "hundred" };

function word(table: readonly string[], i: number): string {
  const found = table[i];
  if (found === undefined) throw new Error(`numberWords: no word at ${i}; callers pass a whole number from 0 to 99`);
  return found;
}

function below100(n: number, lang: "hi" | "en"): string {
  if (lang === "hi") return word(HI_99, n);
  return n < 20 ? word(EN_ONES, n) : word(EN_TENS, Math.floor(n / 10)) + (n % 10 ? `-${word(EN_ONES, n % 10)}` : "");
}

// Words for hi and en only; every other language reads its numbers as digits.
export function numberWords(n: number, lang: Lang): string {
  if (lang !== "hi" && lang !== "en") return String(n);
  const units = lang === "hi" ? HI_UNITS : EN_UNITS;
  if (n < 100) return below100(n, lang);
  const groups: [number, string][] = [
    [Math.floor(n / 1e7), units.crore],
    [Math.floor((n % 1e7) / 1e5), units.lakh],
    [Math.floor((n % 1e5) / 1e3), units.thousand],
    [Math.floor((n % 1e3) / 100), units.hundred],
  ];
  const parts = groups.filter(([count]) => count > 0).map(([count, unit]) => `${numberWords(count, lang)} ${unit}`);
  if (n % 100) parts.push(below100(n % 100, lang));
  return parts.join(" ");
}

const AMOUNT = /^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/;

// A trust boundary: hand entry and the agent both come through here.
export function parseRupees(input: unknown): number | null {
  if (typeof input !== "string" && typeof input !== "number") return null;
  const text = asciiDigits(String(input).trim()).replace(/^₹\s*/, "");
  if (!AMOUNT.test(text)) return null;
  const [whole = "", fraction = ""] = text.replaceAll(",", "").split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(paise) ? paise : null;
}

export function rupees(paise: number): string {
  const whole = new Intl.NumberFormat(LOCALE.en).format(Math.floor(paise / 100));
  const fraction = paise % 100;
  return `₹${whole}${fraction ? `.${String(fraction).padStart(2, "0")}` : ""}`;
}

export function spokenRupees(paise: number, lang: Lang): string {
  if (lang !== "hi" && lang !== "en") return rupees(paise);
  const whole = Math.floor(paise / 100);
  const fraction = paise % 100;
  const one = (n: number, singular: string, plural: string) => `${numberWords(n, lang)} ${n === 1 ? singular : plural}`;
  const [rupee, rupeePlural, paisa, paisaPlural] =
    lang === "hi" ? ["रुपया", "रुपये", "पैसा", "पैसे"] : ["rupee", "rupees", "paisa", "paise"];
  const parts = [];
  if (whole > 0 || fraction === 0) parts.push(one(whole, rupee, rupeePlural));
  if (fraction > 0) parts.push(one(fraction, paisa, paisaPlural));
  return parts.join(" ");
}
