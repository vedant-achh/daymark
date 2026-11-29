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

test("every intl locale gives Latin digits", () => {
  // Digits only: Node's ICU groups kn, ur, sd, doi, mai, mni and sat as 1,234,567 and ks with an Arabic comma, not
  // 12,34,567, so grouping is left to whoever formats money (see the task report).
  for (const l of LANGUAGES) {
    const out = new Intl.NumberFormat(l.intl).format(1234567);
    assert.equal(out.replace(/[^\p{Nd}]/gu, ""), "1234567", `${l.code}: ${out}`);
    assert.match(out, /^[0-9,\u060c]+$/u, l.code);
  }
});
