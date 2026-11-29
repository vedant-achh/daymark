import { sql } from "drizzle-orm";
import { boolean, check, customType, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { DocKind, DocModel } from "../engine/document.ts";
import type { Verb } from "../engine/readback.ts";
import type { EmployerKind, EntryBody, Lang, PackId, Source } from "../engine/types.ts";
import type { Draft } from "../engine/validate.ts";

const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow();
const workerId = () => uuid("worker_id").notNull().references(() => workers.id, { onDelete: "cascade" });
const time = (name: string) => timestamp(name, { withTimezone: true, mode: "date" }).notNull();
// bytea. PGlite gives back a Uint8Array and postgres a Buffer, so the copy makes both a plain Uint8Array.
const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => new Uint8Array(value),
});

type How =  "tap" | "words";
type Mode = "tap" | "voice" | "chat";

export const workers = pgTable("workers", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique(),
  name: text("name").notNull(),
  lang: text("lang").$type<Lang>().notNull(),
  pack: text("pack").$type<PackId>().notNull(),
  state: text("state").notNull(),
  city: text("city").notNull(),
  dob: date("dob", { mode: "string" }),
  // Personal details, all optional and used by every pack. Father's name and the address are the board pack's answers.
  gender: text("gender"),
  district: text("district"),
  pincode: text("pincode"),
  phone: text("phone"),
  yearsInWork: integer("years_in_work"),
  demo: boolean("demo").notNull().default(false),
  // Bumped when a restore code is used, so cookies signed before it stop working.
  sessionEpoch: integer("session_epoch").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [
  check("workers_gender", sql`${t.gender} is null or ${t.gender} in ('female', 'male', 'other')`),
  check("workers_district", sql`${t.district} is null or char_length(${t.district}) between 1 and 60`),
  check("workers_pincode", sql`${t.pincode} is null or ${t.pincode} ~ '^[1-9][0-9]{5}$'`),
  check("workers_phone", sql`${t.phone} is null or ${t.phone} ~ '^[6-9][0-9]{9}$'`),
  check("workers_years", sql`${t.yearsInWork} is null or ${t.yearsInWork} between 0 and 70`),
]);

export const employers = pgTable("employers", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  name: text("name").notNull(),
  aliases: text("aliases").array().notNull().default([]),
  phone: text("phone"),
  site: text("site"),
  kind: text("kind").$type<EmployerKind>().notNull(),
  createdAt: createdAt(),
});

export const cards = pgTable("cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  status: text("status").$type<"open" | "saved" | "crossed" | "undone">().notNull(),
  draft: jsonb("draft").$type<Draft>().notNull(),
  text: text("text").notNull(),
  say: text("say").notNull(),
  hash: text("hash").notNull(),
  verb: text("verb").$type<Verb>().notNull(),
  numbers: jsonb("numbers").$type<number[]>().notNull(),
  source: text("source").$type<Source>().notNull(),
  conversationId: text("conversation_id"),
  transcript: text("transcript"),
  lang: text("lang").$type<Lang>().notNull(),
  clientKey: text("client_key"),
  createdAt: createdAt(),
  decidedAt: timestamp("decided_at", { withTimezone: true, mode: "date" }),
}, (t) => [uniqueIndex("cards_worker_client_key_idx").on(t.workerId, t.clientKey)]);

// A short recording kept with its card. Capped at 30 s and 128 KB (S4); the 4 MB a worker is Task 15's code.
export const clips = pgTable("clips", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  cardId: uuid("card_id").notNull().unique().references(() => cards.id, { onDelete: "cascade" }),
  sha256: text("sha256").notNull(),
  mime: text("mime").notNull(),
  ms: integer("ms").notNull(),
  bytes: bytea("bytes").notNull(),
  createdAt: createdAt(),
}, (t) => [
  check("clips_sha256", sql`${t.sha256} ~ '^[0-9a-f]{64}$'`),
  check("clips_ms", sql`${t.ms} between 1 and 30000`),
  check("clips_bytes", sql`octet_length(${t.bytes}) between 1 and 131072`),
]);

