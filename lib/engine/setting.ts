import type { Db } from "../db/client.ts";
import type { AgentCard } from "../agent/turns.ts";
import type { MessageKey } from "../i18n.ts";
import { t } from "../i18n.ts";
import { cookieSecret } from "../record/settings.ts";
import { checkPackAnswer, DOB_AGES } from "./board-pack.ts";
import { addDays, todayIST } from "./dates.ts";
import { type LangCode, LOCALE, languageOf } from "./languages.ts";
import { isSkill, skillLabel } from "./min-wage.ts";
import { GENDERS, type Setting, SETTINGS } from "./setting-ids.ts";
import { signCard } from "./signed-card.ts";
import { asciiDigits, digitsIn } from "./text.ts";
import { isStorable } from "./validate.ts";

export { COLUMN_SETTINGS, GENDERS, PERSONAL_ANSWERS, PROFILE_SETTINGS, SETTINGS } from "./setting-ids.ts";
export type { Setting } from "./setting-ids.ts";
export const isSetting = (value: unknown): value is Setting => SETTINGS.some((s) => s === value);

// The 36 states and union territories, by two-letter code; each one's name is the string `st` + its code.
export const STATES = ["AN", "AP", "AR", "AS", "BR", "CH", "CG", "DD", "DL", "GA", "GJ", "HR", "HP", "JK", "JH", "KA", "KL", "LA",
  "LD", "MP", "MH", "MN", "ML", "MZ", "NL", "OD", "PY", "PB", "RJ", "SK", "TN", "TS", "TR", "UP", "UK", "WB"] as const;
export type StateCode = (typeof STATES)[number];
export const stateKey = (code: StateCode): MessageKey => `st${code}`;

export type SettingProblem = Extract<MessageKey, "setProblemBad" | "setProblemNumber" | "setProblemAge" | "setProblemNoPack"
  | "setProblemPhone" | "setProblemPincode" | "setProblemYears">;
export type Checked = { ok: true; value: string } | { ok: false; problem: SettingProblem };

const MAX_CITY = 60;
const MAX_NAME = 80;
const MAX_YEARS = 70;
const CONTROLS = /[\u0000-\u001F\u007F-\u009F]/u;

const bad = (problem: SettingProblem = "setProblemBad"): Checked => ({ ok: false, problem });
// An Aadhaar-length run of digits is refused in every field (S4), with any separator between digits taken out first.
const hasLongNumber = (text: string): boolean => /\d{12,}/.test(asciiDigits(text).replace(/(?<=\d)[^\p{L}\p{N}]+(?=\d)/gu, ""));

const wholeYears = (dob: string, today: string): number =>
  Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0);

// One setting's value, checked before it's shown on a card or stored.
export function checkSetting(setting: Setting, value: string, today: string = todayIST(new Date())): Checked {
  const text = value.trim().normalize("NFC");
  if (text === "" || !isStorable(text) || CONTROLS.test(text)) return bad();
  if (setting === "phone") {
    // A +91 or 0 in front of 10 digits comes off first, as for an employer's phone. A bare 12-digit run stays refused.
    const typed = asciiDigits(text).replace(/[\s-]/g, "").replace(/^(?:\+91|0)(?=\d{10}$)/, "");
    if (hasLongNumber(typed)) return bad("setProblemNumber");
    return /^[6-9]\d{9}$/.test(typed) ? { ok: true, value: typed } : bad("setProblemPhone");
  }
  if (hasLongNumber(text)) return bad("setProblemNumber");
  const ok: Checked = { ok: true, value: text };
  switch (setting) {
    case "gender": return GENDERS.some((g) => g === text) ? ok : bad();
    case "district": return text.length <= MAX_CITY ? ok : bad();
    case "pincode": {
      const pin = asciiDigits(text).replace(/\s/g, "");
      return /^[1-9]\d{5}$/.test(pin) ? { ok: true, value: pin } : bad("setProblemPincode");
    }
    case "yearsInWork": {
      const years = asciiDigits(text);
      return /^\d{1,2}$/.test(years) && Number(years) <= MAX_YEARS ? { ok: true, value: String(Number(years)) } : bad("setProblemYears");
    }
    case "lang": return languageOf(text) ? ok : bad();
    case "pack": return text === "construction" || text === "gig" ? ok : bad();
    case "state": return STATES.some((s) => s === text) ? ok : bad();
    case "city": return text.length <= MAX_CITY ? ok : bad();
    case "name": return text.length <= MAX_NAME ? ok : bad();
    case "dob": {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return bad("setProblemAge");
      let real = false;
      try {
        real = addDays(text, 0) === text;
      } catch {
        real = false;
      }
      const age = real ? wholeYears(text, today) : -1;
      return age >= DOB_AGES.min && age <= DOB_AGES.max ? ok : bad("setProblemAge");
    }
    default: {
      // The board pack's own fields keep the pack's rules.
      const result = checkPackAnswer(setting, text, [], today);
      return result.ok ? { ok: true, value: result.value } : bad(result.problem === "number_refused" ? "setProblemNumber" : "setProblemBad");
    }
  }
}

const FIELD_KEYS: Record<Setting, MessageKey> = {
  lang: "setLang", pack: "setWork", state: "setState", city: "setCity", name: "setName", dob: "setDob",
  gender: "perGender", district: "perDistrict", pincode: "perPincode", phone: "perPhone", yearsInWork: "perYears",
  fatherName: "packField_fatherName", post: "packField_post", presentAddress: "packField_presentAddress",
  nomineeName: "packField_nomineeName", nomineeRelation: "packField_nomineeRelation", skill: "mwSkillLabel",
};

// How a value reads on a card, in the card's language: a language in its own script, a state by name, a date written out.
function shown(setting: Setting, value: string, lang: LangCode): string {
  if (setting === "lang") return languageOf(value)?.name ?? value;
  if (setting === "pack") return t(lang, value === "gig" ? "setPackGig" : "setPackConstruction");
  if (setting === "state") {
    const code = STATES.find((s) => s === value);
    return code ? t(lang, stateKey(code)) : value;
  }
  if (setting === "skill") return isSkill(value) ? skillLabel(lang, value) : value;
  if (setting === "gender") return t(lang, value === "female" ? "perGenderFemale" : value === "male" ? "perGenderMale" : "perGenderOther");
  if (setting === "dob") {
    return new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(Date.parse(`${value}T00:00:00Z`)).replaceAll("॰", "");
  }
  return value;
}

// The line a voice card reads, such as "भाषा बदलकर বাংলা करें?". The text is on screen and the say is spoken; they match.
export function settingLine(setting: Setting, value: string, lang: LangCode): { text: string; say: string } {
  const line = t(lang, "setLine", { field: t(lang, FIELD_KEYS[setting]), value: shown(setting, value, lang) });
  return { text: line, say: line };
}

// A setting card: the value checked, and the line signed as a `setting` card the worker confirms.
export async function settingCard(db: Db, workerId: string, setting: Setting, value: string, lang: LangCode,
  { now }: { now: Date }): Promise<AgentCard | { problem: MessageKey }> {
  const checked = checkSetting(setting, value, todayIST(now));
  if (!checked.ok) return { problem: checked.problem };
  const { text, say } = settingLine(setting, checked.value, lang);
  return signCard({ kind: "setting", workerId, payload: { setting, value: checked.value }, text, say, numbers: digitsIn(text) },
    { now, secret: await cookieSecret(db) });
}
