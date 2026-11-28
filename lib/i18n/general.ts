import type { Message } from "../i18n.ts";

// The general pack for the other states (plan 03 Task 8). Every key starts with "gen".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
