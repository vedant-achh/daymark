import test from "node:test";
import assert from "node:assert/strict";
import { endingOf } from "./endings.ts";

// Spec section 7.6's table of endings.

test("max_duration_exceeded is the time limit, not an error", () => {
  assert.equal(endingOf({ reason: "error", contextType: "max_duration_exceeded" }), "time_limit");
});

test("reason agent is the agent's end", () => {
  assert.equal(endingOf({ reason: "agent" }), "agent");
});

test("the recorded busy code is Busy", () => {
  // No close code was seen in the spike (docs/research/agent-spike.md, "Not measured"), so this is the spec's default:
  // close code 4300, or a close reason naming a quota, a limit or concurrency.
  assert.equal(endingOf({ reason: "error", closeCode: 4300 }), "busy");
  assert.equal(endingOf({ reason: "error", closeCode: 1008, closeReason: "Concurrency limit reached" }), "busy");
  assert.equal(endingOf({ reason: "error", closeReason: "Quota exceeded" }), "busy");
});

test("an unknown error is Dropped", () => {
  assert.equal(endingOf({ reason: "error", closeCode: 1006, closeReason: "" }), "dropped");
  assert.equal(endingOf({ reason: "error" }), "dropped");
});

test("the app's own quiet end is Quiet", () => {
  assert.equal(endingOf({ reason: "user", app: "quiet" }), "quiet");
});

test("the worker's own end is User, and 15 seconds without a connection is Couldn't connect", () => {
  assert.equal(endingOf({ reason: "user", app: "user" }), "user");
  assert.equal(endingOf({ app: "timeout" }), "no_connect");
});
