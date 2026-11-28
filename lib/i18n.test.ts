import test from "node:test";
import assert from "node:assert/strict";
import { bannedIn } from "./engine/wording.ts";
import { core, dayPart, type Message } from "./i18n.ts";
import * as pack from "./i18n/board-pack.ts";
import * as decl from "./i18n/declaration.ts";
import * as docs from "./i18n/documents.ts";
import * as gen from "./i18n/general.ts";
import * as gig from "./i18n/gig.ts";
import * as print from "./i18n/print.ts";
import * as priv from "./i18n/privacy.ts";
import * as sign from "./i18n/signers.ts";

// Each feature file under its key prefix.
const files = { print, pack, sign, decl, gig, docs, priv, gen };

test("a co-worker's day names the person, as the read-back does; the worker's own day doesn't", () => {
  assert.equal(dayPart("hi", { part: "full", person: "राजू" }), "राजू का पूरा दिन");
  assert.equal(dayPart("en", { part: "full", person: "Raju" }), "Raju's full day");
  assert.equal(dayPart("hi", { part: "half" }), "आधा दिन");
});

test("no key is defined in two places", () => {
  const keys = [core.hi, ...Object.values(files).map((file) => file.hi)].flatMap((table) => Object.keys(table));
  assert.deepEqual(keys.filter((key, i) => keys.indexOf(key) !== i), []);
});

test("every feature key starts with its file's prefix", () => {
  for (const [prefix, file] of Object.entries(files)) {
    assert.deepEqual(Object.keys(file.hi).filter((key) => !key.startsWith(prefix)), [], prefix);
  }
});

test("bannedIn finds a banned word in each script, and leaves an official form's name and Aadhaar alone", () => {
  assert.equal(bannedIn("Keep this as PROOF of your work"), "proof");
  assert.equal(bannedIn("यह क़ानूनी है"), "कानूनी"); // क़ as one code point
  assert.equal(bannedIn("यह क़ानूनी है"), "कानूनी"); // क with a combining nukta
  assert.equal(bannedIn("இது உத்தரவாதம்"), "உத்தரவாத");
  assert.equal(bannedIn("Upload it as the Self Declaration of Employment Certificate"), null);
  assert.equal(bannedIn("रोजगार संबंधी प्रमाण-पत्र"), null);
  assert.equal(bannedIn("ஆதார் எண்ணை இங்கே எழுத வேண்டாம்"), null);
});

test("no string uses a banned word", () => {
  const tables = new Map<string, Record<string, Message> | null>([["core hi", core.hi], ["core en", core.en], ["core ta", core.ta]]);
  for (const [prefix, file] of Object.entries(files)) {
    for (const lang of ["hi", "en", "ta"] as const) tables.set(`${prefix} ${lang}`, file[lang]);
  }
  for (const [name, table] of tables) {
    for (const [key, message] of Object.entries(table ?? {})) {
      for (const text of typeof message === "string" ? [message] : [message.one, message.other]) {
        assert.equal(bannedIn(text), null, `${name} ${key}: ${text}`);
      }
    }
  }
});
