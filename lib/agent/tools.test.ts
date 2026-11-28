import test from "node:test";
import assert from "node:assert/strict";
import { VERDICTS } from "../engine/answer.ts";
import { api } from "./api.ts";
import { ITEMS_PER_CALL } from "./config.ts";
import { PROCEDURES, START_PROCEDURES } from "./procedures.ts";
import { TOOLS } from "./tools.ts";
import type { ToolName } from "./tools.ts";

// The parts of a tool's JSON schema these tests read.
type Schema = { type?: string; description?: string; enum?: readonly unknown[]; properties?: Record<string, Schema>;
  items?: Schema; minItems?: number; maxItems?: number };

const declared = (name: ToolName) => {
  const tool = TOOLS.find((t) => t.name === name);
  assert.ok(tool, `${name} is declared`);
  return tool;
};
const propertiesOf = (name: ToolName) => (declared(name).parameters as Schema).properties ?? {};

test("every tool name is unique, and there are 22", () => {
  assert.equal(new Set(TOOLS.map((t) => t.name)).size, 22);
  assert.equal(TOOLS.length, 22);
});

test("prepare_entry caps its items at ITEMS_PER_CALL", () => {
  const { items } = propertiesOf("prepare_entry");
  assert.equal(items?.minItems, 1);
  assert.equal(items?.maxItems, ITEMS_PER_CALL);
  assert.match(declared("prepare_entry").description, new RegExp(`\\bat most ${ITEMS_PER_CALL}\\b`));
});

test("no parameter asks for Aadhaar or a bank number", () => {
  // Every name, description and listed value, the nested item's included.
  assert.doesNotMatch(JSON.stringify(TOOLS), /aadhaar|bank|ifsc|account number/i);
});

test("answer_card's verdict lists the five verdicts", () => {
  assert.deepEqual(propertiesOf("answer_card").verdict?.enum, VERDICTS);
});

test("share_document and call_number take no free digits", () => {
  for (const name of ["share_document", "call_number"] as const) {
    const properties = Object.entries(propertiesOf(name));
    assert.ok(properties.length > 0, name);
    for (const [key, schema] of properties) {
      // Each value is the id of something in the record or the pack data, or a choice from a list.
      assert.equal(schema.type, "string", `${name}.${key}`);
      assert.ok(key.endsWith("_id") || schema.enum !== undefined, `${name}.${key}`);
      assert.doesNotMatch(key, /phone|number|recipient|contact|^to$/i, `${name}.${key}`);
    }
  }
});

test("each procedure name appears once, and START_PROCEDURES names only listed procedures", () => {
  const names = PROCEDURES.map((p) => p.name);
  assert.equal(new Set(names).size, 10);
  assert.equal(names.length, 10);
  for (const name of START_PROCEDURES) assert.ok(names.includes(name), name);
});

test("a 2xx answer that isn't JSON throws with the method, the path and the status", async (t) => {
  const key = process.env.ELEVENLABS_API_KEY;
  t.after(() => {
    if (key === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = key;
  });
  process.env.ELEVENLABS_API_KEY = "canary-not-a-key-7f3a";
  // A page from something in the way, such as a proxy, longer than the start of a body an error may quote.
  const page = `<html>${"x".repeat(300)}</html>`;
  t.mock.method(globalThis, "fetch", async () => new Response(page, { status: 200 }));
  await assert.rejects(api("/v1/convai/agents", { method: "POST" }), (error: Error) => {
    assert.match(error.message, /^POST \/v1\/convai\/agents 200 /);
    assert.doesNotMatch(error.message, /canary/);
    assert.ok(!error.message.includes(page), "only the start of the body");
    return true;
  });
});
