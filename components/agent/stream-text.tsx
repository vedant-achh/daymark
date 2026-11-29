import { settledText } from "@/lib/agent/stream";
import { languageOf } from "@/lib/engine/languages";
import type { Lang } from "@/lib/engine/types";

// A reply as it streams: it grows a word at a time, so a conjunct is never cut in the middle. Plain text, never HTML.
// The transcript asks for the shown words first, so a reply with none yet gets a typing indicator and no empty bubble.
export const shownText = (text: string, lang: Lang, streaming: boolean) =>
  settledText(text, languageOf(lang)?.intl ?? "en", !streaming);

export function StreamText({ text, lang, streaming }: { text: string; lang: Lang; streaming: boolean }) {
  return <>{shownText(text, lang, streaming)}</>;
}
