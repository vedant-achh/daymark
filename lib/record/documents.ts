import { and, count, desc, eq, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { documents, workers } from "../db/schema.ts";
import type { DocDraft } from "../engine/document.ts";
import { uuidShape } from "./read.ts";

const MAX_DOCUMENTS = 200;

export type Doc = DocDraft & { id: string; createdAt: string };
export type DocListRow = Omit<Doc, "model">;

// A document saves as it was made and is never changed. The worker's row is locked while the count is read, so two
// saves at 199 can't both get in.
export function saveDocument(db: Db, workerId: string, draft: DocDraft, { now }: { now: Date }):
  Promise<{ ok: true; id: string } | { ok: false; reason: "too_many_documents" }> {
  return db.transaction(async (tx) => {
    await tx.select({ id: workers.id }).from(workers).where(eq(workers.id, workerId)).for("update");
    const [held] = await tx.select({ n: count() }).from(documents).where(eq(documents.workerId, workerId));
    if ((held?.n ?? 0) >= MAX_DOCUMENTS) return { ok: false, reason: "too_many_documents" } as const;
    const { kind, lang, title, coversFrom, coversTo, lastReceipt, model } = draft;
    const [row] = await tx.insert(documents)
      .values({ workerId, kind, lang, title, coversFrom, coversTo, lastReceipt, model, createdAt: now })
      .returning({ id: documents.id });
    if (!row) throw new Error("saveDocument: the insert returned no row");
    return { ok: true, id: row.id } as const;
  });
}

// The worker's own document, or null for another worker's id or one that isn't a uuid (Postgres would throw on it).
export async function getDocument(db: Db, workerId: string, id: string): Promise<Doc | null> {
  if (!uuidShape.test(id)) return null;
  const [row] = await db.select().from(documents).where(and(eq(documents.id, id), eq(documents.workerId, workerId)));
  if (!row) return null;
  const { kind, lang, title, coversFrom, coversTo, lastReceipt, model, createdAt } = row;
  return { id: row.id, kind, lang, title, coversFrom, coversTo, lastReceipt, model, createdAt: createdAt.toISOString() };
}

// Newest first, with neither the model nor the share text: a list of 200 shouldn't carry 200 whole records.
export async function listDocuments(db: Db, workerId: string): Promise<DocListRow[]> {
  const rows = await db.select({
    id: documents.id, kind: documents.kind, title: documents.title, lang: documents.lang,
    coversFrom: documents.coversFrom, coversTo: documents.coversTo, lastReceipt: documents.lastReceipt,
    createdAt: documents.createdAt,
  }).from(documents).where(eq(documents.workerId, workerId)).orderBy(desc(documents.createdAt), desc(documents.id));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

// One document's share text, read when Send is tapped. Null for another worker's id or one that isn't a uuid.
export async function documentShare(db: Db, workerId: string, id: string): Promise<string | null> {
  if (!uuidShape.test(id)) return null;
  const [row] = await db.select({ share: sql<string>`${documents.model}->>'share'` }).from(documents)
    .where(and(eq(documents.id, id), eq(documents.workerId, workerId)));
  return row?.share ?? null;
}

// A hard delete: a document is a copy made from the record, not the record. False when it isn't the worker's.
export async function removeDocument(db: Db, workerId: string, id: string): Promise<boolean> {
  if (!uuidShape.test(id)) return false;
  const gone = await db.delete(documents).where(and(eq(documents.id, id), eq(documents.workerId, workerId)))
    .returning({ id: documents.id });
  return gone.length > 0;
}
