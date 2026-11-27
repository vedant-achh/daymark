import test from "node:test";
import assert from "node:assert/strict";
import { addDays, datesFrom, dateLabel, daysBetween, fyOf, todayIST, whenPhrase } from "./dates.ts";

test("todayIST is the date in India", () => {
  assert.equal(todayIST(new Date("2026-11-29T19:00:00Z")), "2026-11-30"); // 00:30 IST
  assert.equal(todayIST(new Date("2026-11-29T18:29:59Z")), "2026-11-29");
});

test("date arithmetic", () => {
  assert.equal(addDays("2026-11-30", -1), "2026-11-29");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addDays("2028-03-01", -1), "2028-02-29");
  assert.equal(daysBetween("2026-11-23", "2026-11-30"), 7);
  assert.equal(daysBetween("2026-11-30", "2026-11-23"), -7);
  assert.equal(datesFrom("2026-11-23", "2026-11-28").length, 6);
  assert.deepEqual(datesFrom("2026-11-29", "2026-12-01"), ["2026-11-29", "2026-11-30", "2026-12-01"]);
  assert.deepEqual(datesFrom("2026-11-30", "2026-11-29"), []);
});

test("financial year", () => {
  assert.deepEqual(fyOf("2026-03-31"), { start: "2025-04-01", end: "2026-03-31" });
  assert.deepEqual(fyOf("2026-04-01"), { start: "2026-04-01", end: "2027-03-31" });
});

test("words for dates", () => {
  assert.equal(whenPhrase("2026-11-30", "2026-11-30", "hi", false), "आज");
  assert.equal(whenPhrase("2026-11-29", "2026-11-30", "hi", false), "कल");
  assert.equal(whenPhrase("2026-11-28", "2026-11-30", "hi", false), "परसों");
  assert.equal(whenPhrase("2026-11-21", "2026-11-30", "hi", false), "शनिवार, 21 नवंबर को");
  assert.equal(whenPhrase("2026-11-21", "2026-11-30", "hi", true), "शनिवार, इक्कीस नवंबर को");
  assert.equal(dateLabel("2026-11-28", "hi"), "शनिवार, 28 नवंबर");
});

test("English and Tamil dates", () => {
  assert.equal(whenPhrase("2026-11-30", "2026-11-30", "en", false), "today");
  assert.equal(whenPhrase("2026-11-29", "2026-11-30", "en", true), "yesterday");
  assert.equal(whenPhrase("2026-11-21", "2026-11-30", "en", false), "on Saturday, 21 November");
  assert.equal(whenPhrase("2026-11-21", "2026-11-30", "en", true), "on Saturday, 21 November");
  assert.equal(dateLabel("2026-11-28", "en"), "Saturday, 28 November");
  assert.equal(whenPhrase("2026-11-30", "2026-11-30", "ta", false), "இன்று");
  assert.equal(whenPhrase("2026-11-29", "2026-11-30", "ta", false), "நேற்று");
});

test("the day never shifts with the machine's time zone", () => {
  assert.equal(dateLabel("2026-01-01", "hi"), "गुरुवार, 1 जनवरी");
  assert.equal(dateLabel("2026-12-31", "hi"), "गुरुवार, 31 दिसंबर");
});
