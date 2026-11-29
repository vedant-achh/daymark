import { desc, eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { consents } from "../db/schema.ts";

// Whether the worker's latest consent row is on. No row means off.
// ponytail: plan 03's Task 7 owns this file and its whole version replaces this one at merge.
export async function readConsent(db: Db, workerId: string): Promise<boolean> {
  const [row] = await db.select({ on: consents.on }).from(consents).where(eq(consents.workerId, workerId))
    .orderBy(desc(consents.at)).limit(1);
  return row?.on ?? false;
}
