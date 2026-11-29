import test from "node:test";
import assert from "node:assert/strict";
import { addDays, datesFrom, dateLabel, dayOfMonth, daysBetween, demoWeek, fyOf, mondayOf, rangePhrase, todayIST, whenPhrase } from "./dates.ts";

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

test("the day of the month of a date", () => {
  assert.equal(dayOfMonth("2026-11-28"), 28);
  assert.equal(dayOfMonth("2026-12-01"), 1);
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
  assert.equal(whenPhrase("2026-11-21", "2026-11-30", "en", true), "on Saturday, twenty-first November");
  assert.equal(whenPhrase("2026-11-28", "2026-11-30", "en", false), "2 days ago");
  assert.equal(whenPhrase("2026-11-28", "2026-11-30", "en", true), "two days ago");
  assert.equal(whenPhrase("2026-11-28", "2026-11-30", "ta", false), "நேற்று முன்தினம்");
  assert.equal(dateLabel("2026-11-28", "en"), "Saturday, 28 November");
  assert.equal(whenPhrase("2026-11-30", "2026-11-30", "ta", false), "இன்று");
  assert.equal(whenPhrase("2026-11-29", "2026-11-30", "ta", false), "நேற்று");
});

test("spoken English says the day of the month as an ordinal word", () => {
  const cases: [string, string][] = [["2026-11-01", "first"], ["2026-11-02", "second"], ["2026-11-03", "third"],
    ["2026-10-11", "eleventh"], ["2026-10-12", "twelfth"], ["2026-10-13", "thirteenth"], ["2026-10-20", "twentieth"],
    ["2026-10-22", "twenty-second"], ["2026-10-31", "thirty-first"]];
  for (const [date, word] of cases) assert.match(whenPhrase(date, "2026-12-15", "en", true), new RegExp(` ${word} \\w+$`), date);
});

test("words for a range of dates name the month once when both dates share it", () => {
  assert.equal(rangePhrase("2026-11-23", "2026-11-28", "hi", false), "23 से 28 नवंबर तक");
  assert.equal(rangePhrase("2026-11-23", "2026-11-28", "hi", true), "तेईस से अट्ठाईस नवंबर तक");
  assert.equal(rangePhrase("2026-11-28", "2026-12-02", "hi", false), "28 नवंबर से 2 दिसंबर तक");
  assert.equal(rangePhrase("2026-12-28", "2027-01-02", "hi", true), "अट्ठाईस दिसंबर से दो जनवरी तक");
  assert.equal(rangePhrase("2026-11-23", "2026-11-28", "en", false), "from 23 to 28 November");
  assert.equal(rangePhrase("2026-11-23", "2026-11-28", "en", true), "from twenty-third to twenty-eighth November");
  assert.equal(rangePhrase("2026-12-28", "2027-01-02", "en", false), "from 28 December to 2 January");
});

test("mondayOf is the Monday that starts the week, across a month's and a year's end", () => {
  assert.equal(mondayOf("2026-11-28"), "2026-11-23"); // a Saturday
  assert.equal(mondayOf("2026-11-23"), "2026-11-23"); // a Monday starts its own week
  assert.equal(mondayOf("2026-11-29"), "2026-11-23"); // a Sunday ends it
  assert.equal(mondayOf("2026-12-03"), "2026-11-30");
  assert.equal(mondayOf("2027-01-01"), "2026-12-28");
});

test("demoWeek ends on the latest Saturday on or before today", () => {
  // A Saturday, a Sunday, a Monday, a Wednesday and a Friday, the last day before the next Saturday.
  for (const today of ["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-02", "2026-12-04"]) {
    assert.deepEqual(demoWeek(today), { monday: "2026-11-23", saturday: "2026-11-28" }, today);
  }
  assert.deepEqual(demoWeek("2026-12-05"), { monday: "2026-11-30", saturday: "2026-12-05" });
});

test("the day never shifts with the machine's time zone", () => {
  assert.equal(dateLabel("2026-01-01", "hi"), "गुरुवार, 1 जनवरी");
  assert.equal(dateLabel("2026-12-31", "hi"), "गुरुवार, 31 दिसंबर");
});
