import { countDays } from "@/lib/engine/count-days";
import { todayIST } from "@/lib/engine/dates";
import { countCard, periodCount } from "@/lib/agent/say/answers";
import { badRequest, readLook } from "../_look";

// Days from the record: the board count or the platforms' (by the worker's pack), or days worked this week or month.
// The agent gets the line and the counts; the card, with its receipts, goes to the phone.
export async function POST(request: Request) {
  const look = await readLook(request);
  if (look instanceof Response) return look;
  const { body, view, lang, now } = look;
  const today = todayIST(now);
  const { scope } = body;
  if (scope !== "board" && scope !== "platforms" && scope !== "week" && scope !== "month") return badRequest();
  const counts = scope === "week" || scope === "month" ? periodCount(view, scope, today, lang) : countDays(view, today, lang);
  return Response.json({ say: counts.say, counts, card: countCard(counts, lang, view) });
}
