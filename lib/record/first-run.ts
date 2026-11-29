import type { AgentCard } from "../agent/turns.ts";
import type { Db } from "../db/client.ts";
import { type Answer, type AnswerWhy, checkAnswer } from "../engine/answer.ts";
import type { LangCode } from "../engine/languages.ts";
import { checkSetting, STATES, stateKey } from "../engine/setting.ts";
import { cardHash, openCard, signCard } from "../engine/signed-card.ts";
import { digitsIn } from "../engine/text.ts";
import { FIRST_RUN_FIELDS, type FirstRunField, isFirstRunField } from "../first-run.ts";
import type { MessageKey } from "../i18n.ts";
import { t } from "../i18n.ts";
import { addEmployer } from "./record.ts";
import { listEmployers } from "./read.ts";
import { cookieSecret } from "./settings.ts";
import { applySetting } from "./worker-settings.ts";

export { FIRST_RUN_FIELDS, type FirstRunField, isFirstRunField };

// The answers a voice conversation has accepted so far, each already checked. Nothing in it is saved until the yes.
export type Accepted = Partial<Record<FirstRunField, string>>;
export type FieldReply =
  | { say: string; next: FirstRunField | null; card?: AgentCard; employer?: { id: string; name: string } }
  | { say: string; problem: MessageKey };

const ASK: Record<FirstRunField, MessageKey> = {
  name: "startAskName", work: "startAskWork", state: "startAskState", city: "startAskCity", employer: "startAskEmployer",
};
const MAX_EMPLOYER = 60;
const LOOK_IN: readonly LangCode[] = ["hi", "en"];

const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();
const nextAfter = (field: FirstRunField): FirstRunField | null => FIRST_RUN_FIELDS[FIRST_RUN_FIELDS.indexOf(field) + 1] ?? null;

// "construction" or "gig" from the key itself or from either label in the worker's language, Hindi or English.
function packOf(value: string, lang: LangCode): "construction" | "gig" | null {
  const named = (pack: "construction" | "gig", keys: [MessageKey, MessageKey]) =>
    same(pack, value) || [lang, ...LOOK_IN].some((code) => keys.some((key) => same(t(code, key), value)));
  if (named("construction", ["setPackConstruction", "startWorkConstruction"])) return "construction";
  return named("gig", ["setPackGig", "startWorkGig"]) ? "gig" : null;
}

// The two-letter code, from the code itself or from the state's name in the worker's language, Hindi or English.
function stateOf(value: string, lang: LangCode): string | null {
  const found = STATES.find((code) => same(code, value) || [lang, ...LOOK_IN].some((l) => same(t(l, stateKey(code)), value)));
  return found ?? null;
}

type Checked = { ok: true; value: string } | { ok: false; problem: MessageKey };

// One answer, checked by the rules Settings uses, so a first run and a later change agree. A voice answer arrives as the
// worker said it, so a work type or a state is read from its words here.
function checkField(field: FirstRunField, value: string, lang: LangCode): Checked {
  const bad = { ok: false, problem: "setProblemBad" } as const;
  switch (field) {
    case "work": {
      const pack = packOf(value, lang);
      return pack ? { ok: true, value: pack } : bad;
    }
    case "state": {
      const code = stateOf(value.trim(), lang);
      return code ? { ok: true, value: code } : bad;
    }
    case "employer": {
      const checked = checkSetting("name", value);
      return checked.ok && checked.value.length > MAX_EMPLOYER ? bad : checked;
    }
    default: return checkSetting(field, value);
  }
}

type Saved = { ok: true; employer?: { id: string; name: string } } | { ok: false; problem: MessageKey };

// One checked answer, saved. An employer named twice is made once: the second ask finds the first.
async function save(db: Db, workerId: string, field: FirstRunField, value: string, now: Date): Promise<Saved> {
  if (field === "employer") {
    const made = (await listEmployers(db, workerId)).find((e) => same(e.name, value));
    if (made) return { ok: true, employer: { id: made.id, name: made.name } };
    const added = await addEmployer(db, workerId, { name: value });
    return added.ok ? { ok: true, employer: { id: added.employer.id, name: added.employer.name } } : { ok: false, problem: "setProblemBad" };
  }
  const saved = await applySetting(db, workerId, field === "work" ? "pack" : field, value, { now });
  return saved.ok ? { ok: true } : saved;
}

