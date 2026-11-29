import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { appSettings } from "../db/schema.ts";

const COOKIE_SECRET = "cookie_secret";

// The key that signs the worker cookie: 32 random bytes as base64url, made the first time it's asked for. The caller
// gets the stored value, never the bytes made here, so two processes that start together agree on one secret.
export async function cookieSecret(db: Db): Promise<string> {
  // Read first: once the row exists a start costs one read and no write.
  const [have] = await db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, COOKIE_SECRET));
  if (have) return have.value;
  await db.insert(appSettings).values({ key: COOKIE_SECRET, value: randomBytes(32).toString("base64url") }).onConflictDoNothing();
  const [row] = await db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, COOKIE_SECRET));
  if (!row) throw new Error("cookieSecret: the cookie_secret row is missing right after its insert");
  return row.value;
}
