import type { Message } from "../i18n.ts";

// Plan 04's "hisaab" strings. Every key starts with "hisaab".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {};
