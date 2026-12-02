import type { BaseBody, EmployerKind, EntryBody, EntryKind, Part, RecordView, Work } from "./types.ts";
import { LATE_AFTER_DAYS } from "./types.ts";
import { addDays, datesFrom, daysBetween, todayIST } from "./dates.ts";
import { parseRupees } from "./money.ts";
import { normalize } from "./text.ts";
import { inEffect } from "./projections.ts";
import type { InEffect } from "./projections.ts";
import { packs } from "../packs.ts";

export type EmployerRef = { id: string } | { newName: string };
export type BaseItem =
  | { kind: "work"; employer: EmployerRef; date: string; to?: string; part?: Part; hours?: number;
      rate?: string | number; overtime?: string | number; person?: string; note?: string }
  | { kind: "platform_day"; employer: EmployerRef; date: string; to?: string; earned?: string | number; note?: string }
  | { kind: "payment" | "advance" | "deduction"; employer: EmployerRef; date: string; amount: string | number; note?: string };
export type ItemInput = BaseItem | { kind: "fix"; of: number; item: BaseItem } | { kind: "removal"; of: number; reason: string };
export type CardInput = { items: ItemInput[] }; // hand entry sends one item; the agent may send several
export const NEW_EMPLOYER = "new";
export type Warning = { code: "unusual_amount"; item: number; usualPaise: number } | { code: "late"; days: number }
  // A payment, advance or deduction like one already in the record (or earlier on this card): same employer, day, kind and amount.
  // Only a warning, since two real payments can match.
  | { code: "repeat"; item: number };
export type Draft = { input: CardInput; bodies: EntryBody[]; newEmployer: { name: string; kind: EmployerKind } | null;
  remembered: Array<{ item: number; field: "rate" }>; warnings: Warning[] };
export type ProblemCode = "bad_input" | "too_many_items" | "mixed_fix" | "date_invalid" | "future_date"
  | "range_reversed" | "range_too_long" | "rate_required" | "rate_out_of_range" | "amount_invalid"
  | "amount_out_of_range" | "hours_out_of_range" | "employer_unknown" | "name_invalid" | "kind_not_in_pack"
  | "duplicate" | "not_in_effect" | "reason_required" | "name_taken" // name_taken: Task 12's employer limits
  | "too_many_days" | "too_many_waiting" | "transcript_too_long" | "conversation_id_invalid";
export type Problem = { code: ProblemCode; item?: number; field?: string; seq?: number };

const MAX_ITEMS = 8;
const MAX_RANGE_DAYS = 31;
// Day bodies on one card: a month at two employers.
const MAX_DAYS = 62;
const MAX_HOURS = 16;
// Rupee limits for each money field.
const LIMITS = { rate: [100, 5_000], overtime: [1, 5_000], earned: [1, 20_000], amount: [1, 5_00_000] } as const;
// The fields each kind may carry. Any other field that is present is refused rather than dropped.
const MONEY_FIELDS = ["kind", "employer", "date", "amount", "note"];
const FIELDS: Record<EntryKind, readonly string[]> = {
  work: ["kind", "employer", "date", "to", "part", "hours", "rate", "overtime", "person", "note"],
  platform_day: ["kind", "employer", "date", "to", "earned", "note"],
  payment: MONEY_FIELDS,
  advance: MONEY_FIELDS,
  deduction: MONEY_FIELDS,
  fix: ["kind", "of", "item"],
  removal: ["kind", "of", "reason"],
};
const BASE_KINDS: ReadonlySet<unknown> = new Set(["work", "platform_day", "payment", "advance", "deduction"]);

const isNil = (value: unknown) => value === undefined || value === null;
// Null and undefined are absent. In these fields so is a string that is empty once trimmed, so a blank can't
// stand for a figure. A blank person or amount is still refused.
const BLANK_IS_ABSENT: ReadonlySet<string> = new Set(["to", "part", "hours", "rate", "overtime", "earned", "note"]);
const isAbsent = (raw: Record<string, unknown>, key: string) => {
  const value = raw[key];
  return isNil(value) || (BLANK_IS_ABSENT.has(key) && typeof value === "string" && value.trim() === "");
};
// Text Postgres can store in a text or jsonb column, which takes neither U+0000 nor an unpaired surrogate.
export const isStorable = (text: string) => text.isWellFormed() && !text.includes("\u0000");
// What a card carries beside its items, from the agent: its conversation id, at most 128 printable ASCII characters,
// and what it heard, at most 2,000 characters. Each has a cap, so one request can't fill the record.
export function metaProblems(conversationId: string | undefined, transcript: string | undefined): Problem[] {
  const problems: Problem[] = [];
  if (transcript !== undefined && transcript.length > 2_000) problems.push({ code: "transcript_too_long", field: "transcript" });
  if (conversationId !== undefined && !/^[!-~]{1,128}$/.test(conversationId))
    problems.push({ code: "conversation_id_invalid", field: "conversationId" });
  return problems;
}
// An object such as JSON.parse returns: not null, and not an array.
export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isBaseKind = (value: unknown): value is BaseBody["kind"] => BASE_KINDS.has(value);
// A real YYYY-MM-DD date. Date.parse rolls 30 Feb over to 2 Mar, so the date must also survive the round trip. Nothing
// before 2000 is a day anyone worked: 0000-01-01 is a valid JS date that Postgres's date column refuses (a 500 at confirm).
const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= "2000-01-01" && !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value;

