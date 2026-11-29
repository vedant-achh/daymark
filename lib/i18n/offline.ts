import type { Message } from "../i18n.ts";

// Plan 04's "offline" strings. Every key starts with "off".
// offSaveWaits sits under a save button that is waiting for the network; demoFull is the line for a full demo (copies_full,
// and the first run's busy).
export const hi = {
  offNoNet: "इंटरनेट नहीं है",
  offSaveWaits: "इंटरनेट आने तक सेव रुका है",
  demoFull: "अभी बहुत लोग डेमो देख रहे हैं, थोड़ी देर बाद आएँ",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  offNoNet: "No internet",
  offSaveWaits: "Saving waits until the internet is back",
  demoFull: "Many people are trying the demo right now. Please come back in a little while.",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  offNoNet: "இணைய இணைப்பு இல்லை",
  offSaveWaits: "இணையம் வரும் வரை சேமிப்பு காத்திருக்கும்",
  demoFull: "இப்போது நிறைய பேர் டெமோவைப் பார்க்கிறார்கள். சிறிது நேரம் கழித்து வாருங்கள்.",
};
