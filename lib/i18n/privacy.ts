import type { Message } from "../i18n.ts";

// The Privacy screen (plan 03 Task 7). Its title is also the Everything row.
export const hi = {
  privTitle: "निजता",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  privTitle: "Privacy",
};

export const ta: Record<keyof typeof hi, Message> = {
  privTitle: "தனியுரிமை",
};
