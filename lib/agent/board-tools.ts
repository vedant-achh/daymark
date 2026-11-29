import { isPlainObject } from "../engine/validate.ts";import { t } from "../i18n.ts";
import type { AnswerCard } from "./answers.ts";
import { FALLBACK_NOTE } from "./card-tools.ts";
import type { Reply } from "./card-tools.ts";
import { READBACK_FALLBACK } from "./config.ts";
import type { CardKind } from "./config.ts";
import type { ToolContext } from "./tools.ts";
import type { AgentCard } from "./turns.ts";

// The board tools (plan 02 Task 12). Each posts once to /api/tools/board/<name> and gives the agent the route's `say` and
// its labelled fields. A card goes to the phone: an answer card through showAnswer, and a statement card (the form, the
// Self Declaration review, consent, delete) as an agent card that saves only through confirm.
export type Post = (name: string, body: object) => Promise<Reply>;
type Result = Promise<Record<string, unknown>>;
type Answers = Record<string, string>;
type Got = { data: Record<string, unknown> } | { out: Record<string, unknown> };

const STATEMENTS: readonly CardKind[] = ["form", "declaration", "consent", "delete", "setting"];
const MAX_REMEMBERED = 20;

// The form's answers heard so far, sent back to the route each time, since the route keeps nothing between calls. A form
// card keeps its own copy, which its yes saves. ponytail: one form at a time on one device.
let pending: Answers = {};
const cardAnswers = new Map<string, Answers>();
export const answersOf = (cardId: string): Answers | undefined => cardAnswers.get(cardId);
export function forgetForm(cardId: string): void {
  cardAnswers.delete(cardId);
  pending = {};
}

const text = (params: unknown, key: string): string => (isPlainObject(params) && typeof params[key] === "string" ? params[key] : "");
const notYet = (ctx: ToolContext) => ({ say: t(ctx.lang, "agentBoardNotYet") });

// One post. A refusal with a line to say comes back as that line, and anything else as `failed`.
async function ask(name: string, body: object, ctx: ToolContext, post: Post): Promise<Got> {
  const reply = await post(name, { ...body, lang: ctx.lang });
  if (reply?.status === 200) return { data: reply.data };
  const said = reply?.data.say;
  return { out: typeof said === "string" ? { say: said } : { error: "failed" } };
}

function showAnswerCard(data: Record<string, unknown>, ctx: ToolContext): void {
  if (isPlainObject(data.card)) ctx.showAnswer(data.card as AnswerCard); // our own route's card
}

// A statement card from the route, put in the turns and on screen. Null when it isn't one.
function showStatement(raw: unknown, ctx: ToolContext): AgentCard | null {
  if (!isPlainObject(raw)) return null;
  const { id, kind, text: title, say, numbers, hash } = raw;
  const known = STATEMENTS.find((k) => k === kind);
  if (typeof id !== "string" || known === undefined || typeof title !== "string" || typeof say !== "string"
    || !Array.isArray(numbers) || !numbers.every((n) => typeof n === "number") || typeof hash !== "string") return null;
  const card: AgentCard = { id, kind: known, say, text: title, numbers, hash };
  ctx.turns.dispatch({ type: "card", card, reread: false, at: ctx.now() });
  ctx.showCard(card);
  return card;
}

// A statement card the app reads back itself while the fallback is on, and otherwise the agent says.
function present(card: AgentCard, ctx: ToolContext): Record<string, unknown> {
  if (!READBACK_FALLBACK[ctx.mode]) return { card_id: card.id, say: card.say };
  ctx.readBack?.(card);
  return { card_id: card.id, note: FALLBACK_NOTE };
}

export async function checkScheme(params: unknown, ctx: ToolContext, post: Post): Result {
  const got = await ask("check_scheme", { scheme: text(params, "scheme") }, ctx, post);
  if ("out" in got) return got.out;
  showAnswerCard(got.data, ctx);
  return { say: got.data.say };
}

export async function getHelp(params: unknown, ctx: ToolContext, post: Post): Result {
  const got = await ask("get_help", { topic: text(params, "topic") }, ctx, post);
  if ("out" in got) return got.out;
  showAnswerCard(got.data, ctx);
  return { say: got.data.say, numbers: got.data.numbers };
}

export async function fillForm(params: unknown, ctx: ToolContext, post: Post): Result {
  pending = {};
  const got = await ask("fill_form", { form: text(params, "form") }, ctx, post);
  if ("out" in got) return got.out;
  const { say, next, fields } = got.data;
  return { say, next, fields };
}

