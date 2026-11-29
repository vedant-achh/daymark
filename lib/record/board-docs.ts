import type { Db } from "../db/client.ts";
import { affidavitDocument } from "../engine/affidavit.ts";
import { sheetDocument } from "../engine/board-pack.ts";
import { todayIST } from "../engine/dates.ts";
import { signDocument } from "../engine/sign-pages.ts";
import type { Lang } from "../engine/types.ts";
import { saveDocument } from "./documents.ts";
import { readPack } from "./pack-answers.ts";

export type BoardPart = "sheet" | "sign" | "affidavit";

// Makes one part of the board pack as a document, frozen as the record and the answers stand now, and saves it. A sign
// page needs a signer who signs, and the affidavit isn't made for a worker who has an age paper.
export async function makeBoardDocument(db: Db, workerId: string, { part }: { part: BoardPart }, { now, lang }: { now: Date; lang: Lang }):
  Promise<{ ok: true; id: string } | { ok: false; reason: "no_pack" | "too_many_documents" | "not_needed" }> {
  const seen = await readPack(db, workerId, now);
  if (!seen) return { ok: false, reason: "no_pack" };
  switch (part) {
    case "sheet": return saveDocument(db, workerId, sheetDocument(seen.pack, seen.view, now, lang), { now });
    case "sign": {
      const draft = signDocument(seen.pack, seen.view, seen.answers, now, lang);
      return draft ? saveDocument(db, workerId, draft, { now }) : { ok: false, reason: "not_needed" };
    }
    case "affidavit":
      if (seen.answers.hasAgePapers === "yes") return { ok: false, reason: "not_needed" };
      return saveDocument(db, workerId, affidavitDocument(seen.pack, seen.view, seen.answers, todayIST(now), lang), { now });
  }
}
