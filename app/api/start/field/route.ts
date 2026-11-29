import { getDb } from "@/lib/db/client";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { FIRST_RUN_FIELDS, isFirstRunField } from "@/lib/first-run";
import { type Accepted, setFirstRunField } from "@/lib/record/first-run";
import { sessionWorker } from "@/lib/session";

const MAX_VALUE = 200;

// `heard`: the voice answers accepted so far, at most one for each field, each a bounded string. Null when it isn't that.
function acceptedOf(value: unknown): Accepted | null {
  if (value === undefined) return {};
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > FIRST_RUN_FIELDS.length) return null;
  const accepted: Accepted = {};
  for (const [key, text] of entries) {
    if (!isFirstRunField(key) || typeof text !== "string" || text.length > MAX_VALUE) return null;
    accepted[key] = text;
  }
  return accepted;
}

// One of first run's answers, from the tap steps or from the agent's tool. 200 with the next question (and, by voice, the
// profile card once all five are in), or 422 with the problem to say.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return Response.json({ reason: "bad_request" }, { status: 400 });
  const { field, value, via } = body;
  const heard = acceptedOf(body.heard);
  if (!isFirstRunField(field) || typeof value !== "string" || value.length > MAX_VALUE || (via !== "tap" && via !== "voice") || heard === null) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const db = await getDb();
  const worker = await sessionWorker(db); // a first run without its worker has nothing to save to
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });
  const reply = await setFirstRunField(db, worker, field, value, worker.lang, via, { now: new Date(), heard });
  return "problem" in reply ? Response.json(reply, { status: 422 }) : Response.json(reply);
}
