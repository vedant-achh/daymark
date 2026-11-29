import { entriesCard, entryFields, findEntries, logPathOf } from "@/lib/agent/say/answers";
import type { EntryFilter } from "@/lib/agent/say/answers";
import { badRequest, bounded, readLook } from "../_look";

const KINDS = ["work", "platform_day", "payment", "advance", "deduction"] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// Up to 10 entries that match. The agent gets each one's fields, all of them, since a fix restates the whole entry; the
// card, with its receipts, goes to the phone.
export async function POST(request: Request) {
  const look = await readLook(request);
  if (look instanceof Response) return look;
  const { body, view, lang } = look;
  const [employerId, from, to, kind, words] = [bounded(body.employer_id, 64), bounded(body.from, 10), bounded(body.to, 10),
    bounded(body.kind, 16), bounded(body.words, 80)];
  if (employerId === null || from === null || to === null || kind === null || words === null
    || (from !== undefined && !DAY.test(from)) || (to !== undefined && !DAY.test(to))
    || (kind !== undefined && !KINDS.some((k) => k === kind))) return badRequest();
  const filter: EntryFilter = { employerId, from, to, words, kind: KINDS.find((k) => k === kind) };
  const found = findEntries(view, filter);
  const card = entriesCard(found.map((x) => x.entry), lang, view.employers, logPathOf(filter));
  return Response.json({ say: card.say, count: found.length, entries: found.map(entryFields), card: found.length === 0 ? null : card });
}
