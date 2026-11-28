import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { DocKind, DocModel } from "../engine/document.ts";
import type { Verb } from "../engine/readback.ts";
import type { EmployerKind, EntryBody, Lang, PackId, Source } from "../engine/types.ts";
import type { Draft } from "../engine/validate.ts";

const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow();
const workerId = () => uuid("worker_id").notNull().references(() => workers.id, { onDelete: "cascade" });
const time = (name: string) => timestamp(name, { withTimezone: true, mode: "date" }).notNull();
type How = "tap" | "words";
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
  demo: boolean("demo").notNull().default(false),
  createdAt: createdAt(),
});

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
  createdAt: createdAt(),
  decidedAt: timestamp("decided_at", { withTimezone: true, mode: "date" }),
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
}, (t) => [primaryKey({ columns: [t.workerId, t.seq] })]);

export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// One row per agent session minted, and per text to speech call, which the daily caps count.
export const agentUsage = pgTable("agent_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: workerId(),
  device: text("device").notNull(),
  kind: text("kind").$type<"voice" | "chat" | "speech">().notNull(),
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
