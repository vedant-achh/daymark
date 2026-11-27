import { boolean, date, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Verb } from "../engine/readback.ts";
import type { EmployerKind, EntryBody, Lang, PackId, Source } from "../engine/types.ts";
import type { Draft } from "../engine/validate.ts";

const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow();
const workerId = () => uuid("worker_id").notNull().references(() => workers.id, { onDelete: "cascade" });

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
