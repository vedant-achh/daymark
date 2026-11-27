import { eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { employers, workers } from "../db/schema.ts";
import type { Employer, Worker } from "../engine/types.ts";

const uuidShape = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getWorker(db: Db, idOrSlug: string): Promise<Worker | null> {
  const by = uuidShape.test(idOrSlug) ? eq(workers.id, idOrSlug) : eq(workers.slug, idOrSlug);
  const [row] = await db.select().from(workers).where(by);
  if (!row) return null;
  const { createdAt: _, ...worker } = row;
  return worker;
}

export async function listEmployers(db: Db, workerId: string): Promise<Employer[]> {
  const rows = await db.select().from(employers).where(eq(employers.workerId, workerId)).orderBy(employers.createdAt, employers.name);
  return rows.map(({ id, name, aliases, phone, site, kind }) => ({ id, name, aliases, phone, site, kind }));
}
