import type { Message } from "../i18n.ts";

// Plan 04's "start" strings. Every key starts with "start".
export const hi = {
  startOwn: "अपना शुरू करें",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  startOwn: "Start your own",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  startOwn: "உங்களுடையதைத் தொடங்குங்கள்",
};
