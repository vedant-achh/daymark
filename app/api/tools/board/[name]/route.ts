import { type Db, getDb } from "@/lib/db/client";
import { answerOf, checkAnswer } from "@/lib/engine/answer";
import { boardDays } from "@/lib/engine/projections";
import { type PackView, checkPackAnswer, fieldText } from "@/lib/engine/board-pack";
import { todayIST } from "@/lib/engine/dates";
import { sha256Hex } from "@/lib/engine/hash";
import { languageOf } from "@/lib/engine/languages";
import { isSetting, settingCard } from "@/lib/engine/setting";
import { FORMS } from "@/lib/agent/tools";
import { ageOf, boardConditions, lastMonthEarned, schemeConditions } from "@/lib/engine/schemes";
import { canonical, digitsIn } from "@/lib/engine/text";
import type { Lang, Worker } from "@/lib/engine/types";
import { HELP, helpFor, helpHook, type HelpTopic } from "@/lib/help";
import { packText } from "@/lib/i18n/board-pack";
import { t } from "@/lib/i18n";
import { helpCard, schemeCard } from "@/lib/agent/say/scheme";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { ANSWERABLE, type FieldId, fieldLabel } from "@/lib/packs/board";
import { noticeConfig, noticeHash, noticeShown } from "@/lib/privacy-notice";
import { makeBoardDocument } from "@/lib/record/board-docs";
import { makeDeclaration, readDeclarationReview } from "@/lib/record/declaration";
import { getDocument } from "@/lib/record/documents";
import { makeRecordDocument } from "@/lib/record/export";
import { readBoardPack, setPackAnswers } from "@/lib/record/pack-answers";
import { setConsent, startDeletion } from "@/lib/record/privacy";
import { readRecord } from "@/lib/record/read";
import { ownWorker, sessionWorker } from "@/lib/session";
import { bounded } from "../../_look";

type Ctx = { db: Db; worker: Worker; body: Record<string, unknown>; lang: Lang; now: Date };
type Answers = Record<string, string>;
type StatementKind = "form" | "declaration" | "consent" | "delete";

const DELETE_WAIT_DAYS = 7;
const DELETE_HASH = sha256Hex("delete");
const MAX_FIELDS = 20;
const TOPICS: readonly HelpTopic[] = ["wages", "board", "eshram", "distress", "general"];
const STATEMENTS: readonly StatementKind[] = ["form", "declaration", "consent", "delete"];
const say = (ctx: Ctx, key: Parameters<typeof t>[1], vars?: Record<string, string | number>) => t(ctx.lang, key, vars);
const WRITES = new Set(["confirm", "make_document", "export_record", "prepare_consent", "prepare_delete", "prepare_setting"]);
const reply = (data: Record<string, unknown>, status = 200) => Response.json(data, { status });
const refuse = (ctx: Ctx, key: Parameters<typeof t>[1], status = 200) => reply({ say: say(ctx, key) }, status);
const badRequest = () => reply({ reason: "bad_request" }, 400);

