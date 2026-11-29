import type { Message } from "../i18n.ts";

// Co-workers (plan 03 Task 10). Every key starts with "cow".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
