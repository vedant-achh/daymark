import { VERDICTS } from "../engine/answer.ts";
import { SETTINGS } from "../engine/setting-ids.ts";
import type { Lang } from "../engine/types.ts";
import { ITEMS_PER_CALL } from "./config.ts";
import type { Mode } from "./config.ts";
import type { AnswerCard } from "./answers.ts";
import type { AgentCard, TurnEvent, Turns } from "./turns.ts";

export type ToolName = "prepare_entry" | "answer_card" | "card_status" | "prepare_fix" | "prepare_remove"
  | "prepare_employer" | "open_screen" | "get_balance" | "find_entries" | "count_days" | "set_profile_field"
  | "check_scheme" | "get_help" | "fill_form" | "set_form_field" | "make_document" | "share_document" | "call_number"
  | "export_record" | "prepare_setting" | "prepare_consent" | "prepare_delete" | "make_hisaab" | "open_pay_stuck"
  | "ask_vouch" | "check_min_wage" | "verify_record";
// `parameters` is the JSON schema ElevenLabs takes.
export type ToolDecl = { name: ToolName; description: string; parameters: object; timeoutS: number };

// What a handler gets beside the tool's parameters: the conversation, its turns and the screen.
export type ToolContext = { lang: Lang; mode: Mode; conversationId: string;
  turns: { get(): Turns; dispatch(e: TurnEvent): void }; lastUserText(): string; now(): number;
  sleep(ms: number): Promise<void>; navigate(path: string): void; showCard(card: AgentCard): void;
  showAnswer(card: AnswerCard): void; contextUpdate(line: string): void;
  // The app reads the card back itself (READBACK_FALLBACK): the browser plays it, and the card opens when it ends. Only
  // the conversation's context has it, so a test context can leave it out.
  readBack?(card: AgentCard): void };
export type Handler = (params: Record<string, unknown>, ctx: ToolContext) => Promise<Record<string, unknown>>;

const text = (description: string) => ({ type: "string", description });
const num = (description: string) => ({ type: "number", description });
const choice = (values: readonly string[], description: string) => ({ type: "string", enum: values, description });
const fields = (properties: Record<string, object>, required: string[] = []) =>
  ({ type: "object", properties, ...(required.length === 0 ? {} : { required }) });
// Every tool is a client tool, which sync writes with `expects_response: true` and `pre_tool_speech: "off"`.
const tool = (name: ToolName, description: string, parameters = fields({})): ToolDecl =>
  ({ name, description, parameters, timeoutS: 20 });

// The only form there is: the board pack, whatever the state. The board route refuses any other id.
export const FORMS = ["board_pack"] as const;

const seq = { type: "integer", description: "The entry's number in the record, from find_entries." };
// One entry in hand entry's fields. Code checks it against the record and writes the card.
const item = {
  ...fields({
    kind: choice(["work", "platform_day", "payment", "advance", "deduction"], "work: days of work for an employer. "
      + "platform_day: a day on a delivery or ride app. payment: money the employer paid. advance: money paid ahead of "
      + "the work. deduction: money the employer kept back."),
    employer_id: text("The employer's id from the context update. Leave it out for a new employer."),
    new_employer: text("A new employer's name as the worker said it, only when no employer in the context update matches."),
    date: text("The day, or the first day of a run of days, as YYYY-MM-DD."),
    to: text("The last day of a run of days, as YYYY-MM-DD. Leave it out for one day."),
    part: choice(["full", "half"], "A full or a half day of work. Leave it out for a full day."),
    hours: num("Hours of work, when the worker gave hours instead of a full or half day."),
    rate_rupees: num("The pay for one day in rupees, from 'roz' or 'per day', only when the worker said it. Never a total. "
      + "Otherwise leave it out and the record's rate is used."),
    overtime_rupees: num("Overtime pay in rupees."),
    amount_rupees: num("The amount in rupees, for a payment, an advance or a deduction, exactly as the worker said it. "
      + "If they corrected themselves, the last number. Never guess one."),
    earned_rupees: num("What the day on the app earned, in rupees."),
    person: text("Whose work it was, when it wasn't the worker's own."),
    note: text("Anything else the worker said about this entry, in their words."),
  }, ["kind", "date"]),
  description: "One entry, with an employer_id or a new_employer.",
};

