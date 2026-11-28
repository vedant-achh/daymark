import test from "node:test";
import assert from "node:assert/strict";
import { readJsonObject } from "./http.ts";

const post = (type: string, body: string) =>
  new Request("http://localhost/api/demo", { method: "POST", body, headers: { "content-type": type } });

test("readJsonObject passes a JSON object labelled application/json and refuses everything else", async () => {
  assert.deepEqual(await readJsonObject(post("application/json; charset=utf-8", '{"slug":"selvi"}')), { slug: "selvi" });
  assert.equal(await readJsonObject(post("text/plain", '{"slug":"selvi"}')), null); // what another site can post with no preflight
  assert.equal(await readJsonObject(post("application/json", "{slug")), null);
  assert.equal(await readJsonObject(post("application/json", '["selvi"]')), null);
});
