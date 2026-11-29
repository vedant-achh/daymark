export function GET() {
  return Response.json({
    elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY),
    sarvam: Boolean(process.env.SARVAM_API_KEY),
    database: process.env.DATABASE_URL ? "postgres" : "pglite",
  });
}
