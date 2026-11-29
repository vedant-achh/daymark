import test from "node:test";
import assert from "node:assert/strict";
import { dirOf, LANGUAGES, languageOf } from "./languages.ts";

const CODES = ["hi", "en", "ta", "bn", "gu", "mr", "ne", "or", "te", "kn", "ml", "as", "pa", "ur", "sd", "ks", "brx", "doi", "kok", "mai", "mni", "sa", "sat"];

test("23 languages, each code once", () => {
  assert.deepEqual(LANGUAGES.map((l) => l.code), CODES);
  assert.equal(languageOf("bn")?.name, "বাংলা");
  assert.equal(languageOf("xx"), null);
});

test("hi, ta and en are the only checked ones", () => {
  assert.deepEqual(LANGUAGES.filter((l) => l.checked).map((l) => l.code).toSorted(), ["en", "hi", "ta"]);
});

test("ur, ks and sd run right to left, and nothing else does", () => {
  assert.deepEqual(LANGUAGES.filter((l) => l.dir === "rtl").map((l) => l.code), ["ur", "sd", "ks"]);
  assert.equal(dirOf("ur"), "rtl");
  assert.equal(dirOf("hi"), "ltr");
  assert.equal(dirOf("zz"), "ltr");
});

test("the eight with no voice open chat", () => {
  assert.deepEqual(LANGUAGES.filter((l) => l.voice === "chat").map((l) => l.code).toSorted(),
    ["brx", "doi", "kok", "ks", "mai", "mni", "sa", "sat"]);
});

test("intl and speech locales follow the rule", () => {
  assert.equal(languageOf("hi")?.intl, "hi-IN-u-nu-latn");
  assert.equal(languageOf("mni")?.intl, "mni-Mtei-IN-u-nu-latn");
  assert.equal(languageOf("mni")?.speech, "mni-Mtei-IN");
  assert.equal(languageOf("ks")?.speech, "ks-Arab-IN");
  assert.equal(languageOf("sd")?.intl, "sd-Arab-IN-u-nu-latn");
  assert.equal(languageOf("sat")?.speech, "sat-Olck-IN");
});

// Node's ICU doesn't give Indian grouping for these eight (ks even uses an Arabic comma). If an ICU update changes
// one, this list is the thing to edit, so a change in Node shows up here.
const NOT_INDIAN_GROUPING = ["kn", "ur", "sd", "ks", "doi", "mai", "mni", "sat"];

test("every intl locale gives Latin digits, and Indian grouping except the eight ICU doesn't have", () => {
  for (const l of LANGUAGES) {
    const out = new Intl.NumberFormat(l.intl).format(1234567);
    assert.equal(out.replace(/[^\p{Nd}]/gu, ""), "1234567", `${l.code}: ${out}`);
    assert.match(out, /^[0-9,\u060c]+$/u, l.code);
    if (NOT_INDIAN_GROUPING.includes(l.code)) assert.notEqual(out, "12,34,567", `${l.code} now groups as Indian: remove it from the list`);
    else assert.equal(out, "12,34,567", l.code);
  }
  assert.equal(LANGUAGES.length - NOT_INDIAN_GROUPING.length, 15);
});
