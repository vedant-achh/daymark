import type { Db } from "../db/client.ts";
import { consents } from "../db/schema.ts";

// Turns the worker's consent on for the voice and chat checks, until plan 03's switch exists. Test routes only.
export async function grantTestConsent(db: Db, workerId: string, now: Date): Promise<void> {
  await db.insert(consents).values({ workerId, on: true, noticeVersion: "test", noticeHash: "test", how: "tap",
    mode: "tap", shown: "checked", at: now });
}
