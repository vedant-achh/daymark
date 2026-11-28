import "server-only";
import { mkdir } from "node:fs/promises";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

export type Db = PgDatabase<PgQueryResultHKT>;

const slot = "__daymarkDb";

async function open(): Promise<Db> {
  const migrationsFolder = "drizzle";
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const db = drizzle(postgres(url, { max: 5 }));
    await migrate(db, { migrationsFolder });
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
