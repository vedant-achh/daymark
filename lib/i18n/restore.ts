import type { Message } from "../i18n.ts";

// The restore code (plan 03 Task 9). Every key starts with "rest".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
