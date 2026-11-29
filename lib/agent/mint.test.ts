import test from "node:test";
import assert from "node:assert/strict";
import { conversationIdOf, deviceOf } from "./mint.ts";

const issue = () => "server-issued";

test("the id comes from the response field", () => {
  assert.equal(conversationIdOf({ token: "t", conversation_id: "conv_abc" }, issue), "conv_abc");
});

test("it comes from the signed URL's query parameter", () => {
  const signed_url = "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=a1&conversation_signature=sig&conversation_id=conv_xyz";
  assert.equal(conversationIdOf({ signed_url }, issue), "conv_xyz");
});

test("a response with neither gets the server-issued id", () => {
  assert.equal(conversationIdOf({ signed_url: "wss://x.test/c?agent_id=a1" }, issue), "server-issued");
  assert.equal(conversationIdOf({ token: "t", conversation_id: "" }, issue), "server-issued");
  assert.equal(conversationIdOf({}, issue), "server-issued");
});

test("a device cookie is kept only in the shape the server mints", () => {
  const good = "A".repeat(22);
  assert.equal(deviceOf(good, issue), good);
  for (const bad of [undefined, "", "short", `${good}x`, `${"A".repeat(21)}=`, `${"A".repeat(21)}+`, "x".repeat(5000)]) {
    assert.equal(deviceOf(bad, issue), "server-issued");
  }
});
