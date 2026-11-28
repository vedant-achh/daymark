import type { Message } from "../i18n.ts";

// The Self Declaration review (plan 03 Task 4). Every key starts with "decl".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
