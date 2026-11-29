import type { Db } from "../db/client.ts";
import { demoWeek, todayIST } from "../engine/dates.ts";
import { weeklyHisaab } from "../engine/hisaab.ts";
import type { Lang } from "../engine/types.ts";
import { saveDocument } from "./documents.ts";
import { readRecord } from "./read.ts";

export type HisaabMade =
  | { ok: true; id: string; share: string }
  | { ok: false; reason: "no_days" | "no_employer" | "too_many_documents" };

// Makes one employer's weekly hisaab, frozen as the record stands now, and saves it. The week is the last full one
// unless a caller names another. The share text comes back with the id, so the button needs no second request.
export async function makeHisaab(db: Db, workerId: string, employerId: string,
  { now, lang, week = demoWeek(todayIST(now)) }: { now: Date; lang: Lang; week?: { monday: string; saturday: string } }): Promise<HisaabMade> {
  const view = await readRecord(db, workerId);
  if (!view.employers.some((e) => e.id === employerId)) return { ok: false, reason: "no_employer" };
  const draft = weeklyHisaab(view, employerId, week, lang);
  if (!draft) return { ok: false, reason: "no_days" };
  const saved = await saveDocument(db, workerId, draft, { now });
  return saved.ok ? { ok: true, id: saved.id, share: draft.model.share } : saved;
}
