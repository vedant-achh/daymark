import test, { after } from "node:test";
import assert from "node:assert/strict";
import { freshDb } from "../db/testing.ts";
import { receiptOf } from "../engine/document.ts";
import { inEffect } from "../engine/projections.ts";
import { recordDocument } from "../engine/record-doc.ts";
import { getDocument } from "./documents.ts";
import { makeRecordDocument } from "./export.ts";
import { readRecord } from "./read.ts";
import { seedWorker } from "./seed.ts";

const now = new Date("2026-11-28T13:00:00Z"); // Saturday 28 Nov, 18:30 IST

const { db, close } = await freshDb();
after(close);
const ramesh = await seedWorker(db, "ramesh", now);
const view = await readRecord(db, ramesh);
const draft = recordDocument(view, now, "hi");
const page = draft.model.pages[0];
const tables = page?.blocks.flatMap((block) => (block.kind === "table" ? [block] : [])) ?? [];

test("the entries table has one row per entry in effect, oldest first", () => {
  const [entries] = tables;
  assert.equal(entries?.rows.length, inEffect(view.entries).length);
  assert.equal(entries?.columns.length, 5);
  // The date column is the first and reads in the seed's oldest-first order: the first row's receipt is an 8-hex code.
  assert.match(entries?.rows[0]?.[4] ?? "", /^[0-9a-f]{8}$/);
  assert.equal(draft.kind, "record");
  assert.equal(draft.title, "पूरा रिकॉर्ड");
  assert.equal(draft.model.pages.length, 1);
  assert.equal(page?.lang, "hi");
});

test("rows run by work date, then by the order they were saved, so a day saved late sits where it belongs", () => {
  const work = (seq: number, date: string, hash: string) => ({
    seq, body: { kind: "work" as const, employerId: "e1", date, part: "full" as const, ratePaise: 70_000 },
    cardId: null, source: "hand" as const, conversationId: null, transcript: null, receivedAt: "2026-11-20T10:00:00Z",
    confirmedAt: "2026-11-20T10:00:00Z", lateByDays: 0, prevHash: "0".repeat(64), hash: hash.padEnd(64, "0"),
  });
  const synthetic = {
    worker: view.worker, employers: [{ id: "e1", name: "शर्मा जी", aliases: [], phone: null, site: null, kind: "construction" as const }],
    // Saved in this order: 10 Nov, then 5 Nov (late), then 10 Nov again.
    entries: [work(1, "2026-11-10", "aaaaaaaa"), work(2, "2026-11-05", "bbbbbbbb"), work(3, "2026-11-10", "cccccccc")],
  };
  const [entries] = recordDocument(synthetic, now, "hi").model.pages[0]?.blocks.flatMap((b) => (b.kind === "table" ? [b] : [])) ?? [];
  assert.deepEqual(entries?.columns, ["तारीख", "क्या", "किसके यहाँ", "रकम", "रसीद"]);
  assert.deepEqual(entries?.rows.map((row) => row[4]), ["bbbbbbbb", "aaaaaaaa", "cccccccc"]);
  // The month has no abbreviation sign (U+0970), which the page's font lacks.
  assert.deepEqual(entries?.rows[0], ["5 नव 2026", "पूरा दिन", "शर्मा जी", "₹700", "bbbbbbbb"]);
});

test("the balances table shows शर्मा जी with ₹3,700", () => {
  const balances = tables[1];
  const row = balances?.rows.find((r) => r[0] === "शर्मा जी");
  assert.ok(row, JSON.stringify(balances));
  assert.equal(row.at(-1), "₹3,700");
});

test("the document carries the record's last receipt and today as its end date", () => {
  assert.equal(draft.lastReceipt, receiptOf(view));
  assert.equal(draft.coversTo, "2026-11-28");
  assert.match(draft.coversFrom ?? "", /^\d{4}-\d{2}-\d{2}$/);
  assert.ok((draft.coversFrom ?? "") < "2026-11-28");
});

test("share starts पूरा रिकॉर्ड, and names what शर्मा जी owes", () => {
  assert.ok(draft.model.share.startsWith("पूरा रिकॉर्ड,"), draft.model.share);
  assert.ok(draft.model.share.includes("शर्मा जी: ₹3,700 बाकी"), draft.model.share);
});

test("a Tamil worker's record reads in Tamil", () => {
  const tamil = recordDocument(view, now, "ta");
  assert.equal(tamil.lang, "ta");
  assert.equal(tamil.model.pages[0]?.lang, "ta");
  assert.match(tamil.title, /\p{Script=Tamil}/u);
});

test("making a record document saves it, and it reads back the same", async () => {
  const made = await makeRecordDocument(db, ramesh, { now, lang: "hi" });
  assert.ok(made.ok);
  const saved = await getDocument(db, ramesh, made.id);
  assert.deepEqual(saved?.model, draft.model);
  assert.equal(saved?.lastReceipt, draft.lastReceipt);
});
