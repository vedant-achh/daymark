import { connection } from "next/server";
import type { ReactElement } from "react";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { t } from "@/lib/i18n";
import { chainSummary } from "@/lib/record/verify";
import { currentWorker, ownWorker } from "@/lib/session";

// Verify (/verify): the worker's own chain, worked out again on the server. It says how many entries there are and that
// the chain hasn't broken since the first one, or the first entry where it does, and shows the head hash shortened. A
// shared demo (no cookie, or a cookie on one) has no record of its own, so it gets a line saying so.
export default async function VerifyPage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const own = await ownWorker(db);
  const { lang } = own ?? await currentWorker(db);
  const summary = own ? await chainSummary(db, own, lang) : null;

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
          ) : !summary ? (
            <p className="body">{t(lang, "lkVerifyEmpty")}</p>
          ) : (
            <>
              <p className="body dm-strong">
                {summary.result.ok ? t(lang, "lkVerifyOk", { count: summary.result.count, date: summary.since }) : t(lang, "lkVerifyBroken", { seq: summary.result.seq })}
              </p>
              <div className="dm-stack">
                <h2 className="label dm-2">{t(lang, "lkVerifyCode")}</h2>
                <p className="figure" style={{ fontSize: "2rem", letterSpacing: "0.04em" }} dir="ltr" translate="no">{summary.code}</p>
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
