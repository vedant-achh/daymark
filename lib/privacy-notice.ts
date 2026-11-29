import { sha256Hex } from "./engine/hash.ts";
import type { Lang } from "./engine/types.ts";
import { t } from "./i18n.ts";

// The notice's wording version. The hash of the shown text, not this number, is what a consent is checked against.
export const NOTICE_VERSION = "1";

export type NoticeConfig = { elevenlabs: boolean; sarvam: boolean; vercel: boolean; database: "postgres" | "pglite" };

// What this copy is set up with, read off the environment the caller hands in (the page and the consent route pass process.env).
export function noticeConfig(env: Record<string, string | undefined>): NoticeConfig {
  return { elevenlabs: Boolean(env.ELEVENLABS_API_KEY), sarvam: Boolean(env.SARVAM_API_KEY), vercel: Boolean(env.VERCEL), database: env.DATABASE_URL ? "postgres" : "pglite" };
}

// A notice in hi, en or ta was written and checked in that language. Any other language shows a translation.
export const noticeShown = (lang: Lang): "checked" | "translated" => (lang === "hi" || lang === "en" || lang === "ta" ? "checked" : "translated");

// Who handles what, written from the providers this copy uses. A row with no name is a plain sentence.
export function noticeRows(config: NoticeConfig, lang: Lang): { who: string; what: string }[] {
  // Sarvam shares ElevenLabs' line: both hear and speak for Daymark. It reads cards aloud when its key is set.
  const voices = [config.elevenlabs && "ElevenLabs", config.sarvam && "Sarvam"].filter(Boolean).join(", ");
  const rows: { who: string; what: string }[] = voices !== ""
    ? [{ who: voices, what: t(lang, "privWhatEleven") }]
    : [{ who: "", what: t(lang, "privNothingLeaves") }];
  if (config.elevenlabs) rows.push({ who: "Claude (Anthropic)", what: t(lang, "privWhatClaude") });
  // The "fill from my location" tap sends a rounded position to OpenStreetMap, whatever else this copy is set up with.
  rows.push({ who: "OpenStreetMap", what: t(lang, "privWhatLocation") });
  if (config.database === "pglite") rows.push({ who: t(lang, "privWhoServer"), what: t(lang, "privKeepsOne") });
  else if (config.vercel) rows.push({ who: "Vercel, Neon", what: t(lang, "privKeepsMany") });
  else rows.push({ who: t(lang, "privWhoOwn"), what: t(lang, "privKeepsOne") });
  return rows;
}

// Where to ask or complain, then where to go when nobody answers.
export const noticeContact = (lang: Lang): string[] => [t(lang, "privContact"), t(lang, "privBoard")];

// Everything the notice shows, one line each.
export function noticeText(config: NoticeConfig, lang: Lang): string {
  const rows = noticeRows(config, lang).map(({ who, what }) => (who === "" ? what : `${who}: ${what}`));
  return [...rows, ...noticeContact(lang)].join("\n");
}

export const noticeHash = (config: NoticeConfig, lang: Lang): string => sha256Hex(noticeText(config, lang));
