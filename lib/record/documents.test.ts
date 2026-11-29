import test, { after } from "node:test";
import assert from "node:assert/strict";
import { freshDb } from "../db/testing.ts";
import { receiptOf, type DocDraft } from "../engine/document.ts";
import { documentShare, getDocument, listDocuments, removeDocument, saveDocument } from "./documents.ts";
import { readRecord } from "./read.ts";
import { confirm, prepare } from "./record.ts";
import { seedWorker } from "./seed.ts";

const now = new Date("2026-11-28T13:00:00Z"); // Saturday 28 Nov, 18:30 IST, which the seed leaves free

// A one-page document with a block of each kind.
const draft = (title: string): DocDraft => ({
  kind: "record", lang: "hi", title, coversFrom: "2026-05-11", coversTo: "2026-11-28", lastReceipt: "aaaaaaaa",
  model: {
    asOf: null, note: null, footer: "यह आपका अपना रखा हुआ रिकॉर्ड है।", share: `${title}, 11 मई से 28 नवंबर।`,
    pages: [{ lang: "hi", heading: title, blocks: [
      { kind: "fields", rows: [{ label: "नाम", value: "रमेश कुमार", tag: "record" }] },
      { kind: "table", columns: ["तारीख", "काम"], rows: [["28 नवंबर", "पूरा दिन"]] },
      { kind: "text", text: "शर्मा जी के यहाँ 48 दिन" },
      { kind: "sign", lines: ["मोहर और साइन"] },
    ] }],
  },
});

// One seeded Ramesh for the file, since seeding is the slow part. Tests that need a second worker take an empty one.
const { db, close } = await freshDb();
after(close);
const ramesh = await seedWorker(db, "ramesh", now);
const emptyWorker = () => seedWorker(db, "empty", now);

async function saved(workerId: string, title: string, at = now): Promise<string> {
  const result = await saveDocument(db, workerId, draft(title), { now: at });
  assert.ok(result.ok, JSON.stringify(result));
  return result.id;
}

test("a document keeps its model and receipt after the record moves on", async () => {
  const id = await saved(ramesh, "पूरा रिकॉर्ड");
  const sharma = (await readRecord(db, ramesh)).employers.find((e) => e.name === "शर्मा जी");
  assert.ok(sharma);
  const made = await prepare(db, ramesh, { items: [{ kind: "work", employer: { id: sharma.id }, date: "2026-11-28", rate: 700 }] },
    { now, source: "hand", lang: "hi" });
  assert.ok(made.ok, JSON.stringify(made));
  const done = await confirm(db, ramesh, { cardId: made.card.id, hash: made.card.hash }, { now });
  assert.ok(done.ok, JSON.stringify(done));
  assert.equal(receiptOf(await readRecord(db, ramesh)), done.saved.at(-1)?.receipt); // the record's receipt has moved on
  const doc = await getDocument(db, ramesh, id);
  assert.deepEqual(doc?.model, draft("पूरा रिकॉर्ड").model);
  assert.equal(doc?.lastReceipt, "aaaaaaaa");
});

test("another worker can't read or remove it", async () => {
  const id = await saved(ramesh, "रमेश का कागज़");
  const other = await emptyWorker();
  assert.equal(await getDocument(db, other, id), null);
  assert.equal(await removeDocument(db, other, id), false);
  assert.equal((await getDocument(db, ramesh, id))?.title, "रमेश का कागज़");
  // Its own worker can remove it, and then it's gone.
  assert.equal(await removeDocument(db, ramesh, id), true);
  assert.equal(await getDocument(db, ramesh, id), null);
});

test("a malformed id is null, not an error", async () => {
  assert.equal(await getDocument(db, ramesh, "x"), null);
  assert.equal(await removeDocument(db, ramesh, "x"), false);
});

test("the 201st is refused", async () => {
  const workerId = await emptyWorker();
  for (let i = 1; i <= 200; i++) await saved(workerId, `कागज़ ${i}`);
  assert.deepEqual(await saveDocument(db, workerId, draft("एक और"), { now }), { ok: false, reason: "too_many_documents" });
  assert.equal((await listDocuments(db, workerId)).length, 200);
});

test("the list is newest first and carries neither the model nor the share text", async () => {
  const workerId = await emptyWorker();
  const older = await saved(workerId, "पहला", new Date("2026-11-27T10:00:00Z"));
  const newer = await saved(workerId, "दूसरा");
  const rows = await listDocuments(db, workerId);
  assert.deepEqual(rows.map((row) => row.id), [newer, older]);
  assert.deepEqual(rows[0], { id: newer, kind: "record", title: "दूसरा", lang: "hi", coversFrom: "2026-05-11",
    coversTo: "2026-11-28", lastReceipt: "aaaaaaaa", createdAt: now.toISOString() });
  assert.equal(await documentShare(db, workerId, newer), "दूसरा, 11 मई से 28 नवंबर।");
});

test("a half or backwards date range, or a receipt that isn't 8 hex characters, doesn't save", async () => {
  const workerId = await emptyWorker();
  const save = (change: Partial<DocDraft>) => saveDocument(db, workerId, { ...draft("जाँच"), ...change }, { now });
  await assert.rejects(save({ coversTo: null }));
  await assert.rejects(save({ coversFrom: "2026-11-28", coversTo: "2026-05-11" }));
  await assert.rejects(save({ lastReceipt: "AAAAAAAA" }));
  await assert.rejects(save({ lastReceipt: "aaaa" }));
  assert.ok((await save({ coversFrom: null, coversTo: null, lastReceipt: null })).ok);
  assert.equal((await listDocuments(db, workerId)).length, 1);
});
