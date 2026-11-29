import "../i18n/all.ts"; // a case for a worker in any complete language is written in that language
import type { Db } from "../db/client.ts";
import { caseSummary } from "../engine/case-summary.ts";
import type { Lang } from "../engine/types.ts";
import { saveDocument } from "./documents.ts";
import { readAnswers } from "./pack-answers.ts";
import { readRecord } from "./read.ts";

export type CaseMade = { ok: true; id: string } | { ok: false; reason: "not_found" | "no_entries" | "too_many_documents" };

// Makes one employer's case summary, frozen as the record stands now, and saves it. The employer is looked up in this
// worker's own record, so another worker's employer id is not_found (S18).
export async function makeCaseSummary(db: Db, workerId: string, employerId: string, { now, lang }: { now: Date; lang: Lang }): Promise<CaseMade> {
  const view = await readRecord(db, workerId);
  if (!view.employers.some((e) => e.id === employerId)) return { ok: false, reason: "not_found" };
  const draft = caseSummary(view, employerId, view.worker, now, lang, (await readAnswers(db, workerId)).skill ?? null);
  return draft ? saveDocument(db, workerId, draft, { now }) : { ok: false, reason: "no_entries" };
}

// The same function under plan 02's hook name.
export const caseHook = makeCaseSummary;
