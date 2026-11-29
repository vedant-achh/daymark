import { todayIST, whenPhrase } from "../../engine/dates.ts";
import { spokenRupees } from "../../engine/money.ts";
import { balances } from "../../engine/projections.ts";
import type { Lang, RecordView } from "../../engine/types.ts";
import { screenLang, t } from "../../i18n.ts";

// What get_balance tells the agent: a line to read out, with every amount in words, and the figures behind it. Amounts
// the agent may restate are in rupees under a `_rupees` key. `days` counts the days worked, a half day as one.
// `lastPayment` is the sentence about the last payment, or null.
export type BalanceSay = { say: string; days: number; rate_rupees: number | null; lastPayment: string | null };

// The balance of one employer, or of all of them when `employerId` is null. The caller has checked that the employer is
// the worker's own. The rate is the engine's, from balances(), which is what the employer screen shows too.
export function balanceSay(view: RecordView, employerId: string | null, now: Date, lang: Lang): BalanceSay {
  const screen = screenLang(lang);
  const spoken = (paise: number) => spokenRupees(paise, screen);
  const { byEmployer, totalOwedPaise } = balances(view);
  const mine = employerId === null ? byEmployer : byEmployer.filter((b) => b.employerId === employerId);
  const employer = view.employers.find((e) => e.id === employerId);
  if (employerId !== null && (mine.length !== 1 || !employer)) throw new Error("balanceSay: not one of the worker's employers");

  const last = mine.flatMap((b) => (b.lastPayment ? [b.lastPayment] : [])).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const lastPayment = last
    ? t(lang, "agentLookLast", { when: whenPhrase(last.date, todayIST(now), screen, true), amount: spoken(last.amountPaise) })
    : null;
  const sum = (pick: (b: (typeof mine)[number]) => number) => mine.reduce((total, b) => total + pick(b), 0);
  const figures = { days: sum((b) => b.fullDays + b.halfDays), lastPayment };

  if (employer?.kind === "platform") {
    const [b] = mine;
    return { say: t(lang, "agentLookPlatform", { name: employer.name, count: b?.platformDays ?? 0,
      amount: spoken(b?.earnedPaise ?? 0) }), days: b?.platformDays ?? 0, rate_rupees: null, lastPayment: null };
  }
  const owedPaise = employer ? (mine[0]?.owedPaise ?? 0) : totalOwedPaise;
  const owedSay = employer
    ? t(lang, owedPaise > 0 ? "agentLookOwed" : owedPaise === 0 ? "agentLookSettled" : "agentLookMore",
      { name: employer.name, amount: spoken(Math.abs(owedPaise)) })
    : t(lang, owedPaise > 0 ? "agentLookAllOwed" : "agentLookAllSettled", { amount: spoken(owedPaise) });
  const ratePaise = employer ? (mine[0]?.ratePaise ?? null) : null;
  return { ...figures, say: [owedSay, lastPayment].filter((s) => s !== null).join(" "),
    rate_rupees: ratePaise === null ? null : ratePaise / 100 };
}

const SETTLEMENT = "settlement";
const encode = encodeURIComponent;

// The path of each screen open_screen can name, or null for a screen that is unknown or lacks the id it needs. `filter`
// is a search for the Log and "settlement" for an employer's screen, which opens the settlement panel on it.
export function screenPath(screen: string, id?: string, filter?: string): string | null {
  const words = filter?.trim().slice(0, 80);
  switch (screen) {
    case "home": return "/";
    case "log": return words ? `/log?q=${encode(words)}` : "/log";
    case "entry": return id && /^\d{1,9}$/.test(id) ? `/log?entry=${id}` : null;
    case "employers": return "/employers";
    case "employer": return id ? `/employer/${encode(id)}${words === SETTLEMENT ? `?check=${SETTLEMENT}` : ""}` : null;
    case "board": return "/board";
    case "board_pack": return "/board/pack";
    case "declaration_review": return "/board/pack/declaration";
    case "documents": return "/documents";
    case "document": return id ? `/documents/${encode(id)}` : null;
    case "help": return "/help";
    case "settings": return "/settings";
    case "privacy": return "/privacy";
    case "about": return "/about";
    default: return null;
  }
}
