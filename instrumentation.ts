export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDb } = await import("./lib/db/client.ts");
  const { seed } = await import("./lib/record/seed.ts");
  const { cookieSecret } = await import("./lib/record/settings.ts");
  const { sweepDeletions } = await import("./lib/record/privacy.ts");
  const db = await getDb();
  await seed(db, new Date());
  await cookieSecret(db); // the key that signs worker cookies, made once per database
  // Accounts whose wait ended while the server was down. With no key there are no ElevenLabs conversations to reach.
  const hooks = process.env.ELEVENLABS_API_KEY ? { deleteConversations: (await import("./lib/agent/eleven.ts")).deleteConversations } : {};
  await sweepDeletions(db, new Date(), hooks);
}
