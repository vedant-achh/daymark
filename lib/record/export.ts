import type { Db } from "../db/client.ts";
import type { Lang } from "../engine/types.ts";
import { recordDocument } from "../engine/record-doc.ts";
import { saveDocument } from "./documents.ts";
import { readRecord } from "./read.ts";

// Makes the full record as a document, frozen as the record stands now, and saves it.
export async function makeRecordDocument(db: Db, workerId: string, { now, lang }: { now: Date; lang: Lang }):
  Promise<{ ok: true; id: string } | { ok: false; reason: "too_many_documents" }> {
  return saveDocument(db, workerId, recordDocument(await readRecord(db, workerId), now, lang), { now });
}