// The answers the worker gave, each checked again here: a bounded object of known fields, never trusted as sent.
function checkedAnswers(raw: unknown, ctx: Ctx, employers: { id: string }[]): Answers | null {
  if (raw === undefined) return {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const entries = Object.entries(raw);
  if (entries.length > MAX_FIELDS) return null;
  const out: Answers = {};
  for (const [field, value] of entries) {
    const result = checkPackAnswer(field, value, employers, todayIST(ctx.now));
    if (!result.ok) return null;
    out[result.field] = result.value;
  }
  return out;
}

const formHash = (answers: Answers): string => sha256Hex(canonical({ kind: "form", answers }));

// The fields still to ask, in the sheet's order, then who signs and why no one does. Only what the worker can answer.
function needs(pv: PackView, answers: Answers): FieldId[] {
  const out: FieldId[] = [];
  pv.fields.forEach((f, i) => {
    const spec = pv.pack.fields[i];
    const employerOnly = f.id === "employerAddress" || f.id === "employerPhone";
    if (f.missing && f.source !== "portal" && !spec?.optional && ANSWERABLE.includes(f.id) && !(f.id in answers)
      && (pv.lastEmployer !== null || !employerOnly)) out.push(f.id);
  });
  if (pv.pack.parts.includes("sign") && pv.signer === null && !("signer" in answers)) out.push("signer");
  const nobody = answers.signer === "none" || pv.signer?.kind === "none";
  if (nobody && pv.noSignReason === null && !("noSignReason" in answers)) out.push("noSignReason");
  return out;
}

function shownValue(field: FieldId, value: string, ctx: Ctx, employers: { id: string; name: string }[]): string {
  if (field !== "signer") return fieldText({ id: field, value }, ctx.lang) ?? value;
  if (value === "none") return say(ctx, "agentBoardSignerNone");
  if (value === "union") return say(ctx, "agentBoardSignerUnion");
  if (value === "officer") return say(ctx, "agentBoardSignerOfficer");
  if (value === "local_body") return say(ctx, "agentBoardSignerLocal");
  return value.replace(/^employer:/, "").split(",").map((id) => employers.find((e) => e.id === id)?.name ?? "").filter(Boolean).join(", ");
}

// What the form card reads back, in the order the pack asks, with the digits in it for the answer check to match.
function formStatement(answers: Answers, ctx: Ctx, employers: { id: string; name: string }[]) {
  const list = ANSWERABLE.flatMap((id) => {
    const value = answers[id];
    return value === undefined ? [] : [say(ctx, "agentBoardFormItem", { label: packText(ctx.lang, fieldLabel(id)), value: shownValue(id, value, ctx, employers) })];
  }).join("; ");
  const text = say(ctx, "agentBoardFormSay", { list });
  return { say: text, numbers: digitsIn(text), hash: formHash(answers) };
}

const card = (kind: StatementKind, text: string, s: { say: string; numbers: number[]; hash: string }) =>
  ({ id: `${kind}-${crypto.randomUUID()}`, kind, text, say: s.say, numbers: s.numbers, hash: s.hash });

const consentStatement = (ctx: Ctx) => ({ say: say(ctx, "agentBoardConsentSay"), numbers: [] as number[],
  hash: noticeHash(noticeConfig(process.env), ctx.lang) });
const deleteStatement = (ctx: Ctx) => ({ say: say(ctx, "agentBoardDeleteSay", { days: DELETE_WAIT_DAYS }), numbers: [DELETE_WAIT_DAYS], hash: DELETE_HASH });

async function declarationCard(ctx: Ctx) {
  const open = await readDeclarationReview(ctx.db, ctx.worker.id, ctx.now, ctx.lang);
  if (!open) return null;
  return card("declaration", say(ctx, "agentBoardDeclText", { total: open.review.total }),
    { say: open.say, numbers: digitsIn(open.say), hash: open.review.reviewHash });
}

const REFUSALS = { no_pack: "agentBoardNoPack", not_needed: "agentBoardNotNeeded", too_many_documents: "agentBoardTooMany",
  not_open: "agentBoardNotOpen" } as const;

const actions: Record<string, (ctx: Ctx) => Promise<Response>> = {
  async check_scheme(ctx) {
    const { scheme } = ctx.body;
    if (scheme !== "board" && scheme !== "eshram" && scheme !== "pmsym") return badRequest();
    const view = await readRecord(ctx.db, ctx.worker.id);
    const today = todayIST(ctx.now);
    const age = ageOf(view.worker.dob, today);
    const conditions = scheme === "board" ? boardConditions({ age, days: boardDays(view, today).count })
      : schemeConditions(scheme, { age, lastMonthEarnedPaise: lastMonthEarned(view, today) });
    const answer = schemeCard(scheme, conditions, ctx.lang);
    return reply({ say: answer.say, conditions, card: answer });
  },

  async get_help(ctx) {
    const { topic } = ctx.body;
    const known = TOPICS.find((x) => x === topic) ?? null;
    const hook = helpHook(ctx.worker, known, ctx.lang);
    return reply({ say: hook.say, numbers: hook.numbers, card: helpCard(hook, helpFor(ctx.worker.state, known), ctx.lang) });
  },

  async fill_form(ctx) {
    if (!FORMS.some((f) => f === ctx.body.form)) return refuse(ctx, "agentBoardNotYet"); // the board pack is the only form
    const pv = await readBoardPack(ctx.db, ctx.worker.id, ctx.now);
    if (!pv) return refuse(ctx, "agentBoardNoPack");
    const next = needs(pv, {})[0];
    return reply({
      say: next ? say(ctx, "agentBoardAsk", { label: packText(ctx.lang, fieldLabel(next)) }) : say(ctx, "agentBoardFormComplete"),
      next: next ?? null,
      fields: pv.fields.map((f) => ({ id: f.id, state: f.source === "portal" ? "portal" : f.missing ? "needs" : "record" })),
    });
  },

  async set_form_field(ctx) {
    if (!FORMS.some((f) => f === ctx.body.form)) return refuse(ctx, "agentBoardNotYet");
    const field = bounded(ctx.body.field, 40);
    const value = bounded(ctx.body.value, 200);
    if (typeof field !== "string" || typeof value !== "string") return badRequest();
    const view = await readRecord(ctx.db, ctx.worker.id);
    const before = checkedAnswers(ctx.body.answers, ctx, view.employers);
    if (before === null) return badRequest();
    const checked = checkPackAnswer(field, value, view.employers, todayIST(ctx.now));
    if (!checked.ok) return refuse(ctx, checked.problem === "number_refused" ? "agentBoardNumberRefused" : "agentBoardBadAnswer");
    const answers = { ...before, [checked.field]: checked.value };
    if (Object.keys(answers).length > MAX_FIELDS) return badRequest();
    const pv = await readBoardPack(ctx.db, ctx.worker.id, ctx.now);
    if (!pv) return refuse(ctx, "agentBoardNoPack");
    const next = needs(pv, answers)[0];
    if (next) return reply({ say: say(ctx, "agentBoardAsk", { label: packText(ctx.lang, fieldLabel(next)) }), next, answers });
    const statement = formStatement(answers, ctx, view.employers);
    return reply({ say: statement.say, answers, card: card("form", say(ctx, "agentBoardFormText"), statement) });
  },

  async review(ctx) {
    const answer = await declarationCard(ctx);
    return answer ? reply({ say: answer.say, card: answer }) : refuse(ctx, "agentBoardNotOpen");
  },

  async make_document(ctx) {
    const { kind } = ctx.body;
    if (kind === "declaration") return refuse(ctx, "agentBoardDeclFirst");
    const options = { now: ctx.now, lang: ctx.lang };
    const made = kind === "sheet" || kind === "sign" || kind === "affidavit"
      ? await makeBoardDocument(ctx.db, ctx.worker.id, { part: kind }, options)
      : kind === "record" ? await makeRecordDocument(ctx.db, ctx.worker.id, options) : null;
    if (made === null) return refuse(ctx, "agentBoardNotYet");
    if (!made.ok) return refuse(ctx, made.reason in REFUSALS ? REFUSALS[made.reason as keyof typeof REFUSALS] : "agentBoardFailed");
    const doc = await getDocument(ctx.db, ctx.worker.id, made.id);
    return reply({ id: made.id, title: doc?.title ?? null, say: say(ctx, "agentBoardDocMade", { title: doc?.title ?? "" }) });
  },

  async export_record(ctx) {
    if (ctx.body.as !== "print") return refuse(ctx, "agentBoardNotYet");
    const made = await makeRecordDocument(ctx.db, ctx.worker.id, { now: ctx.now, lang: ctx.lang });
    return made.ok ? reply({ id: made.id, say: say(ctx, "agentBoardPrintReady") }) : refuse(ctx, "agentBoardTooMany");
  },

  async share_document(ctx) {
    const id = bounded(ctx.body.document_id, 64);
    const { as } = ctx.body;
    if (typeof id !== "string" || (as !== "text" && as !== "print")) return badRequest();
    const doc = await getDocument(ctx.db, ctx.worker.id, id);
    if (!doc) return refuse(ctx, "agentBoardNoDoc");
    return reply({ id: doc.id, as, share: doc.model.share, say: say(ctx, as === "text" ? "agentBoardShareReady" : "agentBoardPrintReady") });
  },

  // A help number's call card, from the help list's id. A row with no number has nothing to call.
  async call_number(ctx) {
    const id = bounded(ctx.body.help_id, 40);
    const row = typeof id === "string" ? HELP.find((r) => r.id === id) : undefined;
    if (!row || row.dial === null) return refuse(ctx, "agentBoardNotYet");
    const one = { say: say(ctx, "agentBoardCallReady"), numbers: [{ id: row.id, label: `${row.name} ${row.shown}` }] };
    return reply({ say: one.say, card: helpCard(one, [row], ctx.lang) });
  },

  // A setting card, signed so the confirm route can work it out again. Code checks the value; a refused one comes back as
  // the line to say. The save happens only on the worker's yes, through /api/settings/confirm.
  async prepare_setting(ctx) {
    const setting = bounded(ctx.body.setting, 40);
    const value = bounded(ctx.body.value, 400);
    if (typeof setting !== "string" || typeof value !== "string" || !isSetting(setting)) return badRequest();
    const made = await settingCard(ctx.db, ctx.worker.id, setting, value, ctx.lang, { now: ctx.now });
    if ("problem" in made) return reply({ say: say(ctx, made.problem) });
    return reply({ say: made.say, card: made });
  },

  async prepare_consent(ctx) {
    return reply({ say: say(ctx, "agentBoardConsentSay"), card: card("consent", say(ctx, "agentBoardConsentText"), consentStatement(ctx)) });
  },

  async prepare_delete(ctx) {
    return reply({ say: say(ctx, "agentBoardDeleteSay", { days: DELETE_WAIT_DAYS }),
      card: card("delete", say(ctx, "agentBoardDeleteText"), deleteStatement(ctx)) });
  },

  // A yes to a statement card, by the tick or by words. The server works the card out again and compares its hash, so what
  // the worker heard is what is saved. By words, the answer must pass checkAnswer first, and the checked quote is `said`.
  async confirm(ctx) {
    const { kind, cardId, hash } = ctx.body;
    const stated = STATEMENTS.find((k) => k === kind);
    const answer = ctx.body.answer === undefined ? undefined : answerOf(ctx.body.answer);
    if (!stated || typeof cardId !== "string" || cardId.length > 80 || typeof hash !== "string" || hash.length > 64 || answer === null) {
      return badRequest();
    }
    const view = await readRecord(ctx.db, ctx.worker.id);
    const answers = stated === "form" ? checkedAnswers(ctx.body.answers, ctx, view.employers) : {};
    if (answers === null) return badRequest();
    const open = stated === "form" ? formStatement(answers, ctx, view.employers)
      : stated === "consent" ? consentStatement(ctx) : stated === "delete" ? deleteStatement(ctx)
        : await (async () => {
          const review = await readDeclarationReview(ctx.db, ctx.worker.id, ctx.now, ctx.lang);
          return review ? { say: review.say, numbers: digitsIn(review.say), hash: review.review.reviewHash } : null;
        })();
    if (open === null) return refuse(ctx, "agentBoardNotOpen", 409);
    const fresh = async () => reply({ reason: "changed", ...(stated === "declaration" ? { card: await declarationCard(ctx) }
      : stated === "consent" ? { card: card("consent", say(ctx, "agentBoardConsentText"), consentStatement(ctx)) } : {}) }, 409);
    if (open.hash !== hash) return fresh();

    // `openedAt` is 0 because the browser sends only the words since the card opened (wordsSince).
    const by = answer === undefined ? null : answer;
    if (by !== null && !checkAnswer({ id: cardId, say: open.say, numbers: open.numbers, openedAt: 0 }, by.call, by.heard).save) {
      return reply({ reason: "unclear" }, 409);
    }
    const how = by === null ? "tap" : "words";
    const said = by?.call.quote;
    const mode = by === null ? "tap" : ctx.body.mode === "chat" ? "chat" : "voice";
    const now = ctx.now;

    if (stated === "form") {
      const saved = await setPackAnswers(ctx.db, ctx.worker.id, answers, { now });
      return saved.ok ? reply({ saved: true, next: saved.next }) : reply({ reason: "bad_answer", say: say(ctx, "agentBoardBadAnswer") }, 409);
    }
    if (stated === "declaration") {
      const made = await makeDeclaration(ctx.db, ctx.worker.id,
        { reviewHash: hash, how, said, warning: how === "words" ? "spoken" : "shown", mode }, { now, lang: ctx.lang });
      if (made.ok) return reply({ id: made.id });
      if (made.reason === "changed") return fresh();
      if (made.reason === "not_checked") return reply({ reason: "unclear" }, 409);
      return reply({ reason: made.reason, say: say(ctx, REFUSALS[made.reason]) }, 409);
    }
    if (stated === "consent") {
      const done = await setConsent(ctx.db, ctx.worker.id, { on: false, how, said, mode, noticeHash: hash, shown: noticeShown(ctx.lang) },
        { now, config: noticeConfig(process.env), lang: ctx.lang });
      return done.ok ? reply({ on: false }) : fresh();
    }
    const started = await startDeletion(ctx.db, ctx.worker.id, { how, said, mode }, { now });
    return started.ok ? reply({ deleteAfter: started.deleteAfter.toISOString() })
      : refuse(ctx, "agentBoardDemo", 409);
  },
};

// The board tools' route (S1): same origin, the body, the signed-in worker, then the tool by name. The shared demo has no
// session, so it can't fill a form or start a deletion.
export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const { name } = await params;
  const action = Object.hasOwn(actions, name) ? actions[name] : undefined;
  if (!action) return Response.json({ reason: "not_found" }, { status: 404 });
  const body = await readJsonObject(request);
  if (!body) return badRequest();
  const db = await getDb();
  const worker = await (WRITES.has(name) ? ownWorker(db) : sessionWorker(db)); // the shared demo can read, not write
  if (!worker) return Response.json({ reason: "no_session", say: t("hi", "agentBoardNoSession") }, { status: 401 });
  const lang: Lang = (typeof body.lang === "string" ? languageOf(body.lang)?.code : undefined) ?? worker.lang;
  return action({ db, worker, body, lang, now: new Date() });
}
