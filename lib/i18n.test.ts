import test from "node:test";
import assert from "node:assert/strict";
import { bannedIn } from "./engine/wording.ts";
import { core, dayPart, type Message, registerStrings, t } from "./i18n.ts";
import * as agent from "./i18n/agent.ts";
import * as pack from "./i18n/board-pack.ts";
import * as cow from "./i18n/coworkers.ts";
import * as decl from "./i18n/declaration.ts";
import * as docs from "./i18n/documents.ts";
import * as gen from "./i18n/general.ts";
import * as gig from "./i18n/gig.ts";
import * as print from "./i18n/print.ts";
import * as priv from "./i18n/privacy.ts";
import * as rest from "./i18n/restore.ts";
import * as sign from "./i18n/signers.ts";
import * as about from "./i18n/about.ts";
import * as caseF from "./i18n/case.ts";
import * as csv from "./i18n/csv.ts";
import * as help from "./i18n/help.ts";
import * as hisaab from "./i18n/hisaab.ts";
import * as off from "./i18n/offline.ts";
import * as set from "./i18n/settings.ts";
import * as start from "./i18n/start.ts";
import * as st from "./i18n/states.ts";

// Each feature file under its key prefix.
const files = { print, pack, sign, decl, gig, docs, priv, gen, rest, cow, agent };
// Plan 04's files, under their prefixes.
const plan04 = { help, case: caseF, hisaab, csv, set, start, about, off, st };

test("a co-worker's day names the person, as the read-back does; the worker's own day doesn't", () => {
  assert.equal(dayPart("hi", { part: "full", person: "राजू" }), "राजू का पूरा दिन");
  assert.equal(dayPart("en", { part: "full", person: "Raju" }), "Raju's full day");
  assert.equal(dayPart("hi", { part: "half" }), "आधा दिन");
});

test("no key is defined in two places", () => {
  const keys = [core.hi, ...Object.values({ ...files, ...plan04 }).map((file) => file.hi)].flatMap((table) => Object.keys(table));
  assert.deepEqual(keys.filter((key, i) => keys.indexOf(key) !== i), []);
});

test("every feature key starts with its file's prefix", () => {
  for (const [prefix, file] of Object.entries(files)) {
    assert.deepEqual(Object.keys(file.hi).filter((key) => !key.startsWith(prefix)), [], prefix);
  }
});

test("every key in this plan's files starts with its prefix", () => {
  for (const [prefix, file] of Object.entries(plan04)) {
    assert.deepEqual(Object.keys(file.hi).filter((key) => !key.startsWith(prefix)), [], prefix);
    assert.deepEqual(Object.keys(file.en).toSorted(), Object.keys(file.hi).toSorted(), `${prefix} en`);
    assert.deepEqual(Object.keys(file.ta).toSorted(), Object.keys(file.hi).toSorted(), `${prefix} ta`);
  }
  assert.equal(help.hi.helpTitle, "मदद");
  assert.equal(set.hi.setTitle, "सेटिंग्स");
  assert.equal(about.hi.aboutTitle, "Daymark के बारे में");
  assert.equal(start.hi.startOwn, "अपना शुरू करें");
});

test("a registered table serves its language, and a missing key reads in English", () => {
  registerStrings("bn", { helpTitle: "সাহায্য" });
  assert.equal(t("bn", "helpTitle"), "সাহায্য");
  assert.equal(t("bn", "setTitle"), "Settings");
  registerStrings("bn", {});
  assert.equal(t("bn", "helpTitle"), "Help");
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

test("bannedIn finds Tamil 'entitled' and 'proofs', and still leaves Aadhaar alone", () => {
  assert.equal(bannedIn("நீங்கள் இதற்கு உரிமையுடையவர்"), "உரிமையுடைய");
  assert.equal(bannedIn("நீங்கள் இந்த உரிமை பெறுவீர்கள்"), "உரிமை பெற");
  assert.equal(bannedIn("பணம் பெற உரிமை உண்டு"), "பெற உரிமை");
  assert.equal(bannedIn("இவை உங்கள் வேலையின் ஆதாரங்கள்"), "ஆதாரங்க");
  assert.equal(bannedIn("ஆதார் அட்டையின் நகல்"), null);
});

test("bannedIn spares only the named bodies: the legal services authorities and slot 5's form", () => {
  assert.equal(bannedIn("National Legal Services Authority (NALSA): 15100"), null);
  assert.equal(bannedIn("Delhi State Legal Services Authority"), null);
  assert.equal(bannedIn("राष्ट्रीय विधिक सेवा प्राधिकरण (NALSA): 15100"), null);
  assert.equal(bannedIn("दिल्ली राज्य विधिक सेवा प्राधिकरण"), null);
  assert.equal(bannedIn("National Legal Services Authority gives legal advice"), "legal");
  assert.equal(bannedIn("यह वैधानिक है"), "वैध");
  assert.equal(bannedIn("विधिक सलाह"), "विधिक");
  assert.equal(bannedIn("Your Employment Certificate is ready"), "certificate");
  assert.equal(bannedIn("You may be eligible"), "eligible");
  assert.equal(bannedIn("Eligible workers only"), "eligible");
  assert.equal(bannedIn("यह लीगल है"), "लीगल");
  assert.equal(bannedIn("आप योग्य हैं"), "योग्य");
});

test("no string uses a banned word", () => {
  const tables = new Map<string, Record<string, Message> | null>([["core hi", core.hi], ["core en", core.en], ["core ta", core.ta]]);
  for (const [prefix, file] of Object.entries({ ...files, ...plan04 })) {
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

