import { settledText } from "@/lib/agent/stream";
import { languageOf } from "@/lib/engine/languages";
import type { Lang } from "@/lib/engine/types";

// A reply as it streams: it grows a word at a time, so a conjunct is never cut in the middle. Plain text, never HTML.
export function StreamText({ text, lang, streaming }: { text: string; lang: Lang; streaming: boolean }) {
  return <>{settledText(text, languageOf(lang)?.intl ?? "en", !streaming)}</>;
}
