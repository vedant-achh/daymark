import type { Message } from "../i18n.ts";

// Who signs, the pages to sign and the age affidavit (plan 03 Task 3). Every key starts with "sign".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
