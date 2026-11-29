import type { Message } from "../i18n.ts";

// Plan 04's "about" strings. Every key starts with "about".
export const hi = {
  aboutTitle: "Daymark के बारे में",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  aboutTitle: "About Daymark",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  aboutTitle: "Daymark பற்றி",
};
