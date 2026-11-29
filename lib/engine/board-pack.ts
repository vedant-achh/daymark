import { packText } from "../i18n/board-pack.ts";
import { printText } from "../i18n/print.ts";
import type { BoardPack, FieldId, PartId } from "../packs/board.ts";
import { ANSWERABLE, YES_NO } from "../packs/board.ts";
import { addDays, todayIST } from "./dates.ts";
import { type DocBlock, type DocDraft, type DocPage, receiptOf } from "./document.ts";
import { boardDays, inEffect } from "./projections.ts";
import { LOCALE } from "./languages.ts";
import { isSkill } from "./min-wage.ts";
import { asciiDigits } from "./text.ts";
import type { Employer, Lang, RecordView } from "./types.ts";
import { isStorable } from "./validate.ts";

export type Answers = Record<string, string>;
// The six parts of a permanent address, as the age affidavit has them.
export const PERM_FIELDS = ["permVillage", "permPostOffice", "permPoliceStation", "permTehsil", "permDistrict", "permState"] as const;
export type Signer = { kind: "employer"; ids: string[] } | { kind: "union" | "officer" | "local_body" } | { kind: "none" };
export type PackField = { id: FieldId; value: string | null; source: "record" | "said" | "portal"; missing: boolean };
export type PackView = {
  pack: BoardPack; fields: PackField[]; filled: number; fillable: number; next: FieldId | null;
  days: number; window: { from: string; to: string };
  lastEmployer: { id: string; name: string; days: number; site: string | null; phone: string | null } | null;
  // Every construction employer with counted days in the window, most days first: who can sign.
  employers: { id: string; name: string; days: number; site: string | null; phone: string | null }[];
  signer: Signer | null; noSignReason: string | null;
  parts: { id: PartId; state: "ready" | "needs" | "not_needed" | "locked" }[];
};

// The construction employer with the latest counted day in the window, with the days counted there. A co-worker's day
// and work at an employer of kind other never count, as in boardDays.
function lastEmployerOf(view: RecordView, from: string, to: string): PackView["lastEmployer"] {
  const dates = new Map<string, Set<string>>();
  for (const { body } of inEffect(view.entries)) {
    if (body.kind !== "work" || body.person !== undefined || body.date < from || body.date > to) continue;
    const days = dates.get(body.employerId) ?? new Set<string>();
    days.add(body.date);
    dates.set(body.employerId, days);
  }
  let best: { employer: Employer; days: Set<string>; latest: string } | null = null;
  for (const employer of view.employers) {
    const days = dates.get(employer.id);
    if (employer.kind !== "construction" || !days) continue;
    const latest = [...days].sort().at(-1) ?? "";
    if (!best || latest > best.latest) best = { employer, days, latest };
  }
  return best && { id: best.employer.id, name: best.employer.name, days: best.days.size, site: best.employer.site, phone: best.employer.phone };
}

// The days the worker's own work was logged in the window, by employer: each date with "full" when any entry that day was
// a full day. A co-worker's day never counts, as in boardDays.
export function workDays(view: RecordView, from: string, to: string): Map<string, Map<string, "full" | "half">> {
  const byEmployer = new Map<string, Map<string, "full" | "half">>();
  for (const { body } of inEffect(view.entries)) {
    if (body.kind !== "work" || body.person !== undefined || body.date < from || body.date > to) continue;
    const dates = byEmployer.get(body.employerId) ?? new Map<string, "full" | "half">();
    dates.set(body.date, dates.get(body.date) === "full" ? "full" : body.part);
    byEmployer.set(body.employerId, dates);
  }
  return byEmployer;
}

function signerEmployers(view: RecordView, from: string, to: string): PackView["employers"] {
  const days = workDays(view, from, to);
  return view.employers
    .flatMap((e) => (e.kind === "construction" && days.has(e.id) ? [{ id: e.id, name: e.name, days: days.get(e.id)?.size ?? 0, site: e.site, phone: e.phone }] : []))
    .toSorted((a, b) => b.days - a.days || a.name.localeCompare(b.name));
}

export function parseSigner(text: string, employerIds: string[]): Signer | null {
  const said = text.trim();
  if (said === "union" || said === "officer" || said === "local_body") return { kind: said };
  if (said === "none") return { kind: "none" };
  if (!said.startsWith("employer:")) return null;
  const ids = said.slice("employer:".length).split(",");
  return new Set(ids).size === ids.length && ids.every((id) => employerIds.includes(id)) ? { kind: "employer", ids } : null;
}

