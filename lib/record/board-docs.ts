import type { Db } from "../db/client.ts";
import { sheetDocument } from "../engine/board-pack.ts";
import type { Lang } from "../engine/types.ts";
import { saveDocument } from "./documents.ts";
import { readPack } from "./pack-answers.ts";

// Makes one part of the board pack as a document, frozen as the record and the answers stand now, and saves it. Task 3
// adds the parts "sign" and "affidavit".
export async function makeBoardDocument(db: Db, workerId: string, { part }: { part: "sheet" }, { now, lang }: { now: Date; lang: Lang }):
  Promise<{ ok: true; id: string } | { ok: false; reason: "no_pack" | "too_many_documents" }> {
  const seen = await readPack(db, workerId, now);
  if (!seen) return { ok: false, reason: "no_pack" };
  switch (part) {
    case "sheet": return saveDocument(db, workerId, sheetDocument(seen.pack, seen.view, now, lang), { now });
  }
}
