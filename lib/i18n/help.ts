import type { Message } from "../i18n.ts";

// Plan 04's "help" strings. Every key starts with "help".
export const hi = {
  helpTitle: "मदद",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  helpTitle: "Help",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  helpTitle: "உதவி",
};
