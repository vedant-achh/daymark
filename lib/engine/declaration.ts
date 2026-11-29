import { declText } from "../i18n/declaration.ts";
import { t } from "../i18n.ts";
import { printText } from "../i18n/print.ts";
import { signText } from "../i18n/signers.ts";
import type { BoardPack } from "../packs/board.ts";
import { type Answers, packFrame, parseSigner } from "./board-pack.ts";
import { todayIST } from "./dates.ts";
import { type DocDraft, type DocPage, receiptOf } from "./document.ts";
import { sha256Hex } from "./hash.ts";
import { boardDays, inEffect } from "./projections.ts";
import { BLANK, dayLabel } from "./sign-pages.ts";
import { canonical, normalize } from "./text.ts";
import { type Lang, LATE_AFTER_DAYS, type RecordView } from "./types.ts";
import { type VouchedDays, vouchPrintLine } from "./vouch.ts";

export type ReviewCoworker = { id: string; name: string; phone: string | null };
export type ReviewEmployer = { id: string; name: string; phone: string | null; sites: string[];
  from: string; to: string; days: number; lateDays: number; coworkers: ReviewCoworker[]; vouches: VouchedDays[] };
export type Review = { reason: string | null; total: number; window: { from: string; to: string };
  employers: ReviewEmployer[]; late: { seq: number; date: string; employer: string; lateByDays: number }[];
  recordBegan: string; lastReceipt: string | null; reviewHash: string };

