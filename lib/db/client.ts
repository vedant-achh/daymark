import "server-only";
import { sql } from "drizzle-orm";
import { mkdir, readFile } from "node:fs/promises";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

export type Db = PgDatabase<PgQueryResultHKT>;

const slot = "__daymarkDb";

// The migrator costs three round trips (schema, table, last row) even when nothing is new. This is one: the newest
// migration the database has applied, against the journal's last. A fresh database has no table, so the query fails
// and the migrator runs. drizzle stores each migration's journal `when` as created_at.
async function upToDate(db: Db, folder: string): Promise<boolean> {
  try {
    const journal = JSON.parse(await readFile(`${folder}/meta/_journal.json`, "utf8")) as { entries: { when: number }[] };
    const last = Math.max(...journal.entries.map((entry) => entry.when));
    const result: unknown = await db.execute(sql`select max(created_at) as last from drizzle.__drizzle_migrations`);
    const rows = (Array.isArray(result) ? result : (result as { rows: unknown[] }).rows) as { last: string | number | null }[];
    return Number(rows[0]?.last ?? 0) >= last;
  } catch {
    return false;
  }
}

async function open(): Promise<Db> {
  const migrationsFolder = "drizzle";
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    // prepare: false because the pooled URL is pgbouncer in transaction mode, which cannot hold named statements.
    // connect_timeout fails a dead connection in 10 s instead of hanging the request; idle_timeout lets a quiet
    // instance give its connections back to the pooler.
    const db = drizzle(postgres(url, { max: 5, prepare: false, connect_timeout: 10, idle_timeout: 20 }));
    if (!(await upToDate(db, migrationsFolder))) {
      try {
        await migrate(db, { migrationsFolder });
      } catch (err) {
        // Two cold instances can race the same migration; the loser's transaction fails on a duplicate. Give the
        // winner a moment, then only rethrow if the database is still behind.
        await new Promise((resolve) => setTimeout(resolve, 1500));
        if (!(await upToDate(db, migrationsFolder))) throw err;
      }
    }
    return db;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  await mkdir(dir, { recursive: true });
  const db = drizzle({ client: new PGlite(dir) });
  await migrate(db, { migrationsFolder });
  return db;
}

// The promise is kept, not the instance, so two calls before the first resolves share one database.
export function getDb(): Promise<Db> {
  const g = globalThis as { [slot]?: Promise<Db> };
  g[slot] ??= open().catch((err) => {
    delete g[slot];
    throw err;
  });
  return g[slot];
}