export async function setFormField(params: unknown, ctx: ToolContext, post: Post): Result {
  const body = { form: text(params, "form"), field: text(params, "field"), value: text(params, "value"), answers: pending };
  const got = await ask("set_form_field", body, ctx, post);
  if ("out" in got) return got.out;
  const { answers, say, next } = got.data;
  if (!isPlainObject(answers)) return { say };
  pending = answers as Answers; // our own route's answers, checked there
  const card = showStatement(got.data.card, ctx);
  if (!card) return { say, next };
  if (cardAnswers.size >= MAX_REMEMBERED) cardAnswers.delete(cardAnswers.keys().next().value ?? "");
  cardAnswers.set(card.id, { ...pending });
  return present(card, ctx);
}

// Opens the Self Declaration review. The `say` is the warning, which the agent speaks before the worker answers.
export async function reviewOpen(ctx: ToolContext, post: Post): Result {
  const got = await ask("review", {}, ctx, post);
  if ("out" in got) return got.out;
  const card = showStatement(got.data.card, ctx);
  return card ? { card_id: card.id, say: card.say } : { say: got.data.say };
}

// The Self Declaration never comes from here: the route answers with the line that opens the review first.
export async function makeDocument(params: unknown, ctx: ToolContext, post: Post): Result {
  const got = await ask("make_document", { kind: text(params, "kind") }, ctx, post);
  if ("out" in got) return got.out;
  const { id, title, say } = got.data;
  if (typeof id !== "string") return { say };
  ctx.navigate(`/documents/${id}`);
  return { document_id: id, title, say };
}

// Only the document's id and the format go out. The document page has the send and print buttons.
export async function shareDocument(params: unknown, ctx: ToolContext, post: Post): Result {
  const as = text(params, "as");
  const got = await ask("share_document", { document_id: text(params, "document_id"), as }, ctx, post);
  if ("out" in got) return got.out;
  const { id, say } = got.data;
  if (typeof id !== "string") return { say };
  ctx.navigate(as === "print" ? `/documents/${id}?print=1` : `/documents/${id}`);
  return { say };
}

// A help number's call card, from the help list's id.
export async function callNumber(params: unknown, ctx: ToolContext, post: Post): Result {
  const id = text(params, "help_id");
  if (id === "") return notYet(ctx);
  const got = await ask("call_number", { help_id: id }, ctx, post);
  if ("out" in got) return got.out;
  showAnswerCard(got.data, ctx);
  return { say: got.data.say };
}

// The CSV is fetched and handed to the browser as a download, as the CSV button on the log does.
async function downloadCsv(ctx: ToolContext): Result {
  const response = await fetch("/api/export/csv").catch(() => null);
  const blob = response?.ok ? await response.blob().catch(() => null) : null;
  if (!response || !blob) return { say: t(ctx.lang, "agentBoardFailed") };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "daymark.csv";
  link.click();
  URL.revokeObjectURL(link.href);
  return { say: t(ctx.lang, "csvSay") };
}

export async function exportRecord(params: unknown, ctx: ToolContext, post: Post): Result {
  const as = text(params, "as");
  if (as === "csv") return downloadCsv(ctx);
  if (as !== "print") return notYet(ctx);
  const got = await ask("export_record", { as: "print" }, ctx, post);
  if ("out" in got) return got.out;
  const { id, say } = got.data;
  if (typeof id === "string") ctx.navigate(`/documents/${id}?print=1`);
  return { say };
}

// A setting card, made by the route from the setting and its value, which code checks there. The worker's yes saves it
// through /api/settings/confirm. A value the code refuses comes back as the line to say.
export async function prepareSetting(params: unknown, ctx: ToolContext, post: Post): Result {
  const got = await ask("prepare_setting", { setting: text(params, "setting"), value: text(params, "value") }, ctx, post);
  if ("out" in got) return got.out;
  const card = showStatement(got.data.card, ctx);
  return card ? present(card, ctx) : { say: got.data.say };
}

async function statement(name: "prepare_consent" | "prepare_delete", ctx: ToolContext, post: Post): Result {
  const got = await ask(name, {}, ctx, post);
  if ("out" in got) return got.out;
  const card = showStatement(got.data.card, ctx);
  return card ? present(card, ctx) : { say: got.data.say };
}

export const prepareConsent = (_params: unknown, ctx: ToolContext, post: Post): Result => statement("prepare_consent", ctx, post);
export const prepareDelete = (_params: unknown, ctx: ToolContext, post: Post): Result => statement("prepare_delete", ctx, post);
