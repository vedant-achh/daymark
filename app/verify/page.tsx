import { connection } from "next/server";
import type { ReactElement } from "react";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { todayIST } from "@/lib/engine/dates";
import { LOCALE, screenLang, t } from "@/lib/i18n";
import { readView, verifyChain } from "@/lib/record/read";
import { currentWorker, ownWorker } from "@/lib/session";

// The head hash's first 12 characters in groups of four, short enough to read out loud.
const fingerprint = (hash: string): string => (hash.slice(0, 12).match(/.{4}/g) ?? []).join(" ");

// Verify (/verify): the worker's own chain, worked out again on the server. It says how many entries there are and that
// the chain hasn't broken since the first one, or the first entry where it does, and shows the head hash shortened. A
// shared demo (no cookie, or a cookie on one) has no record of its own, so it gets a line saying so.
export default async function VerifyPage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const own = await ownWorker(db);
  const { lang } = own ?? await currentWorker(db);
  const result = own ? await verifyChain(db, own.id) : null;
  const { entries } = own ? await readView(db, own.id, { worker: own }) : { entries: [] };
  const first = entries[0];
  const head = entries.at(-1);
  const since = first
    ? new Intl.DateTimeFormat(LOCALE[screenLang(lang)], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(Date.parse(`${todayIST(new Date(first.confirmedAt))}T00:00:00Z`))
    : "";

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/settings" />
        <h1 className="title">{t(lang, "lkVerifyTitle")}</h1>
      </header>
      <main className="dm-home">
        <section className="dm-stack" aria-live="polite">
          {!own ? (
            <p className="body">{t(lang, "lkVerifyOwn")}</p>
          ) : !first || !head || !result ? (
            <p className="body">{t(lang, "lkVerifyEmpty")}</p>
          ) : (
            <>
              <p className="body dm-strong">
                {result.ok ? t(lang, "lkVerifyOk", { count: result.count, date: since }) : t(lang, "lkVerifyBroken", { seq: result.seq })}
              </p>
              <div className="dm-stack">
                <h2 className="label dm-2">{t(lang, "lkVerifyCode")}</h2>
                <p className="figure" style={{ fontSize: "2rem", letterSpacing: "0.04em" }} dir="ltr" translate="no">{fingerprint(head.hash)}</p>
                <p className="body dm-2">{t(lang, "lkVerifyCodeNote")}</p>
              </div>
              <p className="body dm-2">{t(lang, "lkVerifyHow")}</p>
            </>
          )}
        </section>
      </main>
    </>
  );
}
