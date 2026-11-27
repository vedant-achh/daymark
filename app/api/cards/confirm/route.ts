import { getDb } from "@/lib/db/client";
import type { AnswerCall, Heard, Verdict } from "@/lib/engine/answer";
import { isRecord } from "@/lib/engine/validate";
import { getWorker } from "@/lib/record/read";
import { confirm } from "@/lib/record/record";

const VERDICTS: ReadonlySet<unknown> = new Set<Verdict>(["yes", "change", "no", "unclear", "other"]);
const isVerdict = (value: unknown): value is Verdict => VERDICTS.has(value);
const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isHeard = (value: unknown): value is Heard => isRecord(value) && typeof value.text === "string" && typeof value.at === "number";

// The agent's answer, or null when the value isn't shaped like one.
function answerOf(value: unknown): { call: AnswerCall; heard: Heard[] } | null {
  if (!isRecord(value) || !isRecord(value.call)) return null;
  const { cardId, verdict, quote, numbers } = value.call;
  const { heard } = value;
  if (typeof cardId !== "string" || !isVerdict(verdict) || typeof quote !== "string" || !Array.isArray(numbers)
    || !numbers.every(isFiniteNumber) || !Array.isArray(heard) || !heard.every(isHeard)) return null;
  return { call: { cardId, verdict, quote, numbers }, heard };
}

export async function POST(request: Request) {
  const now = new Date();
  const body: unknown = await request.json().catch(() => undefined);
  if (!isRecord(body)) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { cardId, hash } = body;
  const answer = body.answer === undefined ? undefined : answerOf(body.answer);
  if (typeof cardId !== "string" || typeof hash !== "string" || answer === null) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const worker = await getWorker(db, "ramesh");
  if (!worker) throw new Error("demo worker ramesh is missing");
  const { ok, ...rest } = await confirm(db, worker.id, { cardId, hash, answer }, { now });
  return Response.json(rest, { status: ok ? 200 : 409 });
}