// The pack as the worker sees it: each field's value and where it came from, the count of what Daymark can fill, and
// the state of each part. A field marked "portal" is shown and never counted.
export function boardPack(view: RecordView, answers: Answers, today: string, pack: BoardPack): PackView {
  const { count, from, to } = boardDays(view, today);
  const last = lastEmployerOf(view, from, to);
  const said = (id: string): string | null => answers[id] ?? null;
  const valueOf = (id: FieldId): { value: string | null; source: "record" | "said" } => {
    switch (id) {
      case "name": return { value: view.worker.name, source: "record" };
      case "lastEmployer": return { value: last?.name ?? null, source: "record" };
      case "lastEmployerDays": return { value: last ? String(last.days) : null, source: "record" };
      case "workplaceAddress": return last?.site ? { value: last.site, source: "record" } : { value: said(id), source: "said" };
      case "employerPhone": return { value: last?.phone ?? null, source: "record" };
      case "employerAddress": return { value: last ? said(`employerAddress:${last.id}`) : null, source: "said" };
      case "dob": return { value: view.worker.dob, source: "record" };
      default: return { value: said(id), source: "said" };
    }
  };
  const fields = pack.fields.map((spec): PackField & { counted: boolean } => {
    if (spec.source === "portal") return { id: spec.id, value: null, source: "portal", missing: false, counted: false };
    const { value, source } = valueOf(spec.id);
    return { id: spec.id, value, source, missing: value === null, counted: !spec.optional };
  });
  const countable = fields.filter((f) => f.counted);
  const filled = countable.filter((f) => !f.missing).length;
  // The ring goes to the first missing field the worker can answer: not a record-only one, and not an employer's phone
  // or address when there's no employer to save them on.
  const first = countable.find((f) => f.missing && ANSWERABLE.includes(f.id)
    && (last !== null || (f.id !== "employerAddress" && f.id !== "employerPhone")));

  const signer = parseSigner(said("signer") ?? "", view.employers.map((e) => e.id));
  const noSignReason = said("noSignReason");
  const agePapers = said("hasAgePapers");
  const state = (id: PartId): PackView["parts"][number]["state"] => {
    switch (id) {
      case "sheet": return filled === countable.length ? "ready" : "needs";
      case "sign": return signer === null ? "needs" : signer.kind === "none" ? "not_needed" : "ready";
      case "statement": return pack.statementNeedsNoSigner && !(signer?.kind === "none" && noSignReason !== null) ? "locked" : "ready";
      case "affidavit":
        return agePapers === "yes" ? "not_needed"
          : agePapers === "no" && view.worker.dob !== null && PERM_FIELDS.every((id) => said(id) !== null) ? "ready" : "needs";
    }
  };
  return {
    pack, fields: fields.map(({ counted: _, ...field }) => field), filled, fillable: countable.length,
    next: first?.id ?? null, days: count, window: { from, to }, lastEmployer: last, employers: signerEmployers(view, from, to),
    signer, noSignReason,
    parts: pack.parts.map((id) => ({ id, state: state(id) })),
  };
}

// C0 and C1 controls and the Bidi controls, which make text show one way and read another. ZWNJ and ZWJ, which Indian
// scripts need, are allowed. The same set as an employer's fields (lib/record/record.ts).
const HIDDEN = /[\u0000-\u001F\u007F-\u009F؜‎‏‪-‮⁦-⁩]/u;
// The ages a date of birth may give, here and in Settings (lib/engine/setting.ts).
export const DOB_AGES = { min: 14, max: 100 };

export const wholeYears = (dob: string, today: string): number =>
  Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0);

// One answer, checked before it's stored. An Aadhaar-length run of digits is refused whatever the field (S4).
export function checkPackAnswer(field: string, value: unknown, employers: Pick<Employer, "id">[], today: string = todayIST(new Date())):
  { ok: true; field: string; value: string } | { ok: false; problem: "bad_field" | "bad_value" | "number_refused" } {
  const bad = (problem: "bad_field" | "bad_value" | "number_refused") => ({ ok: false, problem }) as const;
  // The level of work for the minimum wage check: one of three fixed words, kept with the pack's answers.
  if (field === "skill") return typeof value === "string" && isSkill(value.trim()) ? { ok: true, field, value: value.trim() } as const : bad("bad_value");
  if (!(ANSWERABLE as readonly string[]).includes(field)) return bad("bad_field");
  if (typeof value !== "string") return bad("bad_value");
  const text = value.trim().normalize("NFC");
  if (text.length < 1 || text.length > 200 || !isStorable(text) || HIDDEN.test(text)) return bad("bad_value");
  // A phone's +91 or 0 in front of 10 digits comes off first; a bare 91 stays, since an Aadhaar number can start with it.
  // Any separator between digits (space, hyphen, dot, slash, underscore, comma) is taken out first, so a number can't be
  // split to get past the check. A phone keeps its +, so only spaces and hyphens go. A signer holds the worker's own
  // employer ids, which parseSigner checks, and a uuid can hold 12 digits in a row.
  const digits = field === "employerPhone" ? asciiDigits(text).replace(/[\s-]/g, "")
    : asciiDigits(text).replace(/(?<=\d)[^\p{L}\p{N}]+(?=\d)/gu, "");
  const bare = field === "employerPhone" ? digits.replace(/^(?:\+91|0)(?=\d{10}$)/, "") : digits;
  if (field !== "signer" && /\d{12,}/.test(bare)) return bad("number_refused");
  const ok = (stored: string) => ({ ok: true, field, value: stored }) as const;
  if (field === "employerPhone") {
    const dial = asciiDigits(text);
    return /^[\d+ ]{1,20}$/.test(dial) && /\d/.test(dial) ? ok(dial) : bad("bad_value");
  }
  if ((YES_NO as readonly string[]).includes(field)) return text === "yes" || text === "no" ? ok(text) : bad("bad_value");
  if (field === "dob") {
    const real = /^\d{4}-\d{2}-\d{2}$/.test(text) && addDays(text, 0) === text;
    const age = real ? wholeYears(text, today) : -1;
    return age >= DOB_AGES.min && age <= DOB_AGES.max ? ok(text) : bad("bad_value");
  }
  if (field === "signer") return parseSigner(text, employers.map((e) => e.id)) ? ok(text) : bad("bad_value");
  return ok(text);
}

