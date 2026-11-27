import { getDb } from "@/lib/db/client";
import { VERDICTS } from "@/lib/engine/answer";
import type { Answer, Heard, Verdict } from "@/lib/engine/answer";
import { isPlainObject } from "@/lib/engine/validate";
import { getWorker } from "@/lib/record/read";
import { confirm } from "@/lib/record/record";

const isVerdict = (value: unknown): value is Verdict => VERDICTS.some((verdict) => verdict === value);
const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
// A word the worker said and when: a finite time in ms since the epoch, from 0 on. confirm checks the words from time 0
// on, so it would leave out a word timed before that.
const isHeard = (value: unknown): value is Heard =>
  isPlainObject(value) && typeof value.text === "string" && isFiniteNumber(value.at) && value.at >= 0;

// The agent's answer, or null when the value isn't shaped like one.
function answerOf(value: unknown): Answer | null {
  if (!isPlainObject(value) || !isPlainObject(value.call)) return null;
  const { cardId, verdict, quote, numbers } = value.call;
  const { heard } = value;
  if (typeof cardId !== "string" || !isVerdict(verdict) || typeof quote !== "string" || !Array.isArray(numbers)
    || !numbers.every(isFiniteNumber) || !Array.isArray(heard) || !heard.every(isHeard)) return null;
  return { call: { cardId, verdict, quote, numbers }, heard };
}

export async function POST(request: Request) {
  const now = new Date();
  const body: unknown = await request.json().catch(() => undefined);
  if (!isPlainObject(body)) return Response.json({ reason: "bad_request" }, { status: 400 });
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