// The worker's days with each construction employer in the 12 months, for the worker to check before they make the Self
// Declaration (§5.2). Null when the pack asks for no one to sign first and the worker hasn't said no one will, with a
// reason. A date worked for two employers counts once in the total and under each of them.
export function declarationReview(view: RecordView, answers: Answers, today: string, pack: BoardPack,
  coworkers: Record<string, ReviewCoworker[]> = {}, vouches: Record<string, VouchedDays[]> = {}): Review | null {
  const signer = parseSigner(answers.signer ?? "", view.employers.map((e) => e.id));
  const reason = answers.noSignReason ?? null;
  if (pack.statementNeedsNoSigner && !(signer?.kind === "none" && reason !== null)) return null;

  const { count, from, to } = boardDays(view, today);
  const construction = new Map(view.employers.flatMap((e) => (e.kind === "construction" ? [[e.id, e] as const] : [])));
  const dates = new Map<string, Map<string, boolean>>(); // employer id -> date -> logged late
  const late: Review["late"] = [];
  for (const { seq, body, entry } of inEffect(view.entries)) {
    const employer = construction.get(body.employerId);
    if (!employer || body.kind !== "work" || body.person !== undefined || body.date < from || body.date > to) continue;
    const isLate = entry.lateByDays > LATE_AFTER_DAYS;
    const days = dates.get(employer.id) ?? new Map<string, boolean>();
    days.set(body.date, (days.get(body.date) ?? false) || isLate);
    dates.set(employer.id, days);
    if (isLate) late.push({ seq, date: body.date, employer: employer.name, lateByDays: entry.lateByDays });
  }

  const employers = [...dates].flatMap(([id, days]): ReviewEmployer[] => {
    const employer = construction.get(id);
    const sorted = [...days.keys()].sort();
    const first = sorted.at(0);
    const last = sorted.at(-1);
    if (!employer || !first || !last) return [];
    return [{ id, name: employer.name, phone: employer.phone, sites: employer.site ? [employer.site] : [], from: first, to: last,
      days: days.size, lateDays: [...days.values()].filter(Boolean).length, coworkers: coworkers[id] ?? [], vouches: vouches[id] ?? [] }];
  }).toSorted((a, b) => b.days - a.days || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

  const firstEntry = view.entries.reduce<RecordView["entries"][number] | null>((a, e) => (a && a.seq < e.seq ? a : e), null);
  const lastReceipt = receiptOf(view);
  const recordBegan = todayIST(new Date(Date.parse(firstEntry?.receivedAt ?? `${today}T00:00:00Z`)));
  return {
    reason, total: count, window: { from, to }, employers,
    late: late.toSorted((a, b) => a.date.localeCompare(b.date) || a.seq - b.seq),
    recordBegan, lastReceipt,
    // Everything the document renders: each employer's details, the window, total, reason, father's and worker's names, and
    // the record's last receipt, and each employer's co-workers. A change to any of them moves it.
    reviewHash: sha256Hex(canonical({
      employers: employers.map((e) => [e.id, e.name, e.phone, e.sites, e.from, e.to, e.days, e.lateDays, e.coworkers.map((c) => c.id),
        e.vouches.map((v) => [v.name, v.count, v.at, v.last4])]),
      window: [from, to], total: count, reason, father: answers.fatherName ?? null, worker: view.worker.name,
      recordBegan, lastReceipt,
    })),
  };
}

// True only when the worker's own words hold the button's words, as whole words once both are normalised. A plain "yes"
// is not enough (§7.2).
export function saidChecked(said: string, lang: Lang): boolean {
  const label = normalize(t(lang, "declButton"));
  return label !== "" && ` ${normalize(said)} `.includes(` ${label} `);
}

// The Self Declaration (§5.2, §9): the reason, the worker's statement, each employer, how it was checked and the lines the
// worker signs. The page is in the office's language, with a copy in the worker's when that differs; the title and share
// line are in `lang`. `checked` says how the worker confirmed and how the warning reached them.
export function declarationDocument(review: Review, pack: BoardPack, view: RecordView, answers: Answers, now: Date, lang: Lang,
  checked: { how: "tap" | "words"; warning: "spoken" | "shown" }): DocDraft {
  const frame = packFrame(pack, pack.officeLang);
  const page = (pageLang: Lang): DocPage => {
    const s = (key: Parameters<typeof declText>[1], vars?: Record<string, string | number>) => declText(pageLang, key, vars);
    return { lang: pageLang, heading: s("declDocTitle"), blocks: [
      ...(review.reason ? [{ kind: "text" as const, text: s("declDocReason", { reason: review.reason }) }] : []),
      { kind: "text", text: s("declStatement", { name: view.worker.name, father: answers.fatherName ?? BLANK,
        from: dayLabel(review.window.from, pageLang), to: dayLabel(review.window.to, pageLang), total: review.total }) },
      { kind: "table", columns: [s("declColEmployer"), s("declColPhone"), s("declColSite"), s("declColFrom"), s("declColTo"),
        s("declColDays"), s("declColLate"), s("declColCoworkers")],
        rows: review.employers.map((e) => [e.name, e.phone ?? s("declNoPhone"), e.sites.join(", "), dayLabel(e.from, pageLang),
          dayLabel(e.to, pageLang), String(e.days), String(e.lateDays),
          // Full numbers: the board would call them. The share text below leaves them out.
          // A co-worker's yes follows, in their own name and with the time it was given.
          [e.coworkers.map((c) => (c.phone ? `${c.name} ${c.phone}` : c.name)).join(", "),
            ...e.vouches.map((v) => vouchPrintLine(pageLang, v, dayLabel(v.at, pageLang)))].filter((part) => part !== "").join("; ")]) },
      { kind: "text", text: s("declDocBegan", { date: dayLabel(review.recordBegan, pageLang) }) },
      { kind: "text", text: s("declHow", { date: dayLabel(todayIST(now), pageLang),
        warned: s(checked.warning === "spoken" ? "declWarnSpoken" : "declWarnShown") }) },
      { kind: "sign", lines: [signText(pageLang, "signAffPlace"), signText(pageLang, "signLineDate"), signText(pageLang, "signAffSign")] },
      frame.help,
    ] };
  };
  const share = [declText(lang, "declShare", { total: review.total, from: dayLabel(review.window.from, lang), to: dayLabel(review.window.to, lang) }),
    ...review.employers.map((e) => declText(lang, "declShareEmployer", { name: e.name, days: e.days }))].join(" ");
  return {
    kind: "board_declaration", lang, title: declText(lang, "declDocTitle"), coversFrom: review.window.from, coversTo: review.window.to,
    lastReceipt: review.lastReceipt,
    model: {
      asOf: frame.asOf, note: frame.note,
      pages: (lang === pack.officeLang ? [lang] : [pack.officeLang, lang]).map(page),
      footer: printText(pack.officeLang, "printFooter"), share,
    },
  };
}