// The one restore code a worker has, kept as a hash.
export const restoreCodes = pgTable("restore_codes", {
  workerId: workerId().primaryKey(),
  hash: text("hash").notNull().unique(),
  createdAt: createdAt(),
}, (t) => [check("restore_codes_hash", sql`${t.hash} ~ '^[0-9a-f]{64}$'`)]);

// People the worker works alongside at an employer.
export const coworkers = pgTable("coworkers", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  employerId: uuid("employer_id").notNull().references(() => employers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone"),
  createdAt: createdAt(),
});

export const entries = pgTable("entries", {
  workerId: workerId(),
  seq: integer("seq").notNull(),
  cardId: uuid("card_id"),
  kind: text("kind").$type<EntryBody["kind"]>().notNull(),
  workDate: date("work_date", { mode: "string" }),
  body: jsonb("body").$type<EntryBody>().notNull(),
  source: text("source").$type<Source>().notNull(),
  conversationId: text("conversation_id"),
  transcript: text("transcript"),
  receivedAt: timestamp("received_at", { withTimezone: true, mode: "date" }).notNull(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true, mode: "date" }).notNull(),
  lateByDays: integer("late_by_days").notNull(),
  prevHash: text("prev_hash").notNull(),
  hash: text("hash").notNull(),
  canonical: text("canonical").notNull(),
  // The clip's sha256, set when the row is inserted (the trigger allows no later update), so the chain keeps it after the clip is gone.
  clipSha256: text("clip_sha256"),
}, (t) => [
  primaryKey({ columns: [t.workerId, t.seq] }),
  check("entries_clip_sha256", sql`${t.clipSha256} ~ '^[0-9a-f]{64}$'`),
]);

export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// One row per agent session minted, and per text to speech call, which the daily caps count.
export const agentUsage = pgTable("agent_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  device: text("device").notNull(),
  kind: text("kind").$type<"voice" | "chat" | "speech" | "sarvam" | "stt">().notNull(),
  conversationId: text("conversation_id"), // null for speech
  chars: integer("chars"), // null for sessions
  at: timestamp("at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
}, (t) => [
  index("agent_usage_device_at_idx").on(t.device, t.at),
  index("agent_usage_conversation_id_idx").on(t.conversationId),
]);

// The board pack's answers, one row a field. Profile data, so a save replaces the value.
export const packAnswers = pgTable("pack_answers", {
  workerId: workerId(),
  field: text("field").notNull(),
  value: text("value").notNull(),
  updatedAt: time("updated_at"),
}, (t) => [primaryKey({ columns: [t.workerId, t.field] })]);

// A document as it was made. Never changed after it's saved, only removed.
export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  kind: text("kind").$type<DocKind>().notNull(),
  lang: text("lang").$type<Lang>().notNull(),
  title: text("title").notNull(),
  coversFrom: date("covers_from", { mode: "string" }),
  coversTo: date("covers_to", { mode: "string" }),
  lastReceipt: text("last_receipt"),
  model: jsonb("model").$type<DocModel>().notNull(),
  createdAt: createdAt(),
}, (t) => [
  // The range it covers has both ends or neither, in order (a null compare passes a check, so neither is fine).
  check("documents_covers", sql`(${t.coversFrom} is null) = (${t.coversTo} is null) and ${t.coversFrom} <= ${t.coversTo}`),
  check("documents_last_receipt", sql`${t.lastReceipt} ~ '^[0-9a-f]{8}$'`),
]);