export const TOOLS: readonly ToolDecl[] = [
  tool("prepare_entry", "Makes one card for NEW work or money the worker just described, for them to check. Use it for "
    + "work, payments, advances and deductions not yet in the record, and to change the card that is still waiting. For "
    + "an entry already saved, use prepare_fix or prepare_remove. Nothing is saved until they say yes. Items per call: "
    + `at most ${ITEMS_PER_CALL}. Returns the card, or one question to ask.`,
  fields({ items: { type: "array", description: "The entries, in the order the worker said them.", minItems: 1,
    maxItems: ITEMS_PER_CALL, items: item } }, ["items"])),
  tool("answer_card", "Reports the worker's answer to the open card as you read it. Call it only after the worker has "
    + "sent a new message since the card was made, never in the same turn as prepare_entry or any tool that made the card. "
    + "Code checks it and returns what to say.", fields({
    card_id: text("The open card's id."),
    verdict: choice(VERDICTS, "yes: the card is right as it is. change: something on it needs changing. no: it is "
      + "wrong or not wanted. unclear: you can't tell what the worker meant. other: the worker talked about something else."),
    quote: text("The worker's exact words that carry the verdict, as they said or typed them."),
    numbers: { type: "array", description: "Every number the worker said in their answer, written as digits. Empty "
      + "when they said none.", items: num("A number the worker said.") },
  }, ["card_id", "verdict", "quote", "numbers"])),
  tool("card_status", "Where a card stands when the worker comes back to it: saved, changed or still waiting, with a "
    + "line to say. It never opens a card.", fields({ card_id: text("The card's id.") }, ["card_id"])),
  tool("prepare_fix", "Makes a card that corrects an entry that is already SAVED in the record, found with find_entries. "
    + "Never for the card that is still waiting. Nothing changes until the worker says yes.", fields({
    entry_seq: seq,
    item: { ...item, description: "The entry as it should be, with the corrected fields." },
  }, ["entry_seq", "item"])),
  tool("prepare_remove", "Makes a card that removes a saved entry, with the worker's reason. The removal is a new "
    + "entry, and the old one stays in the record.", fields({
    entry_seq: seq,
    reason: text("Why the entry goes, in the worker's words."),
  }, ["entry_seq", "reason"])),
  tool("prepare_employer", "Opens the employers screen with the add sheet filled in, and the worker taps save. It "
    + "makes no card.", fields({
    name: text("The employer's name as the worker said it."),
    phone: text("The employer's phone number, if the worker gave one."),
    site: text("Where the work is, if the worker said."),
  }, ["name"])),
  tool("open_screen", "Opens a screen of the app. The screen must be exactly one of: home, log, entry, employers, "
    + "employer, board, board_pack, declaration_review, documents, document, help, settings, privacy, about. entry "
    + "needs an entry number as id, employer needs an employer id, document needs a document id. Never invent another "
    + "name.", fields({
    screen: choice(["home", "log", "entry", "employers", "employer", "board", "board_pack", "declaration_review",
      "documents", "document", "help", "settings", "privacy", "about"], "The screen to open. entry, employer and "
      + "document need an id."),
    id: text("The entry, employer or document id, for a screen that shows one."),
    filter: text("Words that narrow what the screen lists, such as an employer or a month."),
  }, ["screen"])),
  tool("get_balance", "The money question: what an employer owes the worker, what was paid, days, rate and the last "
    + "payment, as a total. Use it for 'kitna baaki hai'. To see or pick individual entries, use find_entries. For one "
    + "employer, or for all.", fields({
    employer_id: text("The employer's id. Leave it out for all employers."),
    settled_claim: { type: "boolean", description: "True when the worker said the account with this employer is settled." },
  })),
  tool("find_entries", "Finds up to 10 individual saved entries, such as one day or one payment, and highlights them on "
    + "screen. Use it to look up or to pick an entry to fix. It gives no total, so for what is owed use get_balance.", fields({
    employer_id: text("Only this employer's entries."),
    from: text("The first day to look at, as YYYY-MM-DD."),
    to: text("The last day to look at, as YYYY-MM-DD."),
    kind: text("Only entries of this kind: work, platform_day, payment, advance or deduction."),
    words: text("Words to look for in the entries, such as a note or a person."),
  })),
  tool("count_days", "Counts days from the record: board days in the last 12 months and the days still needed, days "
    + "this week or this month, or days on each app.", fields({
    scope: choice(["board", "week", "month", "platforms"], "board: the days that count for the construction board. "
      + "week or month: the days worked. platforms: days on each delivery or ride app, this financial year and the last."),
  }, ["scope"])),
  tool("set_profile_field", "Sets one answer during first run, from the worker's words, and returns the next question.",
    fields({
      field: choice(["name", "work", "state", "city", "employer"], "The question the worker just answered."),
      value: text("The answer as the worker said it."),
    }, ["field", "value"])),
  tool("check_scheme", "Checks a scheme's conditions against the record, each one met, not met or unknown.", fields({
    scheme: choice(["board", "eshram", "pmsym"], "board: the construction workers' welfare board. eshram: e-Shram. "
      + "pmsym: PM-SYM, the pension scheme."),
  }, ["scheme"])),
  tool("get_help", "Help numbers and offices for a topic, from the pack's data.", fields({
    topic: text("What the worker needs help with, in a few words."),
  }, ["topic"])),
  tool("fill_form", "Opens a form, such as the Delhi board pack's copy sheet, and returns each field's state: from the "
    + "record, needs an answer, or fill on the portal.", fields({ form: choice(FORMS, "The form's id.") }, ["form"])),
  tool("set_form_field", "Sets one field of a form from the worker's words, and returns the next field that needs an "
    + "answer.", fields({
    form: choice(FORMS, "The form's id."),
    field: text("The field's id, from fill_form."),
    value: text("The answer as the worker said it."),
  }, ["form", "field", "value"])),
  tool("make_document", "Builds a board-pack, record or declaration document from the record and opens its preview. It "
    + "is never the weekly account for an employer: for that use make_hisaab. It changes nothing in the record.",
    fields({
      kind: choice(["sheet", "sign", "affidavit", "record", "declaration"], "sheet: the board form's copy sheet. sign: "
        + "the page for the signer. affidavit: the age affidavit. record: the full record. declaration: the Self "
        + "Declaration, which opens its review first and is made only by the worker's own words."),
    }, ["kind"])),
  tool("share_document", "Shows a share card for one document.", fields({
    document_id: text("The document's id."),
    as: choice(["text", "print"], "text: the phone's share sheet. print: the print dialog."),
  }, ["document_id", "as"])),
  tool("call_number", "Shows a call card for a help number. Pass the help_id from get_help.", fields({
    help_id: text("A help number's id, from get_help."),
  }, ["help_id"])),
  tool("export_record", "Makes the full record or a CSV file and opens the save step.", fields({
    as: choice(["print", "csv"], "print: the full record, to print or save. csv: a spreadsheet file."),
  }, ["as"])),
  tool("prepare_setting", "Makes a card that changes one setting or one personal detail. Code checks the value and nothing "
    + "is saved until the worker says yes. Returns the card, or a line to say when the value is refused.", fields({
    setting: choice(SETTINGS, "lang: the language code. pack: construction or gig. state: the two-letter code. city, "
      + "district: a place name. name: the worker's name. dob: the date of birth as YYYY-MM-DD, a real date for a person of "
      + "14 to 100. gender: female, male or other. pincode: 6 digits. phone: the worker's own 10-digit mobile number. "
      + "yearsInWork: whole years in this work, 0 to 70. fatherName: father's or husband's name. presentAddress: the "
      + "address. post, nomineeName, nomineeRelation, skill: the board pack's answers."),
    value: text("The new value as the setting needs it, from what the worker said and nothing you worked out."),
  }, ["setting", "value"])),
  tool("prepare_consent", "Makes a card that turns talking and typing to Daymark off. It can't turn them on."),
  tool("prepare_delete", "Makes a card that starts deleting the account, after a 7-day wait."),
  tool("make_hisaab", "Makes this week's hisaab (the weekly account the worker sends an employer) for one employer from "
    + "the record, never a board or record document (that is make_document), with the link the employer answers on, "
    + "and opens it. The worker taps send on the document. It sends nothing itself, and each call makes a new one, so "
    + "call it once.", fields({ employer_id: text("The employer's id from the context update.") }, ["employer_id"])),
  tool("open_pay_stuck", "Opens the pay-is-stuck sheet on one employer's screen: a reminder message, a one-page summary "
    + "and the help numbers. Only for an employer who owes the worker money. It sends nothing.",
  fields({ employer_id: text("The employer's id from the context update.") }, ["employer_id"])),
  tool("ask_vouch", "Opens the form on one employer's screen to ask a co-worker to vouch for the worker's days there, "
    + "with the days chosen by code. The worker checks the dates and taps share. It sends nothing.", fields({
    employer_id: text("The employer's id from the context update."),
    coworker_name: text("The co-worker's name as the worker said it. Leave it out if they named no one."),
  }, ["employer_id"])),
  tool("check_min_wage", "Compares one employer's day rate with the notified minimum daily wage, worked out by code, and "
    + "opens that employer's screen. Only for construction workers in a state with a checked order. It never picks the "
    + "worker's level of work: when none is set, the reply says to choose it on the screen.",
  fields({ employer_id: text("The employer's id from the context update.") }, ["employer_id"])),
  tool("verify_record", "Checks the worker's record chain again on the server and opens the verify screen. Returns whether "
    + "the chain is unbroken and the record's short code, which the worker can read out."),
];

