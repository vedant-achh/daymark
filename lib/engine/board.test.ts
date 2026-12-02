import test from "node:test";
import assert from "node:assert/strict";
import { boardLine } from "./board.ts";
import { addDays } from "./dates.ts";
import { entry, ramesh, selvi } from "./fixture.ts";
import type { RecordView } from "./types.ts";

const today = "2026-11-28";
// Ramesh with `count` full days at शर्मा जी, today and each day before it.
const worked = (count: number): RecordView => ({
  ...ramesh,
  entries: Array.from({ length: count }, (_, i) =>
    entry(i + 1, { kind: "work", employerId: "e1", date: addDays(today, -i), part: "full", ratePaise: 70000 })),
});

test("boardLine: Home's line is the plain count out of 90, with no left count and no done wording", () => {
  assert.equal(boardLine(worked(0), today), "हर लिखा हुआ दिन यहाँ गिना जाएगा।");
  assert.equal(boardLine(worked(84), today), "बोर्ड: 84 / 90 दिन");
  assert.equal(boardLine(worked(90), today), "बोर्ड: 90 / 90 दिन");
});

test("boardLine: on the gig pack it counts platform days in this financial year", () => {
  // Selvi reads in Tamil; this test is about the count, so it reads her record in English.
  const inEnglish: RecordView = { ...selvi, worker: { ...selvi.worker, lang: "en" } };
  assert.equal(boardLine(inEnglish, today), "Every day you record counts here.");
  const twoDays: RecordView = {
    ...inEnglish,
    entries: [
      entry(1, { kind: "platform_day", employerId: "p1", date: today }),
      entry(2, { kind: "platform_day", employerId: "p1", date: addDays(today, -1) }),
      entry(3, { kind: "platform_day", employerId: "p1", date: "2026-03-31" }), // last financial year
    ],
  };
  assert.equal(boardLine(twoDays, today), "Platform days this year: 2");
});
