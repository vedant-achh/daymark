import type { Message } from "../i18n.ts";

// The gig pack in Tamil (plan 03 Task 5). Every key starts with "gig".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
