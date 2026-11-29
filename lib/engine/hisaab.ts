import * as strings from "../i18n/hisaab.ts";
import * as reply from "../i18n/hisaab-reply.ts";
import { printText } from "../i18n/print.ts";
import { dateLabel, rangePhrase } from "./dates.ts";
import { type DocBlock, type DocDraft, receiptOf } from "./document.ts";
import { LOCALE } from "./languages.ts";
import { rupees } from "./money.ts";
import { balances, dayPay, inEffect } from "./projections.ts";
import type { Lang, RecordView } from "./types.ts";

const SHARE_LIMIT = 1000;
const tables = { hi: strings.hi, en: strings.en, ta: strings.ta };
const replyTables = { hi: reply.hi, en: reply.en, ta: reply.ta };

// The document's own strings, in the page's language as printText reads them: a language with no table reads in English.
function text(lang: Lang, key: keyof typeof strings.hi, vars: Record<string, string | number> = {}): string {
  const message = tables[lang === "hi" || lang === "ta" ? lang : "en"][key];
  const template = typeof message === "string" ? message
    : new Intl.PluralRules(LOCALE[lang]).select(Number(vars.count)) === "one" ? message.one : message.other;
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => String(vars[name] ?? placeholder));
}

// The hisaab's share text with the employer's reply link on the end. The link is added after the text is cut to its limit,
// so a long week can't cut it off.
export function withReplyLink(draft: DocDraft, url: string): DocDraft {
  const table = replyTables[draft.lang === "hi" || draft.lang === "ta" ? draft.lang : "en"];
  const line = String(table.hisaabShareLink).replace("{url}", url);
  return { ...draft, model: { ...draft.model, share: `${draft.model.share}\n${line}` } };
}

// The only URL built from record text. The origin is fixed and the text is encoded whole.
export const waLink = (message: string): string => `https://wa.me/?text=${encodeURIComponent(message)}`;

// One employer's week as the worker sends it to their own WhatsApp (B9): each day with its pay, what came in and went
// out that week, and what is still owed in all. Null when the week has no day of the worker's own work for that employer.
export function weeklyHisaab(view: RecordView, employerId: string, week: { monday: string; saturday: string }, lang: Lang): DocDraft | null {
  const employer = view.employers.find((e) => e.id === employerId);
  const here = inEffect(view.entries).filter((x) => x.body.employerId === employerId && x.body.date >= week.monday && x.body.date <= week.saturday);
  const days = here.flatMap((x) => (x.body.kind === "work" && x.body.person === undefined ? [{ ...x, body: x.body }] : []))
    .toSorted((a, b) => a.body.date.localeCompare(b.body.date) || a.seq - b.seq);
  const balance = balances(view).byEmployer.find((b) => b.employerId === employerId);
  if (!employer || !balance || days.length === 0) return null;

  const pay = (x: (typeof days)[number]): number => dayPay(x.body) + (x.body.overtimePaise ?? 0);
  const total = (kind: "payment" | "advance" | "deduction"): number =>
    here.reduce((sum, x) => sum + (x.body.kind === kind ? x.body.amountPaise : 0), 0);
  const earned = days.reduce((sum, x) => sum + pay(x), 0);
  const [paid, advance, deduction] = [total("payment"), total("advance"), total("deduction")];
  const owed = balance.owedPaise;
  const dayCount = new Set(days.map((x) => x.body.date)).size;
  const range = rangePhrase(week.monday, week.saturday, lang, false);
  const title = text(lang, "hisaabTitle", { employer: employer.name });
  const receipt = receiptOf(view);
  if (receipt === null) throw new Error("weeklyHisaab: a week with days has no newest receipt");

  const rows: Array<{ label: string; value: string }> = [
    { label: text(lang, "hisaabEarned"), value: rupees(earned) },
    { label: text(lang, "hisaabPaid"), value: rupees(paid) },
    { label: text(lang, "hisaabAdvance"), value: rupees(advance) },
    ...(deduction > 0 ? [{ label: text(lang, "hisaabDeduction"), value: rupees(deduction) }] : []),
    owed >= 0 ? { label: text(lang, "hisaabOwed"), value: rupees(owed) } : { label: text(lang, "hisaabOverpaid"), value: rupees(-owed) },
  ];
  const blocks: DocBlock[] = [
    { kind: "table", columns: [printText(lang, "printColDate"), printText(lang, "printColWhat"), printText(lang, "printColAmount")],
      rows: days.map((x) => [dateLabel(x.body.date, lang), printText(lang, x.body.part === "full" ? "printFull" : "printHalf"), rupees(pay(x))]) },
    { kind: "fields", rows: rows.map((row) => ({ ...row, tag: "record" as const })) },
  ];

  const share = [
    text(lang, "hisaabShareHead", { employer: employer.name, range }),
    text(lang, "hisaabShareDays", { count: dayCount, earned: rupees(earned) }),
    text(lang, "hisaabSharePaid", { paid: rupees(paid) }),
    text(lang, "hisaabShareAdvance", { advance: rupees(advance) }),
    owed >= 0 ? text(lang, "hisaabShareOwed", { owed: rupees(owed) }) : text(lang, "hisaabShareOverpaid", { owed: rupees(-owed) }),
    text(lang, "hisaabShareReceipt", { code: receipt }),
  ].join("\n").slice(0, SHARE_LIMIT);

  return {
    kind: "hisaab", lang, title, coversFrom: week.monday, coversTo: week.saturday, lastReceipt: receipt,
    model: { asOf: null, note: null, pages: [{ lang, heading: title, blocks }], footer: printText(lang, "printFooter"), share },
  };
}
