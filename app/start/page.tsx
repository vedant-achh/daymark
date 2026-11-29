import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { FirstRun } from "@/components/first-run";
import { StringsProvider } from "@/components/strings-provider";
import { getDb } from "@/lib/db/client";
import { sessionWorker } from "@/lib/session";
import { type LangCode, LANGUAGES, languageOf } from "@/lib/engine/languages";
import { STATES, stateKey } from "@/lib/engine/setting";
import { registeredStrings, screenLang, t } from "@/lib/i18n";
import { noticeConfig, noticeContact, noticeHash, noticeRows } from "@/lib/privacy-notice";

// The spoken sample of a language, in that language. Hindi, English and Tamil have one; another language has one once
// its table holds the key, and until then no row plays anything, rather than read English with the wrong accent.
function sampleOf(code: LangCode): string | null {
  const own = code === "hi" || code === "en" || code === "ta" ? t(code, "startSample") : registeredStrings(code)?.startSample;
  return typeof own === "string" ? own : null;
}

// The first run. The chosen language rides in `?lang=`, so each step is written, and the privacy notice itemised and
// hashed, in it on the server. The step itself lives in the client component, which a language change leaves in place.
export default async function Start({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }): Promise<ReactElement> {
  await connection(); // the notice reads this copy's environment
  // Someone with a finished record has nothing to start. A worker made at the consent step has no name yet, and is
  // still part-way through, so the refresh after consent must not send them Home.
  const existing = await sessionWorker(await getDb());
  if (existing && !existing.demo && existing.name !== "") redirect("/");
  const { lang: asked } = await searchParams;
  const lang = (typeof asked === "string" ? languageOf(asked) : null)?.code ?? "hi";
  const config = noticeConfig(process.env);
  const shown = screenLang(lang);
  return (
    <StringsProvider lang={lang} table={registeredStrings(lang)}>
      <FirstRun
        lang={lang}
        languages={LANGUAGES.map(({ code, name, english, speech, checked }) => ({ code, name, english, speech, checked, sample: sampleOf(code) }))}
        notice={{
          rows: noticeRows(config, lang),
          contact: noticeContact(lang),
          hash: noticeHash(config, lang),
          live: process.env.VERCEL === "1",
        }}
        // The language the strings are actually in, which is what the page's lang and the voice follow.
        shown={shown}
        states={STATES.map((code) => ({ code, name: t(shown, stateKey(code)) }))}
      />
    </StringsProvider>
  );
}