// The dates a work or platform item covers, read from its date and its `to` as given: the date alone when `to` is
// absent, else every date from one to the other. validate expands a range with it and readBack groups the draft's
// bodies with it, so the two can't disagree about a blank `to`.
export function datesOf(item: { date: string; to?: unknown }): string[] {
  return isAbsent(item, "to") ? [item.date] : datesFrom(item.date, String(item.to));
}

// A day of work is one employer, date and person; no person is the worker's own day.
export const dayKey = (employerId: string, date: string, person: string | undefined) =>
  JSON.stringify([employerId, date, person === undefined ? null : normalize(person)]);

// Whether two days are the same person's. No person matches no person.
const samePerson = (a: string | undefined, b: string | undefined) =>
  a === undefined || b === undefined ? a === b : normalize(a) === normalize(b);

// The rate on the employer's work entry in effect with the latest date on or before `date`, failing that the latest
// overall. `live` is in seq order, so a tie on date goes to the higher seq. The person's own days there come first,
// and only a person with none there gets the rate from everyone's.
function rememberedRate(live: InEffect[], employerId: string, date: string, person: string | undefined): number | null {
  const work = live.flatMap(({ body }) => (body.kind === "work" && body.employerId === employerId ? [body] : []));
  const own = work.filter((w) => samePerson(w.person, person));
  const days = own.length > 0 ? own : work;
  const latest = (list: Work[]) => list.reduce<Work | null>((a, b) => (a === null || b.date >= a.date ? b : a), null);
  return (latest(days.filter((w) => w.date <= date)) ?? latest(days))?.ratePaise ?? null;
}

