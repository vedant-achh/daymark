import type { LangCode } from "./languages.ts";

export type Lang = LangCode;
export type PackId = "construction" | "gig";
export type EmployerKind = "construction" | "platform" | "other";
export type Part = "full" | "half";
export type Work = { kind: "work"; employerId: string; date: string; part: Part; hours?: number;
  ratePaise: number; overtimePaise?: number; person?: string; note?: string };
export type PlatformDay = { kind: "platform_day"; employerId: string; date: string; earnedPaise?: number; note?: string };
export type MoneyEntry = { kind: "payment" | "advance" | "deduction"; employerId: string; date: string;
  amountPaise: number; note?: string };
export type BaseBody = Work | PlatformDay | MoneyEntry;
export type EntryBody = BaseBody | { kind: "fix"; of: number; body: BaseBody } | { kind: "removal"; of: number; reason: string };
export type EntryKind = EntryBody["kind"];
export type Source = "hand" | "agent" | "seed";
export type Entry = { seq: number; body: EntryBody; cardId: string | null; source: Source;
  conversationId: string | null; transcript: string | null; receivedAt: string; confirmedAt: string;
  lateByDays: number; prevHash: string; hash: string };
export type Employer = { id: string; name: string; aliases: string[]; phone: string | null; site: string | null; kind: EmployerKind };
export type Worker = { id: string; slug: string | null; name: string; lang: Lang; pack: PackId;
  state: string; city: string; dob: string | null; demo: boolean;
  // Optional personal details. Left off in fixtures; a worker row always has them, null when not given.
  gender?: string | null; district?: string | null; pincode?: string | null; phone?: string | null; yearsInWork?: number | null };
export type RecordView = { worker: Worker; employers: Employer[]; entries: Entry[] };
export const LATE_AFTER_DAYS = 7;
