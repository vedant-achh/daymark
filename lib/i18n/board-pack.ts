import type { Message } from "../i18n.ts";

// The Delhi board pack and its copy sheet (plan 03 Task 2). Every key starts with "pack".
export const hi = {} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {};

export const ta: Record<keyof typeof hi, Message> = {};
