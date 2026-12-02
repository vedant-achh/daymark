import test from "node:test";
import assert from "node:assert/strict";
import "./i18n/all.ts";
import { type LangCode, LANGUAGES } from "./engine/languages.ts";
import { core, type Message, type MessageKey, missingKeys, registeredStrings, screenLang, t } from "./i18n.ts";

// The languages whose screens are written in the language itself (README, "23 languages"). A key one of them lacks
// doesn't show one English word: it turns that worker's whole app to English, so each must have every key.
const FULL_SCREENS: LangCode[] = ["ta", "bn", "mr", "gu", "pa", "te", "kn", "ml"];

test("every language with its own screens has every key, so its worker doesn't land on English screens", () => {
  for (const lang of FULL_SCREENS) {
    assert.deepEqual(missingKeys(lang), [], lang);
    assert.equal(screenLang(lang), lang, lang);
  }
});

// The {names} in a message's text. A translation that drops {amount} prints a blank where the money goes.
const holes = (message: Message): string[] =>
  [...new Set((typeof message === "string" ? message : message.other).match(/\{\w+\}/g) ?? [])].toSorted();

test("every translated string keeps the English string's {placeholders}", () => {
  for (const { code } of LANGUAGES) {
    const table = code === "ta" ? core.ta : registeredStrings(code);
    for (const [key, message] of Object.entries(table ?? {})) {
      if (message === undefined) continue;
      // t("en", key) with no values leaves each {name} in place, and gives a plural's `other` form.
      const want = holes(t("en", key as MessageKey));
      // A plural is always given its count, so a translation may name {count} where English doesn't.
      const own = holes(message).filter((hole) => hole !== "{count}" || want.includes(hole) || typeof message === "string");
      assert.deepEqual(own, want, `${code} ${key}`);
    }
  }
});
