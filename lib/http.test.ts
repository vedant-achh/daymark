import test from "node:test";
import assert from "node:assert/strict";
import { readJsonObject, sameOrigin } from "./http.ts";

const post = (type: string, body: string) =>
  new Request("http://localhost/api/demo", { method: "POST", body, headers: { "content-type": type } });
const from = (headers: Record<string, string>) =>
  new Request("http://localhost:3000/api/documents", { method: "POST", headers });

test("sameOrigin refuses another site's Origin, a cross-site fetch and a request with no Origin, and passes its own", () => {
  assert.equal(sameOrigin(from({ origin: "https://evil.example", host: "localhost:3000" })), false);
  assert.equal(sameOrigin(from({ "sec-fetch-site": "cross-site" })), false);
  // A browser always sends an Origin on a POST, so a request without one is a script (lib/http.ts).
  assert.equal(sameOrigin(from({ host: "localhost:3000" })), false);
  assert.equal(sameOrigin(from({ origin: "http://localhost:3000", host: "localhost:3000" })), true);
});

test("sameOrigin refuses an Origin of null or one that isn't a URL, without throwing", () => {
  assert.equal(sameOrigin(from({ origin: "null", host: "localhost:3000" })), false); // what a sandboxed frame sends
  assert.equal(sameOrigin(from({ origin: "not a url", host: "localhost:3000" })), false);
});

test("readJsonObject passes a JSON object labelled application/json and refuses everything else", async () => {
  assert.deepEqual(await readJsonObject(post("application/json; charset=utf-8", '{"slug":"selvi"}')), { slug: "selvi" });
  assert.equal(await readJsonObject(post("text/plain", '{"slug":"selvi"}')), null); // what another site can post with no preflight
  assert.equal(await readJsonObject(post("application/json", "{slug")), null);
  assert.equal(await readJsonObject(post("application/json", '["selvi"]')), null);
});

test("readJsonObject refuses a body with no Content-Type, takes an upper-case media type, and refuses a JSON null", async () => {
  // A byte body, unlike a string one, gets no Content-Type of its own.
  const unlabelled = new Request("http://localhost/api/demo", { method: "POST", body: new TextEncoder().encode('{"slug":"selvi"}') });
  assert.equal(unlabelled.headers.get("content-type"), null);
  assert.equal(await readJsonObject(unlabelled), null);
  assert.deepEqual(await readJsonObject(post("Application/JSON", '{"slug":"selvi"}')), { slug: "selvi" });
  assert.equal(await readJsonObject(post("application/json", "null")), null);
});

test("readJsonObject reads a body up to 32 KB and refuses a larger one", async () => {
  const sized = (bytes: number) => `{"note":"${"a".repeat(bytes - 11)}"}`; // the JSON around the note is 11 bytes
  assert.deepEqual(await readJsonObject(post("application/json", sized(32 * 1024))), { note: "a".repeat(32 * 1024 - 11) });
  assert.equal(await readJsonObject(post("application/json", sized(32 * 1024 + 1))), null);
});
