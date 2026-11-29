import type { Db } from "../db/client.ts";
import { declarationDocument, declarationReview, type Review, saidChecked } from "../engine/declaration.ts";
import { todayIST } from "../engine/dates.ts";
import type { Lang } from "../engine/types.ts";
import { t } from "../i18n.ts";
import { coworkersByEmployer } from "./coworkers.ts";
import { saveDocument } from "./documents.ts";
import { readPack } from "./pack-answers.ts";
import { vouchesByEmployer } from "./vouch.ts";

const MAX_SAID = 500;
export type DeclarationInput = { reviewHash: string; how: "tap" | "words"; said?: string; warning: "spoken" | "shown";
  mode: "tap" | "voice" | "chat" };

// The review as the record stands now, and the warning to read to the worker (its `say`). Null when there's no review to
// open: no pack, or the worker hasn't said no one will sign.
export async function readDeclarationReview(db: Db, workerId: string, now: Date, lang: Lang): Promise<{ review: Review; say: string } | null> {
  const { review } = await readReview(db, workerId, now);
  return review ? { review, say: t(lang, "declWarning") } : null;
}

// The pack and the review made from it, with each employer's co-workers and what they have said read alongside.
async function readReview(db: Db, workerId: string, now: Date) {
  const [seen, coworkers, vouches] = await Promise.all([readPack(db, workerId, now), coworkersByEmployer(db, workerId), vouchesByEmployer(db, workerId)]);
  const review = seen && declarationReview(seen.view, seen.answers, todayIST(now), seen.pack.pack, coworkers, vouches);
  return { seen, review };
}

// Makes the Self Declaration once the worker has checked the review: a tap, or their own words with the button's words in
// them. The review is worked out again from the record, and if it no longer matches the hash the worker saw, nothing is
// made and the new review comes back. The document is built from that same read, so it holds the numbers the hash covered.
export async function makeDeclaration(db: Db, workerId: string, input: DeclarationInput, { now, lang }: { now: Date; lang: Lang }):
  Promise<{ ok: true; id: string } | { ok: false; reason: "changed"; review: Review }
    | { ok: false; reason: "not_open" | "not_checked" | "too_many_documents" }> {
  const { seen, review } = await readReview(db, workerId, now);
  if (!seen || !review) return { ok: false, reason: "not_open" };
  if (review.reviewHash !== input.reviewHash) return { ok: false, reason: "changed", review };
  // A tap is a tap, and words come from the agent or the chat. A plain "yes" isn't the worker's own statement.
  const checked = input.how === "tap" ? input.mode === "tap"
    : input.mode !== "tap" && typeof input.said === "string" && input.said.length <= MAX_SAID && saidChecked(input.said, lang);
  if (!checked) return { ok: false, reason: "not_checked" };
  return saveDocument(db, workerId,
    declarationDocument(review, seen.pack.pack, seen.view, seen.answers, now, lang, { how: input.how, warning: input.warning }), { now });
}
