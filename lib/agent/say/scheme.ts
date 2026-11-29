import { type Condition, type ConditionId, type Mark, type SchemeId } from "../../engine/schemes.ts";
import { numberWords, parseRupees, spokenRupees } from "../../engine/money.ts";
import type { Lang } from "../../engine/types.ts";
import { type HelpRow, helpHook, telHref } from "../../help.ts";
import { type MessageKey, screenLang, t } from "../../i18n.ts";
import type { AnswerCard } from "../answers.ts";

const TITLES = { board: "agentBoardTitleBoard", eshram: "agentBoardTitleEshram", pmsym: "agentBoardTitlePmsym" } as const satisfies Record<SchemeId, MessageKey>;
const TEXTS = {
  board_days: "agentBoardCondBoardDays", board_age: "agentBoardCondBoardAge",
  eshram_age: "agentBoardCondEshramAge", eshram_fund: "agentBoardCondEshramFund", eshram_tax: "agentBoardCondEshramTax",
  pmsym_age: "agentBoardCondPmsymAge", pmsym_income: "agentBoardCondPmsymIncome", pmsym_fund: "agentBoardCondPmsymFund",
  pmsym_tax: "agentBoardCondPmsymTax",
} as const satisfies Record<ConditionId, MessageKey>;
const VALUES = { board_days: "agentBoardValDays", pmsym_income: "agentBoardValIncome" } as const;
const MARKS = { met: "agentBoardMarkMet", not_met: "agentBoardMarkNotMet", unknown: "agentBoardMarkUnknown" } as const satisfies Record<Mark, MessageKey>;

// The record's figure beside a condition: "उम्र 38" or "पिछले महीने ₹18,200". Spoken, the numbers go into words.
function valueLine(c: Condition, lang: Lang, spoken: boolean): string | null {
  if (c.value === null) return null;
  const key = c.id === "board_days" || c.id === "pmsym_income" ? VALUES[c.id] : "agentBoardValAge";
  const screen = screenLang(lang);
  let value = c.value;
  if (spoken) {
    const paise = c.id === "pmsym_income" ? parseRupees(c.value) : null;
    value = paise !== null ? spokenRupees(paise, screen) : numberWords(Number(c.value), screen);
  }
  return t(lang, key, { value });
}

// The card for one scheme: each condition with the record's figure and its mark, and where to confirm. It never says
// whether the worker meets the scheme as a whole, and neither does its `say`.
export function schemeCard(scheme: SchemeId, conditions: Condition[], lang: Lang): AnswerCard {
  const title = t(lang, TITLES[scheme]);
  const end = t(lang, "agentBoardEnd");
  const say = [t(lang, "agentBoardSayLead", { title }), ...conditions.map((c) => {
    const text = t(lang, TEXTS[c.id]);
    const mark = t(lang, MARKS[c.mark]);
    const value = valueLine(c, lang, true);
    return value === null ? t(lang, "agentBoardSayLine", { text, mark }) : t(lang, "agentBoardSayLineValue", { text, mark, value });
  }), end].join(" ");
  return {
    id: `scheme-${crypto.randomUUID()}`, lang, kind: "scheme", tag: "record", title, say,
    conditions: conditions.map((c) => ({ text: t(lang, TEXTS[c.id]), value: valueLine(c, lang, false), mark: c.mark })), end,
    chips: [
      { label: t(lang, "agentBoardChipHelpNumbers"), path: "/help" },
      ...(scheme === "board" ? [{ label: t(lang, "agentLookChipBoard"), path: "/board" }, { label: t(lang, "agentLookChipPack"), path: "/board/pack" }] : []),
    ],
    more: "/help",
  };
}

// The help card: the numbers helpHook offers, each with its label, what it does and a tel link. A row with no number stays
// off, and so does one the hook didn't offer.
export function helpCard(hook: ReturnType<typeof helpHook>, rows: readonly HelpRow[], lang: Lang): AnswerCard {
  const offered = new Map(hook.numbers.map((n) => [n.id, n.label]));
  const numbers = rows.flatMap((row) => {
    const label = offered.get(row.id);
    if (row.dial === null || label === undefined) return [];
    const does = t(lang, row.does);
    return [{ label, does: row.hours ? `${does}. ${t(lang, row.hours)}` : does, tel: telHref(row.dial) }];
  });
  return {
    id: `help-${crypto.randomUUID()}`, lang, kind: "help", tag: "help", title: t(lang, "agentBoardTitleHelp"), say: hook.say, numbers,
    chips: [{ label: t(lang, "agentBoardChipHelp"), path: "/help" }], more: "/help",
  };
}
