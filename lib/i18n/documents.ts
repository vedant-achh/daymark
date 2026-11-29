import type { Message } from "../i18n.ts";

// The Documents screen (plan 03 Task 6). Its title is also the Everything row.
export const hi = {
  docsTitle: "कागज़ात",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  docsTitle: "Documents",
};

export const ta: Record<keyof typeof hi, Message> = {
  docsTitle: "ஆவணங்கள்",
};
