import test from "node:test";
import assert from "node:assert/strict";
import { activityAfterAgentSpeech, shownWords } from "./stream.ts";

// Spec 7.6, "Still there?": 10 seconds of the worker's turn with no speech, typing or tap, the agent asks once, and at
// zero (QUIET_END_S, 20 seconds in all) the app ends. Only the worker's activity resets the clock.
test("the agent's still-there question, asked 10 s into a silent turn, does not reset the quiet clock", () => {
  assert.equal(activityAfterAgentSpeech({ now: 30_000, lastActivity: 20_000, replyToWorker: false }), 20_000);
});

test("a reply to the worker, however long it took, starts the clock again", () => {
  assert.equal(activityAfterAgentSpeech({ now: 45_000, lastActivity: 20_000, replyToWorker: true }), 45_000);
});

test("the agent's first words, early in a conversation, start the clock", () => {
  assert.equal(activityAfterAgentSpeech({ now: 3_000, lastActivity: 1_000, replyToWorker: false }), 3_000);
});

// Spec 7.6, "Writing (chat)": a word is never split, so Indic conjuncts stay whole.
test("a reply still streaming shows up to its last space, and keeps a half-arrived word back", () => {
  assert.equal(shownWords("नमस्ते रमेश जी, आज क्ष", false), "नमस्ते रमेश जी, आज");
  assert.equal(shownWords("नमस्ते", false), "");
  assert.equal(shownWords("नमस्ते रमेश ", false), "नमस्ते रमेश");
});

test("a finished reply shows whole", () => {
  assert.equal(shownWords("नमस्ते रमेश जी, आज क्ष", true), "नमस्ते रमेश जी, आज क्ष");
});
