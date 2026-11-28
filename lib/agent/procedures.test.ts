import test from "node:test";
import assert from "node:assert/strict";
import { PROCEDURES, START_PROCEDURES } from "./procedures.ts";
import type { ProcedureName } from "./procedures.ts";
import { TOOL_FIRST } from "./procedures/tool-first.ts";
import { TOOLS } from "./tools.ts";

// Task 13's seven. settlement, first_run and board_pack come with Tasks 10 to 12.
const RECORD_PROCEDURES: readonly ProcedureName[] = ["catch_up", "fix_mistake", "money_questions", "unpaid_wages",
  "anything_else", "first_conversation", "settings_and_privacy"];
// The wording bans (spec §7.4 and §9), and "eligible", which a scheme reply never says, in English and in Hindi. Hindi
// is compared after NFC normalisation. "अधिकार" is left out, since it is inside "अधिकारी", an officer.
const BANNED = /proof|certificate|legal|guarantee|you will get|entitled|eligible/i;
const BANNED_HI = ["सबूत", "प्रमाण", "सर्टिफिकेट", "कानूनी", "क़ानूनी", "लीगल", "गारंटी", "हकदार", "हक़दार", "मिलेगा",
  "मिलेगी", "मिलेंगे", "पात्र", "योग्य"];
const DASHES = [String.fromCodePoint(0x2013), String.fromCodePoint(0x2014)];

const written = PROCEDURES.filter((p) => p.content !== "");

test("the seven record procedures have content, every procedure is under 3,000 characters with a trigger, START_PROCEDURES holds at most five, and none names a banned word", () => {
  for (const name of RECORD_PROCEDURES) assert.ok(written.some((p) => p.name === name), `${name} has content`);
  for (const { name, trigger, content } of written) {
    assert.ok(content.length < 3_000, `${name} is ${content.length} characters`);
    assert.ok(trigger.trim() !== "", `${name} has a trigger`);
    const text = `${trigger}\n${content}`.normalize("NFC");
    assert.doesNotMatch(text, BANNED, name);
    for (const word of BANNED_HI) assert.ok(!text.includes(word.normalize("NFC")), `${name} says ${word}`);
    for (const dash of DASHES) assert.ok(!text.includes(dash), `${name} has a dash`);
  }
  assert.ok(START_PROCEDURES.length <= 5, `${START_PROCEDURES.length} start procedures`);
});

test("every name a procedure puts in backticks is one of the agent's tools, or a result's say", () => {
  const known = new Set<string>([...TOOLS.map((t) => t.name), "say"]);
  for (const { name, content } of written) {
    for (const [, token] of content.matchAll(/`([^`]*)`/g)) assert.ok(token !== undefined && known.has(token), `${name}: ${token}`);
  }
});

test("each of the seven ends on the first-call rule", () => {
  for (const name of RECORD_PROCEDURES) {
    const procedure = PROCEDURES.find((p) => p.name === name);
    assert.ok(procedure?.content.endsWith(TOOL_FIRST), name);
  }
});

// ElevenLabs keeps the five most recently started procedures, preloaded ones included.
test("START_PROCEDURES preloads at most four, so one of the five slots stays free for a procedure its trigger loads", () => {
  assert.ok(START_PROCEDURES.length <= 4, `${START_PROCEDURES.length} start procedures`);
});

// If start order decides which procedure is oldest, the one to drop first is the one only a conversation's start needs.
test("first_conversation is the first start procedure", () => {
  assert.equal(START_PROCEDURES[0], "first_conversation");
});
