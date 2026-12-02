import test from "node:test";
import assert from "node:assert/strict";
import { NEW_EMPLOYER, datesOf, metaProblems, validate } from "./validate.ts";
import type { Draft, Problem } from "./validate.ts";
import { entry, now, ramesh, selvi } from "./fixture.ts";
import type { RecordView } from "./types.ts";

function draftOf(items: unknown[], view = ramesh): Draft {
  const result = validate({ items }, view, now);
  if (!result.ok) assert.fail(`problems: ${JSON.stringify(result.problems)}`);
  return result.draft;
}

function problemsOf(input: unknown, view = ramesh): Problem[] {
  const result = validate(input, view, now);
  if (result.ok) assert.fail(`validated: ${JSON.stringify(result.draft.bodies)}`);
  return result.problems;
}

test("a rate left out comes from the record", () => {
  const draft = draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28" }]);
  assert.deepEqual(draft.bodies[0], { kind: "work", employerId: "e1", date: "2026-11-28", part: "full", ratePaise: 70000 });
  assert.deepEqual(draft.remembered, [{ item: 0, field: "rate" }]);
});

test("a range expands with one rate", () => {
  const draft = draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-23", to: "2026-11-28", rate: 700 }]);
  assert.deepEqual(draft.bodies.map((b) => "date" in b && b.date),
    ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"]);
  assert.ok(draft.bodies.every((b) => b.kind === "work" && b.ratePaise === 70000 && b.part === "full"));
  assert.deepEqual(draft.remembered, []);
});

test("62 day bodies on one card, a month at two employers' worth, are fine; 63 → too_many_days", () => {
  const range = (person: string, to: string) => ({ kind: "work", employer: { id: "e2" }, date: "2026-10-01", to, rate: 700, person });
  assert.equal(draftOf([range("a", "2026-10-31"), range("b", "2026-10-31")]).bodies.length, 62);
  assert.deepEqual(problemsOf({ items: [range("a", "2026-10-21"), range("b", "2026-10-21"), range("c", "2026-10-21")] }),
    [{ code: "too_many_days" }]);
});

test("a transcript of 2,000 characters is fine; 2,001 → transcript_too_long", () => {
  assert.deepEqual(metaProblems(undefined, "क".repeat(2_000)), []);
  assert.deepEqual(metaProblems(undefined, "क".repeat(2_001)), [{ code: "transcript_too_long", field: "transcript" }]);
});

test("a conversation id of 128 ASCII characters is fine; 129, or one that isn't ASCII → conversation_id_invalid", () => {
  const invalid = [{ code: "conversation_id_invalid", field: "conversationId" }];
  assert.deepEqual(metaProblems("c".repeat(128), undefined), []);
  assert.deepEqual(metaProblems("c".repeat(129), undefined), invalid);
  assert.deepEqual(metaProblems("बात-1", undefined), invalid);
});

test("hours 4 → half; hours 9 → full", () => {
  const [half] = draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", hours: 4 }]).bodies;
  const [full] = draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", hours: 9 }]).bodies;
  assert.deepEqual(half, { kind: "work", employerId: "e1", date: "2026-11-28", part: "half", hours: 4, ratePaise: 70000 });
  assert.deepEqual(full, { kind: "work", employerId: "e1", date: "2026-11-28", part: "full", hours: 9, ratePaise: 70000 });
});

test("tomorrow → future_date; 2026-11-22 to 2026-11-21 → range_reversed; a 32-day range → range_too_long", () => {
  const day = { kind: "work", employer: { id: "e2" }, rate: 700 };
  assert.deepEqual(problemsOf({ items: [{ ...day, date: "2026-11-29" }] }), [{ code: "future_date", item: 0, field: "date" }]);
  assert.deepEqual(problemsOf({ items: [{ ...day, date: "2026-11-22", to: "2026-11-21" }] }),
    [{ code: "range_reversed", item: 0, field: "to" }]);
  assert.deepEqual(problemsOf({ items: [{ ...day, date: "2026-10-28", to: "2026-11-28" }] }),
    [{ code: "range_too_long", item: 0, field: "to" }]);
  assert.equal(draftOf([{ ...day, date: "2026-10-29", to: "2026-11-28" }]).bodies.length, 31);
});

test("गुप्ता जी with no rate on record → rate_required; rate 50 or 7000 → rate_out_of_range", () => {
  assert.deepEqual(problemsOf({ items: [{ kind: "work", employer: { id: "e2" }, date: "2026-11-28" }] }),
    [{ code: "rate_required", item: 0, field: "rate" }]);
  for (const rate of [50, 7000])
    assert.deepEqual(problemsOf({ items: [{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", rate }] }),
      [{ code: "rate_out_of_range", item: 0, field: "rate" }], String(rate));
});

test("with a day at गुप्ता जी at ₹400 saved first, rate 4000 there → ok, warning unusual_amount with usualPaise 40000", () => {
  const view = { ...ramesh, entries: [...ramesh.entries, entry(2, { kind: "work", employerId: "e2", date: "2026-11-26", part: "full", ratePaise: 40000 })] };
  const draft = draftOf([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 4000 }], view);
  assert.equal((draft.bodies[0] as { ratePaise: number }).ratePaise, 400000);
  assert.deepEqual(draft.warnings, [{ code: "unusual_amount", item: 0, usualPaise: 40000 }]);
  assert.deepEqual(draftOf([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 3999 }], view).warnings, []);
});

test('amount "15OO" → amount_invalid on field "amount"; amount 0 → amount_out_of_range; hours 17 → hours_out_of_range', () => {
  const payment = { kind: "payment", employer: { id: "e2" }, date: "2026-11-28" };
  assert.deepEqual(problemsOf({ items: [{ ...payment, amount: "15OO" }] }), [{ code: "amount_invalid", item: 0, field: "amount" }]);
  assert.deepEqual(problemsOf({ items: [{ ...payment, amount: 0 }] }), [{ code: "amount_out_of_range", item: 0, field: "amount" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", hours: 17 }] }),
    [{ code: "hours_out_of_range", item: 0, field: "hours" }]);
  assert.deepEqual(draftOf([{ ...payment, amount: "₹1,500" }]).bodies,
    [{ kind: "payment", employerId: "e2", date: "2026-11-28", amountPaise: 150000 }]);
});

test('work at e1 on 2026-11-21 again → duplicate with that seq; the same day with person "सुनीता" → ok', () => {
  const day = { kind: "work", employer: { id: "e1" }, date: "2026-11-21" };
  assert.deepEqual(problemsOf({ items: [day] }), [{ code: "duplicate", item: 0, field: "date", seq: 1 }]);
  assert.deepEqual(draftOf([{ ...day, person: " सुनीता " }]).bodies,
    [{ kind: "work", employerId: "e1", date: "2026-11-21", part: "full", ratePaise: 70000, person: "सुनीता" }]);
  assert.ok(draftOf([{ kind: "payment", employer: { id: "e1" }, date: "2026-11-21", amount: 700 }]), "payments are never duplicates");
});

test('newName "Sharma Ji" → employerId e1; newName "वर्मा जी" → newEmployer { name: "वर्मा जी", kind: "construction" }, employerId NEW_EMPLOYER', () => {
  const known = draftOf([{ kind: "work", employer: { newName: "Sharma Ji" }, date: "2026-11-28" }]);
  assert.equal((known.bodies[0] as { employerId: string }).employerId, "e1");
  assert.equal(known.newEmployer, null);
  const fresh = draftOf([{ kind: "work", employer: { newName: " वर्मा जी " }, date: "2026-11-28", rate: 650 }]);
  assert.deepEqual(fresh.newEmployer, { name: "वर्मा जी", kind: "construction" });
  assert.equal((fresh.bodies[0] as { employerId: string }).employerId, NEW_EMPLOYER);
});

test("platform_day for Ramesh → kind_not_in_pack", () => {
  assert.deepEqual(problemsOf({ items: [{ kind: "platform_day", employer: { id: "e1" }, date: "2026-11-28" }] }),
    [{ code: "kind_not_in_pack", item: 0, field: "kind" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "advance", employer: { id: "p1" }, date: "2026-11-28", amount: 500 }] }, selvi),
    [{ code: "kind_not_in_pack", item: 0, field: "kind" }]);
  assert.deepEqual(draftOf([{ kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28", earned: 840 }], selvi).bodies,
    [{ kind: "platform_day", employerId: "p1", date: "2026-11-28", earnedPaise: 84000 }]);
});

test("fix of the 21 Nov entry to a half day → ok, ratePaise 70000, remembered empty", () => {
  const halfDay = { kind: "work", employer: { id: "e1" }, date: "2026-11-21", part: "half" };
  const draft = draftOf([{ kind: "fix", of: 1, item: halfDay }]);
  assert.deepEqual(draft.bodies, [{ kind: "fix", of: 1, body: { kind: "work", employerId: "e1", date: "2026-11-21", part: "half", ratePaise: 70000 } }]);
  assert.deepEqual(draft.remembered, []);
  // The replaced entry's rate, not the record's latest: a ₹750 day on the 24th is nearer the fixed date.
  const view = { ...ramesh, entries: [...ramesh.entries, entry(2, { kind: "work", employerId: "e1", date: "2026-11-24", part: "full", ratePaise: 75000 })] };
  const moved = draftOf([{ kind: "fix", of: 1, item: { ...halfDay, date: "2026-11-25" } }], view);
  assert.equal((moved.bodies[0] as { body: { ratePaise: number } }).body.ratePaise, 70000);
});

test('fix or removal of seq 99 → not_in_effect; removal with reason "" → reason_required', () => {
  const halfDay = { kind: "work", employer: { id: "e1" }, date: "2026-11-21", part: "half" };
  assert.deepEqual(problemsOf({ items: [{ kind: "fix", of: 99, item: halfDay }] }), [{ code: "not_in_effect", item: 0, field: "of" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "removal", of: 99, reason: "दो बार लिखा" }] }),
    [{ code: "not_in_effect", item: 0, field: "of" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "removal", of: 1, reason: "" }] }), [{ code: "reason_required", item: 0, field: "reason" }]);
  assert.deepEqual(draftOf([{ kind: "removal", of: 1, reason: " दो बार लिखा " }]).bodies, [{ kind: "removal", of: 1, reason: "दो बार लिखा" }]);
});

test('a fix next to a work item → mixed_fix; 9 items → too_many_items; the input "hello" → bad_input', () => {
  const day = (date: string) => ({ kind: "work", employer: { id: "e2" }, date, rate: 500 });
  const fix = { kind: "fix", of: 1, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-21", part: "half" } };
  assert.deepEqual(problemsOf({ items: [fix, day("2026-11-28")] }), [{ code: "mixed_fix" }]);
  const nine = ["20", "21", "22", "23", "24", "25", "26", "27", "28"].map((d) => day(`2026-11-${d}`));
  assert.deepEqual(problemsOf({ items: nine }), [{ code: "too_many_items" }]);
  assert.equal(draftOf(nine.slice(1)).bodies.length, 8);
  for (const input of ["hello", null, [], 7])
    assert.deepEqual(problemsOf(input), [{ code: "bad_input" }], JSON.stringify(input));
  for (const input of [{}, { items: [] }, { items: "x" }])
    assert.deepEqual(problemsOf(input), [{ code: "bad_input", field: "items" }], JSON.stringify(input));
});

test("a range 2026-11-23 to 2026-11-28 at e1 plus a second work item at e1 on the 25th → duplicate on item 1, with no seq", () => {
  const week = { kind: "work", employer: { id: "e1" }, date: "2026-11-23", to: "2026-11-28" };
  assert.deepEqual(problemsOf({ items: [week, { kind: "work", employer: { id: "e1" }, date: "2026-11-25" }] }),
    [{ code: "duplicate", item: 1, field: "date" }]);
  // Two ranges that share three days are one problem, not three.
  assert.deepEqual(problemsOf({ items: [week, { ...week, date: "2026-11-26", to: undefined }, { ...week, date: "2026-11-24", to: "2026-11-26" }] }),
    [{ code: "duplicate", item: 1, field: "date" }, { code: "duplicate", item: 2, field: "date" }]);
  // Someone else's day on the same date is not a duplicate of the worker's own.
  assert.ok(draftOf([week, { kind: "work", employer: { id: "e1" }, date: "2026-11-25", person: "सुनीता" }]));
});

test('a fix whose item has a to → bad_input on field "to"', () => {
  const item = { kind: "work", employer: { id: "e1" }, date: "2026-11-21", to: "2026-11-22", part: "half" };
  assert.deepEqual(problemsOf({ items: [{ kind: "fix", of: 1, item }] }), [{ code: "bad_input", item: 0, field: "to" }]);
});

test("a work day on 2026-11-18 → ok with warning late { days: 10 }", () => {
  assert.deepEqual(draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-18" }]).warnings, [{ code: "late", days: 10 }]);
  // More than LATE_AFTER_DAYS (7) before today: seven days back is not late, eight is.
  const day = (date: string) => draftOf([{ kind: "payment", employer: { id: "e2" }, date, amount: 500 }]).warnings;
  assert.deepEqual(day("2026-11-21"), []);
  assert.deepEqual(day("2026-11-20"), [{ code: "late", days: 8 }]);
});

test("the remembered rate is the latest day on or before the item's date, else the latest overall; a tie goes to the higher seq", () => {
  const work = (seq: number, date: string, ratePaise: number) => entry(seq, { kind: "work", employerId: "e1", date, part: "full", ratePaise });
  const view = { ...ramesh, entries: [...ramesh.entries, work(2, "2026-11-25", 75000), work(3, "2026-11-25", 80000)] };
  const rate = (date: string) => (draftOf([{ kind: "work", employer: { id: "e1" }, date }], view).bodies[0] as { ratePaise: number }).ratePaise;
  assert.equal(rate("2026-11-23"), 70000);
  assert.equal(rate("2026-11-28"), 80000);
  assert.equal(rate("2026-11-19"), 80000);
});

test("malformed input is refused on its field, never thrown", () => {
  const day = { kind: "work", employer: { id: "e2" }, date: "2026-11-28", rate: 500 };
  const only = (item: unknown) => problemsOf({ items: [item] });
  const refused = (item: unknown, code: string, field?: string) =>
    assert.deepEqual(only(item), [{ code, item: 0, ...(field === undefined ? {} : { field }) }], JSON.stringify(item));
  for (const item of [null, "work", 7, []]) refused(item, "bad_input");
  for (const kind of [undefined, "shift", 3, "fix "]) refused({ ...day, kind }, "bad_input", "kind");
  for (const employer of [undefined, "e2", {}, { id: 2 }, { id: "e2", newName: "गुप्ता जी" }, { newName: ["x"] }])
    refused({ ...day, employer }, "bad_input", "employer");
  refused({ ...day, employer: { id: "p1" } }, "employer_unknown", "employer");
  // A date is a real YYYY-MM-DD date: Date.parse rolls 30 Feb over to 2 Mar and finds no month 13.
  for (const date of ["2026-02-30", "2026-13-01", "28/11/2026", "2026-11-8", "", undefined]) refused({ ...day, date }, "date_invalid", "date");
  refused({ ...day, date: 20261128 }, "bad_input", "date");
  refused({ ...day, date: "2026-11-20", to: "2026-11-31" }, "date_invalid", "to");
  refused({ ...day, to: 28 }, "bad_input", "to");
  // Fields of the wrong type.
  refused({ ...day, hours: "4" }, "bad_input", "hours");
  refused({ ...day, part: "quarter" }, "bad_input", "part");
  refused({ ...day, person: 5 }, "bad_input", "person");
  refused({ ...day, note: { text: "x" } }, "bad_input", "note");
  const fix = { kind: "fix", of: 1, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-21", part: "half" } };
  for (const seq of [1.5, "1", 0, undefined]) refused({ ...fix, of: seq }, "bad_input", "of");
  refused({ ...fix, item: "half day" }, "bad_input", "item");
  refused({ ...fix, item: { ...fix.item, kind: "fix" } }, "bad_input", "kind");
  refused({ kind: "removal", of: 1, reason: 5 }, "bad_input", "reason");
});

test("a field the item's kind doesn't have is refused, not dropped; keys beside items are left alone", () => {
  const payment = { kind: "payment", employer: { id: "e2" }, date: "2026-11-28", amount: 500 };
  assert.deepEqual(problemsOf({ items: [{ ...payment, to: "2026-11-28", rate: 700 }] }),
    [{ code: "bad_input", item: 0, field: "to" }, { code: "bad_input", item: 0, field: "rate" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28", hours: 6 }] }, selvi),
    [{ code: "bad_input", item: 0, field: "hours" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "removal", of: 1, reason: "दो बार लिखा", note: "x" }] }),
    [{ code: "bad_input", item: 0, field: "note" }]);
  // A foreign field that is null is absent, as any optional field is.
  const draft = draftOf([{ ...payment, to: null }]);
  const input = { items: [payment], lang: "hi", conversationId: "c1" };
  const result = validate(input, ramesh, now);
  assert.ok(result.ok);
  assert.deepEqual(result.draft.input, { items: [payment] });
  // The draft's own input validates to the same draft, as confirm will check.
  assert.deepEqual(validate(result.draft.input, ramesh, now), result);
  assert.deepEqual(draft.bodies, result.draft.bodies);
});

test("overtime is kept on every day, and each money and hours limit holds at its edge", () => {
  const day = { kind: "work", employer: { id: "e2" }, date: "2026-11-27", to: "2026-11-28", rate: 500 };
  assert.deepEqual(draftOf([{ ...day, overtime: "₹150" }]).bodies.map((b) => (b as { overtimePaise?: number }).overtimePaise), [15000, 15000]);
  const ok = (item: object, view = ramesh) => assert.ok(draftOf([item], view), JSON.stringify(item));
  const refused = (item: object, code: string, field: string, view = ramesh) =>
    assert.deepEqual(problemsOf({ items: [item] }, view), [{ code, item: 0, field }], JSON.stringify(item));
  for (const rate of [100, 5000]) ok({ ...day, rate });
  refused({ ...day, rate: "99.99" }, "rate_out_of_range", "rate");
  for (const overtime of [1, 5000]) ok({ ...day, overtime });
  for (const overtime of [0, 5001]) refused({ ...day, overtime }, "amount_out_of_range", "overtime");
  refused({ ...day, overtime: "1OO" }, "amount_invalid", "overtime");
  for (const hours of [0.5, 16]) ok({ ...day, hours });
  for (const hours of [0, -1, 16.5]) refused({ ...day, hours }, "hours_out_of_range", "hours");
  // Under 5 hours is a half day; 5 is a full day. A part given wins over hours.
  const part = (hours: number, given?: string) =>
    (draftOf([{ ...day, to: undefined, hours, ...(given ? { part: given } : {}) }]).bodies[0] as { part: string }).part;
  assert.deepEqual([part(4.5), part(5), part(9, "half")], ["half", "full", "half"]);
  const payment = { kind: "payment", employer: { id: "e2" }, date: "2026-11-28" };
  for (const amount of [1, "5,00,000"]) ok({ ...payment, amount });
  refused({ ...payment, amount: "500000.01" }, "amount_out_of_range", "amount");
  const platform = { kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28" };
  for (const earned of [1, 20000]) ok({ ...platform, earned }, selvi);
  refused({ ...platform, earned: 20001 }, "amount_out_of_range", "earned", selvi);
});

test("a blank optional field is absent; a blank person or amount is refused", () => {
  const blanks = { to: "", part: " ", hours: "", rate: "  ", overtime: null, note: " \n " };
  const draft = draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", ...blanks }]);
  assert.deepEqual(draft.bodies, [{ kind: "work", employerId: "e1", date: "2026-11-28", part: "full", ratePaise: 70000 }]);
  assert.deepEqual(draft.remembered, [{ item: 0, field: "rate" }]);
  assert.deepEqual(draftOf([{ kind: "platform_day", employer: { id: "p1" }, date: "2026-11-28", earned: "", to: null }], selvi).bodies,
    [{ kind: "platform_day", employerId: "p1", date: "2026-11-28" }]);
  assert.deepEqual(draftOf([{ kind: "payment", employer: { id: "e2" }, date: "2026-11-28", amount: 500, note: " पूरा हिसाब " }]).bodies,
    [{ kind: "payment", employerId: "e2", date: "2026-11-28", amountPaise: 50000, note: "पूरा हिसाब" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", person: " " }] }),
    [{ code: "name_invalid", item: 0, field: "person" }]);
  for (const amount of ["", " ", null, undefined])
    assert.deepEqual(problemsOf({ items: [{ kind: "advance", employer: { id: "e1" }, date: "2026-11-28", amount }] }),
      [{ code: "amount_invalid", item: 0, field: "amount" }], JSON.stringify(amount));
});

test("a person or new name is 1 to 60 characters, a note or reason at most 200", () => {
  const day = { kind: "work", employer: { id: "e1" }, date: "2026-11-28" };
  const only = (item: object) => validate({ items: [item] }, ramesh, now);
  const refused = (item: object, code: string, field: string) =>
    assert.deepEqual(only(item), { ok: false, problems: [{ code, item: 0, field }] }, JSON.stringify(item).slice(0, 80));
  assert.ok(only({ ...day, person: "स".repeat(60) }).ok);
  refused({ ...day, person: "स".repeat(61) }, "name_invalid", "person");
  assert.ok(only({ ...day, note: "न".repeat(200) }).ok);
  refused({ ...day, note: "न".repeat(201) }, "bad_input", "note");
  assert.ok(only({ ...day, employer: { newName: "व".repeat(60) }, rate: 600 }).ok);
  for (const newName of ["", "  ", "व".repeat(61)]) refused({ ...day, employer: { newName }, rate: 600 }, "name_invalid", "employer");
  assert.ok(only({ kind: "removal", of: 1, reason: "क".repeat(200) }).ok);
  refused({ kind: "removal", of: 1, reason: "क".repeat(201) }, "bad_input", "reason");
});

test("a note holding U+0000 or an unpaired surrogate → bad_input on note; a person holding U+0000 → name_invalid on person; a key the employer ref doesn't have, or a key whose name holds U+0000 even with a null value → bad_input", () => {
  const day = { kind: "work", employer: { id: "e1" }, date: "2026-11-28" };
  for (const note of ["a\u0000b", "a\uD800b", "\uDC00"])
    assert.deepEqual(problemsOf({ items: [{ ...day, note }] }), [{ code: "bad_input", item: 0, field: "note" }], JSON.stringify(note));
  assert.deepEqual(problemsOf({ items: [{ ...day, person: "सु\u0000नीता" }] }), [{ code: "name_invalid", item: 0, field: "person" }]);
  assert.ok(draftOf([{ ...day, note: "ठीक 👍" }])); // a surrogate pair is well formed
  // The card keeps its input as given, so the employer ref refuses a key it doesn't have, as an item does.
  assert.deepEqual(problemsOf({ items: [{ ...day, employer: { id: "e1", x: "a\u0000b" } }] }), [{ code: "bad_input", item: 0, field: "employer" }]);
  // A key whose name Postgres can't store is refused even when it is null, on no field, so the problem doesn't carry the name.
  assert.deepEqual(problemsOf({ items: [{ ...day, "a\u0000b": null }] }), [{ code: "bad_input", item: 0 }]);
  assert.deepEqual(problemsOf({ items: [{ ...day, employer: { id: "e1", "a\u0000b": null } }] }), [{ code: "bad_input", item: 0, field: "employer" }]);
});

test("a card names at most one new employer; items naming the same one share it", () => {
  const day = (newName: string, date: string) => ({ kind: "work", employer: { newName }, date, rate: 600 });
  assert.deepEqual(problemsOf({ items: [day("Verma ji", "2026-11-27"), day("Gupta Bros", "2026-11-28")] }),
    [{ code: "bad_input", item: 1, field: "employer" }]);
  const draft = draftOf([day("Verma ji", "2026-11-27"), { kind: "advance", employer: { newName: " verma JI " }, date: "2026-11-28", amount: 500 },
    day("Sharma Ji", "2026-11-26")]);
  assert.deepEqual(draft.newEmployer, { name: "Verma ji", kind: "construction" });
  assert.deepEqual(draft.bodies.map((b) => (b as { employerId: string }).employerId), [NEW_EMPLOYER, NEW_EMPLOYER, "e1"]);
});

test("hours carry at most two decimal places, so the read-back can say them", () => {
  const day = (hours: number) => validate({ items: [{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", hours }] }, ramesh, now);
  for (const hours of [4.5, 4.25, 7.75]) assert.ok(day(hours).ok, String(hours));
  for (const hours of [4 + 1 / 3, 1e-7])
    assert.deepEqual(day(hours), { ok: false, problems: [{ code: "bad_input", item: 0, field: "hours" }] }, String(hours));
});

test("problems list everything found, in item order, and skip a check whose input already failed", () => {
  assert.deepEqual(problemsOf({ items: [
    { kind: "work", employer: { id: "e1" }, date: "2026-02-30", rate: 50 },
    { kind: "payment", employer: { id: "e2" }, date: "2026-11-28", amount: "x" },
  ] }), [
    { code: "date_invalid", item: 0, field: "date" }, { code: "rate_out_of_range", item: 0, field: "rate" },
    { code: "amount_invalid", item: 1, field: "amount" },
  ]);
  // No rate_required for an unknown employer, and no duplicate or range check for a bad `to`.
  assert.deepEqual(problemsOf({ items: [{ kind: "work", employer: { id: "zz" }, date: "2026-11-28" }] }),
    [{ code: "employer_unknown", item: 0, field: "employer" }]);
  assert.deepEqual(problemsOf({ items: [{ kind: "work", employer: { id: "e1" }, date: "2026-11-21", to: "2026-11-20x" }] }),
    [{ code: "date_invalid", item: 0, field: "to" }]);
  // A range whose `to` is its date is one day.
  assert.equal(draftOf([{ kind: "work", employer: { id: "e2" }, date: "2026-11-28", to: "2026-11-28", rate: 500 }]).bodies.length, 1);
});

test("a fix's item meets the pack's kinds and the other entries' days; a fix or removal itself is always allowed", () => {
  const view = { ...selvi, entries: [entry(1, { kind: "platform_day", employerId: "p1", date: "2026-11-27", earnedPaise: 84000 })] };
  assert.deepEqual(problemsOf({ items: [{ kind: "fix", of: 1, item: { kind: "work", employer: { id: "p1" }, date: "2026-11-27", rate: 500 } }] }, view),
    [{ code: "kind_not_in_pack", item: 0, field: "kind" }]);
  assert.ok(draftOf([{ kind: "removal", of: 1, reason: "गलत दिन" }], view));
  assert.deepEqual(draftOf([{ kind: "fix", of: 1, item: { kind: "platform_day", employer: { id: "p1" }, date: "2026-11-27", earned: 900 } }], view).bodies,
    [{ kind: "fix", of: 1, body: { kind: "platform_day", employerId: "p1", date: "2026-11-27", earnedPaise: 90000 } }]);
  const two = { ...ramesh, entries: [...ramesh.entries, entry(2, { kind: "work", employerId: "e1", date: "2026-11-24", part: "full", ratePaise: 70000 })] };
  assert.deepEqual(problemsOf({ items: [{ kind: "fix", of: 1, item: { kind: "work", employer: { id: "e1" }, date: "2026-11-24" } }] }, two),
    [{ code: "duplicate", item: 0, field: "date", seq: 2 }]);
});

test("a missing rate comes first from the same person's days at that employer, else from everyone's", () => {
  const withSunita = { ...ramesh, entries: [...ramesh.entries,
    entry(2, { kind: "work", employerId: "e1", date: "2026-11-25", part: "full", ratePaise: 40000, person: "सुनीता" })] };
  assert.deepEqual(draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28" }], withSunita).bodies[0],
    { kind: "work", employerId: "e1", date: "2026-11-28", part: "full", ratePaise: 70000 });
  assert.deepEqual(draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-23", person: "सुनीता" }], withSunita).bodies[0],
    { kind: "work", employerId: "e1", date: "2026-11-23", part: "full", ratePaise: 40000, person: "सुनीता" });
  // Someone with no day of their own there gets the latest day of anyone's.
  assert.deepEqual(draftOf([{ kind: "work", employer: { id: "e1" }, date: "2026-11-28", person: "राजू" }], withSunita).bodies[0],
    { kind: "work", employerId: "e1", date: "2026-11-28", part: "full", ratePaise: 40000, person: "राजू" });
});

test("an item's dates are its date alone when to is absent or blank, else every date from date to to", () => {
  assert.deepEqual(datesOf({ date: "2026-11-23" }), ["2026-11-23"]);
  assert.deepEqual(datesOf({ date: "2026-11-23", to: null }), ["2026-11-23"]);
  assert.deepEqual(datesOf({ date: "2026-11-23", to: "  " }), ["2026-11-23"]);
  assert.deepEqual(datesOf({ date: "2026-11-23", to: "2026-11-25" }), ["2026-11-23", "2026-11-24", "2026-11-25"]);
});

test("a payment the record already has (same employer, day and amount) is saved only with a repeat warning, and a different amount is not", () => {
  const view: RecordView = { ...ramesh, entries: [entry(2, { kind: "payment", employerId: "e1", date: "2026-11-27", amountPaise: 50000 })] };
  const same = validate({ items: [{ kind: "payment", employer: { id: "e1" }, date: "2026-11-27", amount: 500 }] }, view, now);
  assert.ok(same.ok && same.draft.warnings.some((w) => w.code === "repeat" && w.item === 0));
  const other = validate({ items: [{ kind: "payment", employer: { id: "e1" }, date: "2026-11-27", amount: 400 }] }, view, now);
  assert.ok(other.ok && !other.draft.warnings.some((w) => w.code === "repeat"));
  const twice = validate({ items: [1, 2].map(() => ({ kind: "advance", employer: { id: "e1" }, date: "2026-11-27", amount: 300 })) }, ramesh, now);
  assert.ok(twice.ok && twice.draft.warnings.filter((w) => w.code === "repeat").length === 1);
});
