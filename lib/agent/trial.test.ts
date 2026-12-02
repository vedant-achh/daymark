import test from "node:test";
import assert from "node:assert/strict";
import { parsedRight, runCount, textBeforeTool, TRIAL_SAY } from "./trial.ts";

const work = (date: string, more: object = {}) => ({ kind: "work", employer_id: "e1", date, rate_rupees: 700, ...more });
const advance = { kind: "advance", employer_id: "e1", date: "2026-11-28", amount_rupees: 500 };
const entry = (...items: object[]) => ({ name: "prepare_entry", params: { items } });
const halfSaturday = work("2026-11-28", { part: "half" });

test("parsedRight takes the week as a range plus a half Saturday, or as six days", () => {
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-27" }), halfSaturday, advance)]), true);
  // Six days, with the part given or left out, over two calls with another tool's call between them.
  assert.equal(parsedRight([
    entry(work("2026-11-23", { part: "full" }), work("2026-11-24"), work("2026-11-25")),
    { name: "open_screen", params: { screen: "home" } },
    entry(work("2026-11-26"), work("2026-11-27"), halfSaturday, advance),
  ]), true);
});

test("parsedRight refuses a full Saturday, an advance of 700 or another employer", () => {
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-28" }), advance)]), false);
  // The whole week full, and Saturday again as a half day.
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-28" }), halfSaturday, advance)]), false);
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-27" }), halfSaturday, { ...advance, amount_rupees: 700 })]), false);
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-27" }), { ...halfSaturday, employer_id: "e2" }, advance)]), false);
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-27" }),
    { kind: "work", new_employer: "Sharma ji", date: "2026-11-28", part: "half", rate_rupees: 700 }, advance)]), false);
});

test("parsedRight reads a blank or null to and part as absent, as the engine does", () => {
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-27", part: "" }), { ...halfSaturday, to: " " }, advance)]), true);
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-27", part: null }), { ...halfSaturday, to: null }, advance)]), true);
  // A `to` or `part` that is there but isn't text is refused, as the engine refuses it.
  assert.equal(parsedRight([entry(work("2026-11-23", { to: ["2026-11-27"] }), halfSaturday, advance)]), false);
  assert.equal(parsedRight([entry(work("2026-11-23", { to: "2026-11-27", part: [] }), halfSaturday, advance)]), false);
});

test("runCount takes 1 to 40 runs, and 20 when none is given", () => {
  assert.equal(runCount(undefined), 20);
  assert.equal(runCount("1"), 1);
  assert.equal(runCount("40"), 40);
  for (const arg of ["41", "200", "0", "-3", "2.5", "x", ""]) assert.equal(runCount(arg), null, arg);
});

test("TRIAL_SAY gives the 28th as a half day", () => {
  assert.ok(TRIAL_SAY.includes("आधा"));
  assert.ok(!TRIAL_SAY.includes("छह पूरे दिन"), "Task 1's SAY, six full days");
});

test("textBeforeTool flags words before the first tool call", () => {
  assert.equal(textBeforeTool([{ type: "agent_chat_response_part", text: "I'll call prepare_entry." }, { type: "client_tool_call" }]), true);
  assert.equal(textBeforeTool([{ type: "agent_response", text: "ठीक है" }, { type: "client_tool_call" }]), true);
});

test("textBeforeTool ignores words after the tool result, and blank text parts", () => {
  assert.equal(textBeforeTool([
    { type: "agent_chat_response_part", text: "" },
    { type: "agent_chat_response_part", text: " \n" },
    { type: "agent_chat_response_part" },
    { type: "client_tool_call" },
    { type: "agent_response", text: TRIAL_SAY },
  ]), false);
});
