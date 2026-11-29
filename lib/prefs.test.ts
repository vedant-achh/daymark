import test from "node:test";
import assert from "node:assert/strict";
import { formatPrefs, parsePrefs } from "./prefs.ts";

test("anything foreign gives the defaults", () => {
  for (const v of [undefined, "x", "2.150.1", "1.300.1", "1.150", "1.150.2"]) {
    assert.deepEqual(parsePrefs(v), { size: 100, aloud: true }, String(v));
  }
});

test("a good value reads back", () => {
  assert.deepEqual(parsePrefs("1.150.0"), { size: 150, aloud: false });
  assert.equal(formatPrefs({ size: 200, aloud: true }), "1.200.1");
  assert.deepEqual(parsePrefs(formatPrefs({ size: 125, aloud: false })), { size: 125, aloud: false });
});