export function validate(input: unknown, view: RecordView, now: Date):
  { ok: true; draft: Draft } | { ok: false; problems: Problem[] } {
  if (!isPlainObject(input)) return { ok: false, problems: [{ code: "bad_input" }] };
  const { items } = input;
  if (!Array.isArray(items) || items.length === 0) return { ok: false, problems: [{ code: "bad_input", field: "items" }] };
  if (items.length > MAX_ITEMS) return { ok: false, problems: [{ code: "too_many_items" }] };
  // A fix or a removal is alone on its card.
  if (items.length > 1 && items.some((it) => isPlainObject(it) && (it.kind === "fix" || it.kind === "removal")))
    return { ok: false, problems: [{ code: "mixed_fix" }] };
  const today = todayIST(now);
  const pack = packs[view.worker.pack];
  const live = inEffect(view.entries);
  const saved = live.flatMap(({ seq, body }) => body.kind === "work" || body.kind === "platform_day"
    ? [{ seq, key: dayKey(body.employerId, body.date, body.kind === "work" ? body.person : undefined) }] : []);
  const problems: Problem[] = [];
  const bodies: EntryBody[] = [];
  const remembered: Draft["remembered"] = [];
  const warnings: Warning[] = [];
  let newEmployer: Draft["newEmployer"] = null;

  (items as unknown[]).forEach((raw, i) => {
    const fail = (code: ProblemCode, field?: string, seq?: number): null => {
      problems.push({ code, item: i, ...(field === undefined ? {} : { field }), ...(seq === undefined ? {} : { seq }) });
      return null;
    };
    // A key the kind doesn't have is refused on its own field when present. A key whose name Postgres can't store is
    // refused whatever its value, once for the item and on no field, so the problem doesn't carry the name either.
    const refuseForeign = (raw: Record<string, unknown>, kind: EntryKind) => {
      const keys = Object.keys(raw);
      if (!keys.every(isStorable)) fail("bad_input");
      for (const key of keys.filter(isStorable)) if (!FIELDS[kind].includes(key) && !isAbsent(raw, key)) fail("bad_input", key);
    };
    const readDate = (value: unknown, field: string): string | null => {
      if (typeof value !== "string") return fail(isNil(value) ? "date_invalid" : "bad_input", field);
      if (!isDate(value)) return fail("date_invalid", field);
      return value > today ? fail("future_date", field) : value;
    };
    const readMoney = (value: unknown, field: keyof typeof LIMITS): number | null => {
      const paise = parseRupees(value);
      if (paise === null) return fail("amount_invalid", field);
      const [min, max] = LIMITS[field];
      if (paise >= min * 100 && paise <= max * 100) return paise;
      return fail(field === "rate" ? "rate_out_of_range" : "amount_out_of_range", field);
    };
    // Text the worker gave, trimmed. `code` is the problem when its length is outside 1 to `max`, or when Postgres
    // can't store it.
    const readText = (value: unknown, field: string, max: number, code: ProblemCode): string | null => {
      if (typeof value !== "string") return fail("bad_input", field);
      const text = value.trim();
      return isStorable(text) && text.length >= 1 && text.length <= max ? text : fail(code, field);
    };
    // An employer by id, or by name. A name that matches an existing name or alias is that employer. As in an item, any
    // other key is refused when present, and a key whose name Postgres can't store is refused whatever its value.
    const readEmployer = (ref: unknown): string | null => {
      if (!isPlainObject(ref)) return fail("bad_input", "employer");
      if (Object.keys(ref).some((key) => !isStorable(key) || (key !== "id" && key !== "newName" && !isAbsent(ref, key))))
        return fail("bad_input", "employer");
      const { id, newName } = ref;
      if (typeof id === "string" && isNil(newName))
        return view.employers.some((e) => e.id === id) ? id : fail("employer_unknown", "employer");
      if (!isNil(id) || typeof newName !== "string") return fail("bad_input", "employer");
      const name = readText(newName, "employer", 60, "name_invalid");
      if (name === null) return null;
      const known = view.employers.find((e) => [e.name, ...e.aliases].some((n) => normalize(n) === normalize(name)));
      if (known) return known.id;
      // One new employer per card: a second new name is refused, and the same one again shares it.
      if (newEmployer !== null && normalize(newEmployer.name) !== normalize(name)) return fail("bad_input", "employer");
      newEmployer ??= { name, kind: pack.employerKind };
      return NEW_EMPLOYER;
    };

    // A base item becomes one body per date. A fix's item stands in for the entry it replaces:
    // that entry is no duplicate, and its rate is kept.
    const readBase = (raw: Record<string, unknown>, replaced?: InEffect): BaseBody[] | null => {
      const { kind } = raw;
      if (!isBaseKind(kind)) return fail("bad_input", "kind");
      const before = problems.length;
      if (!pack.kinds.includes(kind)) fail("kind_not_in_pack", "kind");
      refuseForeign(raw, kind);
      // An optional field is undefined when absent and null when refused.
      const optional = <T>(key: string, read: (value: unknown) => T | null): T | null | undefined =>
        isAbsent(raw, key) ? undefined : read(raw[key]);
      const employerId = readEmployer(raw.employer);
      const date = readDate(raw.date, "date");
      const note = optional("note", (v) => readText(v, "note", 200, "bad_input"));
      const noted = typeof note === "string" ? { note } : {};
      if (kind === "payment" || kind === "advance" || kind === "deduction") {
        const amountPaise = readMoney(raw.amount, "amount");
        if (problems.length > before || employerId === null || date === null || amountPaise === null) return null;
        // A repeat is a money entry in effect (a fix's own entry excepted) or an earlier item on this card that matches in full.
        const same = (b: EntryBody) => b.kind === kind && b.employerId === employerId && b.date === date && b.amountPaise === amountPaise;
        if (live.some((x) => x.seq !== replaced?.seq && same(x.body)) || bodies.some(same)) warnings.push({ code: "repeat", item: i });
        return [{ kind, employerId, date, amountPaise, ...noted }];
      }
      // A work or platform day covers one date or a range of them. A fix puts one body in place of one entry.
      const to = isAbsent(raw, "to") ? date : replaced ? fail("bad_input", "to") : readDate(raw.to, "to");
      let days: string[] | null = null;
      if (date !== null && to !== null) {
        if (to < date) fail("range_reversed", "to");
        else if (daysBetween(date, to) + 1 > MAX_RANGE_DAYS) fail("range_too_long", "to");
        else days = datesOf({ date, to: raw.to });
      }
      const person = kind === "work" && !isNil(raw.person) ? readText(raw.person, "person", 60, "name_invalid") : undefined;
      // A duplicate is a day in effect, which carries its seq, or an earlier day on this card, which carries none.
      if (employerId !== null && days !== null && person !== null) {
        const onCard = new Set(bodies.flatMap((b) =>
          b.kind === "work" || b.kind === "platform_day" ? [dayKey(b.employerId, b.date, b.kind === "work" ? b.person : undefined)] : []));
        const duplicates = new Set<number | undefined>();
        for (const day of days) {
          const key = dayKey(employerId, day, person);
          const hit = saved.find((s) => s.seq !== replaced?.seq && s.key === key);
          if (hit) duplicates.add(hit.seq);
          else if (onCard.has(key)) duplicates.add(undefined);
        }
        for (const seq of duplicates) fail("duplicate", "date", seq);
      }
      if (kind === "platform_day") {
        const earnedPaise = optional("earned", (v) => readMoney(v, "earned"));
        if (problems.length > before || employerId === null || days === null || earnedPaise === null) return null;
        return days.map((day) => ({ kind, employerId, date: day, ...(earnedPaise === undefined ? {} : { earnedPaise }), ...noted }));
      }
      const part = optional("part", (v) => (v === "full" || v === "half" ? v : fail("bad_input", "part")));
      // Hours carry at most two decimal places, so the read-back can say them.
      const hours = optional("hours", (v) => (typeof v !== "number" ? fail("bad_input", "hours")
        : !(v > 0 && v <= MAX_HOURS) ? fail("hours_out_of_range", "hours")
        : Number(v.toFixed(2)) === v ? v : fail("bad_input", "hours")));
      const rate = optional("rate", (v) => readMoney(v, "rate"));
      const overtimePaise = optional("overtime", (v) => readMoney(v, "overtime"));
      // A missing rate is kept from the entry a fix replaces, or else remembered from the record.
      let ratePaise = rate;
      if (employerId !== null && date !== null && rate !== null) {
        const kept = replaced?.body.kind === "work" ? replaced.body.ratePaise : null;
        const usual = kept ?? rememberedRate(live, employerId, date, person ?? undefined);
        if (rate !== undefined) {
          if (usual !== null && rate >= 10 * usual) warnings.push({ code: "unusual_amount", item: i, usualPaise: usual });
        } else if (usual === null) fail("rate_required", "rate");
        else {
          ratePaise = usual;
          if (kept === null) remembered.push({ item: i, field: "rate" });
        }
      }
      if (problems.length > before || employerId === null || days === null || ratePaise === null || ratePaise === undefined
        || part === null || hours === null || overtimePaise === null || person === null) return null;
      // With no part, under 5 hours is a half day and anything more is a full day.
      const dayPart: Part = part ?? (hours !== undefined && hours < 5 ? "half" : "full");
      return days.map((day) => ({ kind, employerId, date: day, part: dayPart, ...(hours === undefined ? {} : { hours }), ratePaise,
        ...(overtimePaise === undefined ? {} : { overtimePaise }), ...(person === undefined ? {} : { person }), ...noted }));
    };

    if (!isPlainObject(raw)) return fail("bad_input");
    if (raw.kind !== "fix" && raw.kind !== "removal") {
      bodies.push(...(readBase(raw) ?? []));
      return;
    }
    refuseForeign(raw, raw.kind);
    const { of } = raw;
    const replaced = typeof of !== "number" || !Number.isSafeInteger(of) || of < 1 ? fail("bad_input", "of")
      : live.find((x) => x.seq === of) ?? fail("not_in_effect", "of");
    if (raw.kind === "removal") {
      const blank = isNil(raw.reason) || (typeof raw.reason === "string" && raw.reason.trim() === "");
      const reason = blank ? fail("reason_required", "reason") : readText(raw.reason, "reason", 200, "bad_input");
      if (replaced !== null && reason !== null) bodies.push({ kind: "removal", of: replaced.seq, reason });
      return;
    }
    if (!isPlainObject(raw.item)) return fail("bad_input", "item");
    // The fix's item is checked against the entry it replaces, so with no such entry it is left unchecked.
    if (replaced === null) return;
    const [body] = readBase(raw.item, replaced) ?? [];
    if (body) bodies.push({ kind: "fix", of: replaced.seq, body });
  });

  if (bodies.filter((b) => b.kind === "work" || b.kind === "platform_day").length > MAX_DAYS) problems.push({ code: "too_many_days" });
  if (problems.length > 0) return { ok: false, problems };
  const dates = bodies.flatMap((b) => (b.kind === "fix" ? [b.body.date] : b.kind === "removal" ? [] : [b.date])).sort();
  const [earliest] = dates;
  const late = earliest === undefined ? 0 : daysBetween(earliest, today);
  if (late > LATE_AFTER_DAYS) warnings.push({ code: "late", days: late });
  return { ok: true, draft: { input: { items: items as ItemInput[] }, bodies, newEmployer, remembered, warnings } };
}
