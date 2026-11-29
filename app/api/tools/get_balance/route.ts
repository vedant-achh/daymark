import { balanceCard } from "@/lib/agent/say/answers";
import { balanceSay } from "@/lib/agent/say/balance";
import { settlementOf } from "@/lib/agent/say/settlement";
import { t } from "@/lib/i18n";
import { badRequest, bounded, readLook } from "../_look";

// What an employer owes the worker, or what all of them do. The agent gets the line and the figures; the card, with its
// receipts, goes to the phone. With settled_claim and a settlement to check, the reply is the settlement alone: no amount
// is spoken, and no card goes up, until the worker has answered the check.
export async function POST(request: Request) {
  const look = await readLook(request);
  if (look instanceof Response) return look;
  const { body, view, lang, now } = look;
  const employerId = bounded(body.employer_id, 64);
  if (employerId === null || (body.settled_claim !== undefined && typeof body.settled_claim !== "boolean")) return badRequest();
  if (employerId !== undefined && !view.employers.some((e) => e.id === employerId)) {
    return Response.json({ say: t(lang, "agentLookNoEmployer") });
  }
  const id = employerId ?? null;
  const settlement = body.settled_claim === true && id !== null ? settlementOf(view, id, now, lang) : null;
  if (settlement) return Response.json({ settlement: { days: settlement.days, askMissed: settlement.askMissed, gap: settlement.gap } });
  return Response.json({ ...balanceSay(view, id, now, lang), card: balanceCard(view, id, now, lang) });
}
