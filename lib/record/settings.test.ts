import test from "node:test";
import assert from "node:assert/strict";
import { freshDb } from "../db/testing.ts";
import { cookieSecret } from "./settings.ts";

test("making the cookie secret a second time keeps the first value", async () => {
  const { db, close } = await freshDb();
  try {
    const first = await cookieSecret(db);
    assert.match(first, /^[A-Za-z0-9_-]{43}$/); // 32 bytes as base64url
    assert.equal(await cookieSecret(db), first);
  } finally {
    await close();
  }
});
