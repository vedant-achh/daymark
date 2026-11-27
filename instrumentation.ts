export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDb } = await import("./lib/db/client.ts");
  const { seed } = await import("./lib/record/seed.ts");
  await seed(await getDb(), new Date());
}
