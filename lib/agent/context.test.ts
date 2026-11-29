import test from "node:test";
import assert from "node:assert/strict";
import { e1, ramesh, selvi, entry } from "../engine/fixture.ts";
import type { RecordView } from "../engine/types.ts";
import { contextLine } from "./context.ts";

const sat = new Date("2026-11-28T13:00:00Z");

test("the line names every employer with its other names and rate", () => {
  const line = contextLine(ramesh, "home", sat, "hi");
  assert.match(line, /शर्मा जी \(also: sharma ji, sharma\), rate ₹700/);
  assert.match(line, /गुप्ता जी/);
  assert.match(line, /रमेश/);
  assert.match(line, /construction/);
  assert.match(line, /DL/);
  assert.match(line, /screen: home/);
});

test("it carries today's IST date and the waiting card ids", () => {
  const view = { ...ramesh, openCards: [{ id: "c-1" }, { id: "c-2" }] };
  const late = new Date("2026-11-28T19:00:00Z"); // 00:30 IST on Sunday 29 Nov
  const line = contextLine(view, "log", late, "en");
  assert.match(line, /Today is Sunday 29 November 2026/);
  assert.match(line, /Waiting cards: c-1, c-2/);
  assert.match(contextLine(selvi, "home", sat, "ta"), /Waiting cards: none/);
});

test("on Monday 30 Nov the week sentence names Monday 23 November to Saturday 28 November", () => {
  const monday = new Date("2026-11-30T06:00:00Z");
  assert.ok(contextLine(ramesh, "home", monday, "hi")
    .includes("A past Monday to Saturday with no date means Monday 23 November to Saturday 28 November."));
});

test("it holds no phone number or site", () => {
  const view: RecordView = { ...ramesh,
    employers: [{ ...ramesh.employers[0]!, phone: "9876543210", site: "Sector 62 site" }] };
  const line = contextLine(view, "home", sat, "hi");
  assert.ok(!line.includes("9876543210"));
  assert.ok(!line.includes("Sector 62"));
  assert.ok(!/\d{10}/.test(line));
});

test("it starts with \"Context update:\"", () => {
  assert.ok(contextLine(ramesh, "home", sat, "hi").startsWith("Context update:"));
  void entry;
});

const work = (rate: number) => ({ kind: "work" as const, employerId: "e1", date: "2026-11-21", part: "full" as const, ratePaise: rate });

test("a corrected rate shows, and a removed day's rate doesn't", () => {
  const fixed: RecordView = { ...ramesh, employers: [e1], entries: [entry(1, work(70000)),
    entry(2, { kind: "fix", of: 1, body: work(80000) })] };
  assert.match(contextLine(fixed, "home", sat, "hi"), /rate ₹800/);
  const removed: RecordView = { ...ramesh, employers: [e1], entries: [entry(1, work(60000)), entry(2, work(70000)),
    entry(3, { kind: "removal", of: 2, reason: "wrong day" })] };
  assert.match(contextLine(removed, "home", sat, "hi"), /rate ₹600/);
});
