// The fixture the validate and read-back tests share. Ramesh, with शर्मा जी (e1, the seed's aliases) and गुप्ता जी (e2),
// and one saved day at शर्मा जी on 21 Nov at ₹700. Selvi, on Swiggy (p1), with nothing saved. Its name doesn't match
// *.test.ts, so node --test doesn't run it as a test file.
import type { Employer, Entry, EntryBody, RecordView } from "./types.ts";

export const e1: Employer = { id: "e1", name: "शर्मा जी", aliases: ["sharma ji", "sharma"], phone: null, site: null, kind: "construction" };
export const e2: Employer = { id: "e2", name: "गुप्ता जी", aliases: [], phone: null, site: null, kind: "construction" };
export const entry = (seq: number, body: EntryBody): Entry => ({
  seq, body, cardId: null, source: "seed", conversationId: null, transcript: null, receivedAt: "", confirmedAt: "",
  lateByDays: 0, prevHash: "", hash: "",
});
export const ramesh: RecordView = {
  worker: { id: "w1", slug: null, name: "रमेश", lang: "hi", pack: "construction", state: "DL", city: "दिल्ली", dob: null, demo: false },
  employers: [e1, e2],
  entries: [entry(1, { kind: "work", employerId: "e1", date: "2026-11-21", part: "full", ratePaise: 70000 })],
};
export const selvi: RecordView = {
  worker: { id: "w2", slug: null, name: "செல்வி", lang: "ta", pack: "gig", state: "TN", city: "சென்னை", dob: null, demo: false },
  employers: [{ id: "p1", name: "Swiggy", aliases: [], phone: null, site: null, kind: "platform" }],
  entries: [],
};
export const now = new Date("2026-11-28T13:00:00Z"); // Saturday 28 Nov, 18:30 IST