// The link a worker sends an employer for one weekly hisaab. The token is the only permission the employer has: 32 random
// bytes, base64url, so it can't be guessed. It is made with the document and never changed.
export const hisaabLinks = pgTable("hisaab_links", {
  token: text("token").primaryKey(),
  documentId: uuid("document_id").notNull().unique().references(() => documents.id, { onDelete: "cascade" }),
  workerId: workerId(),
  employerId: uuid("employer_id").notNull().references(() => employers.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [check("hisaab_links_token", sql`${t.token} ~ '^[A-Za-z0-9_-]{43}$'`)]);

// The employer's one answer to a hisaab, kept apart from the record: the entries and their hash chain never see it. The
// document id is the key, so the first answer is the only one, and a trigger refuses any change to it.
export const hisaabAnswers = pgTable("hisaab_answers", {
  documentId: uuid("document_id").primaryKey().references(() => documents.id, { onDelete: "cascade" }),
  verdict: text("verdict").$type<"ok" | "wrong">().notNull(),
  note: text("note"),
  answeredAt: time("answered_at"),
}, (t) => [
  check("hisaab_answers_verdict", sql`${t.verdict} in ('ok', 'wrong')`),
  check("hisaab_answers_note", sql`${t.note} is null or (${t.verdict} = 'wrong' and char_length(${t.note}) between 1 and 280)`),
]);

// The link a worker sends a co-worker to say "I was there with you" for some days at one employer. The token is the only
// permission the co-worker has (32 random bytes, base64url). The days are frozen when the link is made, with the names the
// page shows, so the page reads nothing else about the worker.
export const vouchLinks = pgTable("vouch_links", {
  token: text("token").primaryKey(),
  workerId: workerId(),
  employerId: uuid("employer_id").notNull().references(() => employers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  workerName: text("worker_name").notNull(),
  employerName: text("employer_name").notNull(),
  lang: text("lang").$type<Lang>().notNull(),
  days: jsonb("days").$type<string[]>().notNull(),
  createdAt: createdAt(),
}, (t) => [
  check("vouch_links_token", sql`${t.token} ~ '^[A-Za-z0-9_-]{43}$'`),
  check("vouch_links_name", sql`char_length(${t.name}) between 1 and 60`),
  check("vouch_links_days", sql`jsonb_typeof(${t.days}) = 'array' and jsonb_array_length(${t.days}) between 1 and 124`),
]);

// The co-worker's one answer, kept apart from the record: the entries and their hash chain never see it. The token is the
// key, so the first answer is the only one, and a trigger refuses any change to it. Never an Aadhaar number: a name and
// the last four digits of a phone, if they choose.
export const vouchAnswers = pgTable("vouch_answers", {
  token: text("token").primaryKey().references(() => vouchLinks.token, { onDelete: "cascade" }),
  verdict: text("verdict").$type<"yes" | "no">().notNull(),
  name: text("name").notNull(),
  phoneLast4: text("phone_last4"),
  answeredAt: time("answered_at"),
}, (t) => [
  check("vouch_answers_verdict", sql`${t.verdict} in ('yes', 'no')`),
  check("vouch_answers_name", sql`char_length(${t.name}) between 1 and 60`),
  check("vouch_answers_phone", sql`${t.phoneLast4} is null or ${t.phoneLast4} ~ '^[0-9]{4}$'`),
]);

// A choice made in words keeps the words.
const wordsKept = (t: { how: AnyPgColumn; said: AnyPgColumn }) => sql`${t.how} <> 'words' or ${t.said} is not null`;

// Each change to the consent, appended. The latest row is the consent as it stands.
export const consents = pgTable("consents", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  on: boolean("on").notNull(),
  noticeVersion: text("notice_version").notNull(),
  noticeHash: text("notice_hash").notNull(),
  how: text("how").$type<How>().notNull(),
  said: text("said"),
  mode: text("mode").$type<Mode>().notNull(),
  recordings: boolean("recordings").notNull().default(true),
  shown: text("shown").$type<"checked" | "translated">().notNull(),
  at: time("at"),
}, (t) => [check("consents_words_kept", wordsKept(t))]);

// An account waiting to be deleted. The worker's row goes at deleteAfter, and the cascade takes this row with it.
export const deletions = pgTable("deletions", {
  workerId: workerId().primaryKey(),
  requestedAt: time("requested_at"),
  deleteAfter: time("delete_after"),
  how: text("how").$type<How>().notNull(),
  said: text("said"),
  mode: text("mode").$type<Mode>().notNull(),
}, (t) => [
  check("deletions_after_request", sql`${t.deleteAfter} > ${t.requestedAt}`),
  check("deletions_words_kept", wordsKept(t)),
]);
