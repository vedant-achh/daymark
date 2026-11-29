import test from "node:test";
import assert from "node:assert/strict";
import { formatPrefs, parsePrefs } from "./prefs.ts";

const base = { hide: false, roman: false };

test("anything foreign gives the defaults", () => {
  for (const v of [undefined, "x", "2.150.1", "1.300.1", "1.150", "1.150.2", "1.150.1.2", "1.150.1.1"]) {
    assert.deepEqual(parsePrefs(v), { size: 100, aloud: true, ...base }, String(v));
  }
});

test("a good value reads back", () => {
  assert.deepEqual(parsePrefs("1.150.0"), { size: 150, aloud: false, ...base });
  assert.equal(formatPrefs({ size: 200, aloud: true, ...base }), "1.200.1");
  assert.deepEqual(parsePrefs(formatPrefs({ size: 125, aloud: false, ...base })), { size: 125, aloud: false, ...base });
  assert.deepEqual(parsePrefs("1.100.1.01"), { size: 100, aloud: true, hide: false, roman: true });
  assert.equal(formatPrefs({ size: 100, aloud: true, hide: true, roman: false }), "1.100.1.10");
});
