import { eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { packAnswers, workers } from "../db/schema.ts";
import { type Answers, boardPack, checkPackAnswer, type PackView } from "../engine/board-pack.ts";
import { todayIST } from "../engine/dates.ts";
import type { RecordView } from "../engine/types.ts";
import { boardPackFor, type FieldId } from "../packs/board.ts";
import { readRecord } from "./read.ts";
import { editEmployer } from "./record.ts";

const MAX_FIELDS = 20;

export async function readAnswers(db: Db, workerId: string): Promise<Answers> {
  const rows = await db.select({ field: packAnswers.field, value: packAnswers.value }).from(packAnswers).where(eq(packAnswers.workerId, workerId));
  return Object.fromEntries(rows.map((row) => [row.field, row.value]));
}

// The record and the pack made from it, with the answers it was made from, or null for a worker not on the construction
// pack or in a state with no pack.
export async function readPack(db: Db, workerId: string, now: Date): Promise<{ view: RecordView; pack: PackView; answers: Answers } | null> {
  const view = await readRecord(db, workerId);
  const board = view.worker.pack === "construction" ? boardPackFor(view.worker.state) : null;
  if (!board) return null;
  // The district in the worker's personal details is the affidavit's district until they say another there.
  const answers = { ...(view.worker.district ? { permDistrict: view.worker.district } : {}), ...(await readAnswers(db, workerId)) };
  return { view, pack: boardPack(view, answers, todayIST(now), board), answers };
}

export async function readBoardPack(db: Db, workerId: string, now: Date): Promise<PackView | null> {
  return (await readPack(db, workerId, now))?.pack ?? null;
}

type Problems = { field: string; problem: string }[];

// Saves answers, all or nothing: one bad field saves none. A phone saves on the last employer, a date of birth on the
// worker, an employer's address under that employer's id, and the rest as the pack's own answers. Profile data, so a
// save replaces the value and there's no card.
export function setPackAnswers(db: Db, workerId: string, input: Record<string, unknown>, { now }: { now: Date }):
  Promise<{ ok: true; next: FieldId | null } | { ok: false; problems: Problems }> {
  const refuse = (problems: Problems) => ({ ok: false, problems }) as const;
  const entries = Object.entries(input);
  if (entries.length > MAX_FIELDS) return Promise.resolve(refuse([{ field: "", problem: "too_many" }]));
  return db.transaction(async (tx) => {
    await tx.select({ id: workers.id }).from(workers).where(eq(workers.id, workerId)).for("update");
    const seen = await readPack(tx, workerId, now);
    if (!seen) return refuse([{ field: "", problem: "no_pack" }]);
    const { view } = seen;
    const last = seen.pack.lastEmployer;
    const today = todayIST(now);
    const checked: { field: string; value: string }[] = [];
    const problems: Problems = [];
    for (const [field, value] of entries) {
      const result = checkPackAnswer(field, value, view.employers, today);
      if (!result.ok) problems.push({ field, problem: result.problem });
      else if (!last && (field === "employerAddress" || field === "employerPhone")) problems.push({ field, problem: "no_employer" });
      else checked.push(result);
    }
    if (problems.length > 0) return refuse(problems);

    // The phone goes first: it's the one write that can still refuse, and nothing is written before it.
    const phone = checked.find((c) => c.field === "employerPhone");
    const employer = view.employers.find((e) => e.id === last?.id);
    if (phone && employer) {
      const { name, aliases, site } = employer;
      const saved = await editEmployer(tx, workerId, employer.id, { name, aliases, site, phone: phone.value });
      if (!saved.ok) return refuse([{ field: "employerPhone", problem: "bad_value" }]);
    }
    for (const { field, value } of checked) {
      if (field === "employerPhone") continue;
      if (field === "dob") {
        await tx.update(workers).set({ dob: value }).where(eq(workers.id, workerId));
        continue;
      }
      const key = field === "employerAddress" && last ? `employerAddress:${last.id}` : field;
      await tx.insert(packAnswers).values({ workerId, field: key, value, updatedAt: now })
        .onConflictDoUpdate({ target: [packAnswers.workerId, packAnswers.field], set: { value, updatedAt: now } });
    }
    return { ok: true, next: (await readPack(tx, workerId, now))?.pack.next ?? null } as const;
  });
}
