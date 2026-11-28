export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDb } = await import("./lib/db/client.ts");
  const { seed } = await import("./lib/record/seed.ts");
  const { cookieSecret } = await import("./lib/record/settings.ts");
  const db = await getDb();
  await seed(db, new Date());
  await cookieSecret(db); // the key that signs worker cookies, made once per database
}
