import { type Db, getDb } from "@/lib/db/client";
import { spokenRupees } from "@/lib/engine/money";
import { isSkill, MIN_WAGE, minWageCheck, minWageLines } from "@/lib/engine/min-wage";
import { balances } from "@/lib/engine/projections";
import type { Employer, Lang, RecordView } from "@/lib/engine/types";
import { dayMonth, workDays } from "@/lib/engine/vouch";
import { screenLang, t } from "@/lib/i18n";
import { readAnswers } from "@/lib/record/pack-answers";
import { chainSummary, spokenCode } from "@/lib/record/verify";
import { personName } from "@/lib/record/vouch";
import { settlementOf } from "@/lib/agent/say/settlement";
import { ownWorker } from "@/lib/session";
import { bounded, readLook } from "../../_look";

type Act = { db: Db; view: RecordView; body: Record<string, unknown>; lang: Lang; now: Date };
type Key = Parameters<typeof t>[1];

const enc = encodeURIComponent;
// The worker's phone is shown `open` when it comes back, and the agent says `say`. Nothing here writes anything.
const reply = (say: string, open?: string): Response => Response.json(open === undefined ? { say } : { say, open });
const line = (a: Act, key: Key, vars?: Record<string, string | number>, open?: string): Response => reply(t(a.lang, key, vars), open);

// The days a vouch asks about by default: the last 90 the worker worked, which is what the board counts (VouchSection).
const VOUCH_DAYS = 90;

// The worker's own employer the call names, or the Response that says why not: no such employer, or an app.
function employerOf(a: Act): Employer | Response {
  const id = bounded(a.body.employer_id, 64);
  const employer = typeof id === "string" ? a.view.employers.find((e) => e.id === id) : undefined;
  if (!employer) return line(a, "agentLookNoEmployer");
  return employer.kind === "platform" ? line(a, "agentActPlatform", { name: employer.name }) : employer;
}

// The tools that open one of the app's own screens, each with a line for the agent to say. The screens' buttons do the rest,
// so the worker's tap is what makes a link or sends one. The employer screen reads `check` (stuck, vouch) to open its sheet.
const actions: Record<string, (a: Act) => Promise<Response>> = {
  async open_pay_stuck(a) {
    const employer = employerOf(a);
    if (employer instanceof Response) return employer;
    const owed = settlementOf(a.view, employer.id, a.now, a.lang);
    if (!owed) return line(a, "agentActStuckNone", { name: employer.name });
    return line(a, "agentActStuckOpen", { name: employer.name, amount: spokenRupees(owed.owedPaise, screenLang(a.lang)) },
      `/employer/${enc(employer.id)}?check=stuck`);
  },

  async ask_vouch(a) {
    const employer = employerOf(a);
    if (employer instanceof Response) return employer;
    const days = workDays(a.view, employer.id).slice(-VOUCH_DAYS);
    const [first, last] = [days[0], days.at(-1)];
    if (first === undefined || last === undefined) return line(a, "agentActVouchNone", { name: employer.name });
    const who = personName(a.body.coworker_name);
    return line(a, "agentActVouchOpen", { count: days.length, from: dayMonth(first, a.lang), to: dayMonth(last, a.lang) },
      `/employer/${enc(employer.id)}?check=vouch${who === null ? "" : `&who=${enc(who)}`}`);
  },

  // The same gates as the employer screen. The worker's level is never picked here: with none said, the screen asks.
  async check_min_wage(a) {
    const employer = employerOf(a);
    if (employer instanceof Response) return employer;
    const { worker } = a.view;
    if (worker.pack !== "construction" || !(worker.state in MIN_WAGE)) return line(a, "agentActWageNone");
    const rate = balances(a.view).byEmployer.find((b) => b.employerId === employer.id)?.ratePaise ?? null;
    if (rate === null) return line(a, "agentActWageNoDay", { name: employer.name });
    const path = `/employer/${enc(employer.id)}`;
    const skill = (await readAnswers(a.db, worker.id)).skill;
    if (!isSkill(skill)) return line(a, "agentActWageSkill", { name: employer.name }, path);
    const check = minWageCheck(a.view, employer.id, skill, worker.state, a.now);
    if (!check) return line(a, "agentActWageNone");
    const said = minWageLines(a.lang, check, employer.name);
    return reply([said.head, said.rate, said.total, said.stale].filter((s) => s !== null).join(" "), path);
  },

  // The worker's own chain, worked out again, and its short code with each character apart for the voice.
  async verify_record(a) {
    const own = await ownWorker(a.db);
    if (!own) return line(a, "lkVerifyOwn");
    const summary = await chainSummary(a.db, own, a.lang);
    if (!summary) return line(a, "lkVerifyEmpty");
    const { result } = summary;
    const head = result.ok ? t(a.lang, "lkVerifyOk", { count: result.count, date: summary.since }) : t(a.lang, "lkVerifyBroken", { seq: result.seq });
    return reply(`${head} ${t(a.lang, "agentActVerifyCode", { code: spokenCode(summary.code) })}`, "/verify");
  },
};

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }): Promise<Response> {
  const { name } = await params;
  const action = Object.hasOwn(actions, name) ? actions[name] : undefined;
  if (!action) return Response.json({ reason: "not_found" }, { status: 404 });
  const look = await readLook(request);
  if (look instanceof Response) return look;
  return action({ ...look, db: await getDb() });
}
