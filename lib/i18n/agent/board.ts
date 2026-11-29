import type { Message } from "../../i18n.ts";

// Filled by its own task. Every key starts with "agent" and then this part's name.
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
