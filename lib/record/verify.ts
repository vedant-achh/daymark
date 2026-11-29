import type { Db } from "../db/client.ts";
import { todayIST } from "../engine/dates.ts";
import type { Lang, Worker } from "../engine/types.ts";
import { LOCALE, screenLang } from "../i18n.ts";
import { readView, verifyChain } from "./read.ts";

// The head hash's first 12 characters in groups of four, short enough to read out loud.
export const fingerprint = (hash: string): string => (hash.slice(0, 12).match(/.{4}/g) ?? []).join(" ");

// The same code for the voice: each character on its own, so "a1b2" isn't read as a word, and a comma between groups.
export const spokenCode = (code: string): string => code.split(" ").map((group) => [...group].join(" ")).join(", ");

export type ChainSummary = { result: Awaited<ReturnType<typeof verifyChain>>; since: string; code: string };

// The worker's own chain worked out again on the server, with the day of the first entry and the head's short code.
// Null when there is no entry yet. Shared by the /verify page and the agent's verify_record.
export async function chainSummary(db: Db, worker: Worker, lang: Lang): Promise<ChainSummary | null> {
  const [result, { entries }] = await Promise.all([verifyChain(db, worker.id), readView(db, worker.id, { worker })]);
  const first = entries[0];
  const head = entries.at(-1);
  if (!first || !head) return null;
  const since = new Intl.DateTimeFormat(LOCALE[screenLang(lang)], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(Date.parse(`${todayIST(new Date(first.confirmedAt))}T00:00:00Z`));
  return { result, since, code: fingerprint(head.hash) };
}