// The profile as one card: the five answers as the worker will read them, signed so the confirm route can open it.
async function profileCard(db: Db, workerId: string, all: Record<FirstRunField, string>, lang: LangCode, now: Date): Promise<AgentCard> {
  const stateCode = STATES.find((s) => s === all.state);
  const text = t(lang, "startProfileLine", {
    name: all.name, work: t(lang, all.work === "gig" ? "setPackGig" : "setPackConstruction"),
    city: all.city, state: stateCode ? t(lang, stateKey(stateCode)) : all.state, employer: all.employer,
  });
  return signCard({ kind: "profile", workerId, payload: all, text, say: text, numbers: digitsIn(text) },
    { now, secret: await cookieSecret(db) });
}

const complete = (all: Accepted): all is Record<FirstRunField, string> => FIRST_RUN_FIELDS.every((f) => all[f] !== undefined);

// One of first run's answers. A tap saves at once and says the next question. By voice nothing is saved: the answer joins
// `heard` (the ones accepted so far, which the tool keeps), every one of them is checked again, and once none is missing
// the reply is the signed profile card, whose yes saves all five.
export async function setFirstRunField(db: Db, worker: { id: string }, field: FirstRunField, value: string, lang: LangCode,
  via: "tap" | "voice", { now, heard = {} }: { now: Date; heard?: Accepted }): Promise<FieldReply> {
  const checked = checkField(field, value, lang);
  if (!checked.ok) return { say: t(lang, checked.problem), problem: checked.problem };
  if (via === "tap") {
    const saved = await save(db, worker.id, field, checked.value, now);
    if (!saved.ok) return { say: t(lang, saved.problem), problem: saved.problem };
    const next = nextAfter(field);
    return { say: next ? t(lang, ASK[next]) : "", next, ...(saved.employer ? { employer: saved.employer } : {}) };
  }
  const all: Accepted = { ...heard, [field]: checked.value };
  for (const f of FIRST_RUN_FIELDS) {
    const kept = all[f];
    // The kept answers came from this route's own earlier replies, and are checked once more here.
    const again = kept === undefined ? null : checkField(f, kept, lang);
    if (again && !again.ok) return { say: t(lang, again.problem), problem: again.problem };
    if (again) all[f] = again.value;
  }
  if (!complete(all)) {
    const next = FIRST_RUN_FIELDS.find((f) => all[f] === undefined) ?? null;
    return { say: next ? t(lang, ASK[next]) : "", next };
  }
  const card = await profileCard(db, worker.id, all, lang, now);
  return { say: card.say, next: null, card };
}

export type ConfirmReply = { ok: true } | { ok: false; reason: "not_found" | "stale" | "unclear" | "invalid"; why?: AnswerWhy };

// A yes to the profile card: the token, then the hash, then the worker's words when there are any, then the five saves.
export async function confirmFirstRun(db: Db, worker: { id: string; lang: LangCode },
  { cardId, hash, answer }: { cardId: string; hash: string; answer?: Answer }, { now }: { now: Date }): Promise<ConfirmReply> {
  const card = openCard(cardId, worker.id, { now, secret: await cookieSecret(db) });
  if (!card || card.kind !== "profile") return { ok: false, reason: "not_found" };
  if (cardHash(card) !== hash) return { ok: false, reason: "stale" };
  if (answer) {
    const checked = checkAnswer({ id: cardId, say: card.say, numbers: card.numbers, openedAt: 0 }, answer.call, answer.heard);
    if (!checked.save) return { ok: false, reason: "unclear", why: checked.why };
  }
  const values: Accepted = card.payload;
  const checked: [FirstRunField, string][] = [];
  for (const field of FIRST_RUN_FIELDS) {
    const raw = values[field];
    const result = raw === undefined ? null : checkField(field, raw, worker.lang);
    if (!result?.ok) return { ok: false, reason: "invalid" };
    checked.push([field, result.value]);
  }
  // The work type goes before the employer, whose kind follows the pack.
  for (const [field, value] of checked) {
    if (!(await save(db, worker.id, field, value, now)).ok) return { ok: false, reason: "invalid" };
  }
  return { ok: true };
}
