import type { Message } from "../i18n.ts";

// Plan 04's "settings" strings. Every key starts with "set".
export const hi = {
  setTitle: "सेटिंग्स",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  setTitle: "Settings",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  setTitle: "அமைப்புகள்",
};
