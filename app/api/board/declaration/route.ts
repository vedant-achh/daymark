import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { makeDeclaration, readDeclarationReview } from "@/lib/record/declaration";
import { writer } from "@/lib/session";

const HASH = /^[0-9a-f]{64}$/;

// Makes the Self Declaration when the worker taps "मैंने जाँच लिया". The server sets how and mode: a tap here is a tap (S5).
// 409 means the record changed since the review was shown, and the page reads the new one.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const reviewHash = body?.reviewHash;
  const warning = body?.warning;
  if (typeof reviewHash !== "string" || !HASH.test(reviewHash) || (warning !== "spoken" && warning !== "shown")) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const now = new Date();
  const own = await writer(db, {}, { now }); // a demo visitor declares on their own copy, so the review hash may no longer match
  if (!own.ok) return Response.json({ reason: own.reason }, { status: own.status });
  const { worker } = own;
  // The review the visitor saw was the shared demo's, and the copy has ids and receipts of its own, so a copy made by this
  // very tap is reviewed again here and its hash is the one that counts.
  const fresh = own.copied ? await readDeclarationReview(db, worker.id, now, worker.lang) : null;
  const made = await makeDeclaration(db, worker.id, { reviewHash: fresh?.review.reviewHash ?? reviewHash, how: "tap", warning, mode: "tap" },
    { now, lang: worker.lang });
  if (made.ok) return Response.json({ id: made.id });
  return Response.json({ reason: made.reason }, { status: made.reason === "changed" ? 409 : 422 });
}
