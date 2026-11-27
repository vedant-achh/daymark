import { randomBytes } from "node:crypto";
import type { Db } from "./client.ts";

const migrationsFolder = "drizzle";

export async function freshDb(): Promise<{ db: Db; close(): Promise<void> }> {
  const serverUrl = process.env.TEST_DATABASE_URL;
  if (serverUrl) return freshPostgres(serverUrl);
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite();
  const db = drizzle({ client });
  await migrate(db, { migrationsFolder });
  return { db, close: () => client.close() };
}

async function freshPostgres(serverUrl: string) {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const name = `t_${randomBytes(6).toString("hex")}`;
  const admin = postgres(serverUrl, { max: 1 });
  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  const client = postgres(url.toString(), { max: 2 }); // connects lazily
  const close = async () => {
    try {
      await client.end();
      await admin.unsafe(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    } finally {
      await admin.end();
    }
  };
  try {
    await admin.unsafe(`CREATE DATABASE ${name}`);
    const db = drizzle(client);
    await migrate(db, { migrationsFolder });
    return { db, close };
  } catch (err) {
    // Best effort: open sockets would hang node --test, but the original error is the one to report.
    await close().catch(() => {});
    throw err;
  }
}
