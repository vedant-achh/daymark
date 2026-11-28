import test from "node:test";
import assert from "node:assert/strict";
import { dayPart } from "./i18n.ts";

test("a co-worker's day names the person, as the read-back does; the worker's own day doesn't", () => {
  assert.equal(dayPart("hi", { part: "full", person: "राजू" }), "राजू का पूरा दिन");
  assert.equal(dayPart("en", { part: "full", person: "Raju" }), "Raju's full day");
  assert.equal(dayPart("hi", { part: "half" }), "आधा दिन");
});