const PART_HEADINGS = { work: "packSecWork", personal: "packSecPersonal", other: "packSecOther" } as const;
const TAGS = { record: "record", said: "said", portal: "portal" } as const;
type FieldRow = Extract<DocBlock, { kind: "fields" }>["rows"][number];

// What a field reads as in a language: yes and no spelled out, a date written long. Null for a missing value or a portal field.
export function fieldText(field: Pick<PackField, "id" | "value">, lang: Lang): string | null {
  if (field.value === null) return null;
  if (field.value === "yes" || field.value === "no") return packText(lang, field.value === "yes" ? "packYes" : "packNo");
  if (field.id === "dob") {
    return new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(Date.parse(`${field.value}T00:00:00Z`)).replaceAll("॰", "");
  }
  return field.value;
}

// Every board document takes its as-of line or note, and its closing help numbers, from here.
export function packFrame(pack: BoardPack, lang: Lang): { asOf: string | null; note: string | null; help: DocBlock } {
  return {
    asOf: pack.asOf && packText(lang, pack.asOf),
    note: pack.note && packText(lang, pack.note),
    help: { kind: "fields", rows: pack.help.map((h) => ({ label: packText(lang, h.label), value: h.number })) },
  };
}

// The copy sheet as pages: in the office's language first, then, when the worker's differs, a copy in theirs. A missing
// field prints as a blank tagged "you haven't said yet".
export function sheetDocument(pv: PackView, view: RecordView, now: Date, lang: Lang): DocDraft {
  const { pack } = pv;
  const page = (pageLang: Lang): DocPage => {
    const blocks: DocBlock[] = [];
    for (const section of ["work", "personal", "other"] as const) {
      const rows = pack.fields.flatMap((spec, i): FieldRow[] => {
        const field = pv.fields[i];
        if (spec.section !== section || !field) return [];
        const label = packText(pageLang, spec.label);
        if (field.source === "portal") return [{ label, value: "", tag: TAGS.portal }];
        const value = fieldText(field, pageLang);
        return [value === null ? { label, value: packText(pageLang, "packMissing") } : { label, value, tag: TAGS[field.source] }];
      });
      blocks.push({ kind: "text", text: packText(pageLang, PART_HEADINGS[section]) }, { kind: "fields", rows });
    }
    if (pack.uploads) {
      blocks.push({ kind: "table", columns: [packText(pageLang, "packUploads")], rows: pack.uploads.map((key) => [packText(pageLang, key)]) });
    }
    blocks.push({ kind: "text", text: packText(pageLang, pack.bring) }, { kind: "text", text: packText(pageLang, pack.go) },
      packFrame(pack, pageLang).help);
    return { lang: pageLang, heading: packText(pageLang, pack.partLabels.sheet ?? pack.title), blocks };
  };
  const frame = packFrame(pack, pack.officeLang);
  return {
    kind: "board_sheet", lang, title: packText(lang, pack.title), coversFrom: pv.window.from, coversTo: pv.window.to,
    lastReceipt: receiptOf(view),
    model: {
      asOf: frame.asOf, note: frame.note,
      pages: (lang === pack.officeLang ? [lang] : [pack.officeLang, lang]).map(page),
      footer: printText(pack.officeLang, "printFooter"),
      share: pv.lastEmployer ? packText(lang, "packShare", { days: pv.days, name: pv.lastEmployer.name })
        : packText(lang, "packShareNone", { days: pv.days }),
    },
  };
}
