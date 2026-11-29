import { FileCsvIcon } from "@phosphor-icons/react/dist/ssr/FileCsv";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { ConsentSwitch } from "@/components/consent-switch";
import { DeleteSheet } from "@/components/delete-sheet";
import { BackButton } from "@/components/navigation";
import { RestoreCodeSheet } from "@/components/restore-code-sheet";
import { TakeRecord } from "@/components/take-record";
import { getDb } from "@/lib/db/client";
import { t } from "@/lib/i18n";
import { noticeConfig, noticeContact, noticeHash, noticeRows } from "@/lib/privacy-notice";
import { pendingDeletion, readConsent } from "@/lib/record/privacy";
import { hasRestoreCode, ownRecord } from "@/lib/record/restore";
import { currentWorker } from "@/lib/session";

// Privacy (§6.5, §6.9): who hears what, the consent switch, the record to take and the account to delete. It reads the
// environment at request time, so the notice names the providers this copy uses. It writes nothing.
export default async function PrivacyPage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const { lang } = worker;
  const config = noticeConfig(process.env);
  const [on, pending, hasCode] = await Promise.all([
    readConsent(db, worker.id), pendingDeletion(db, worker.id), hasRestoreCode(db, worker.id),
  ]);

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "privTitle")}</h1>
      </header>
      <main className="dm-home">
        <section className="dm-stack" aria-labelledby="priv-who">
          <h2 className="title" id="priv-who">{t(lang, "privWho")}</h2>
          <ul className="dm-stack">
            {noticeRows(config, lang).map(({ who, what }) => (
              <li key={`${who}-${what}`} className="body">
                {who !== "" && <span className="dm-strong" translate="no">{who}: </span>}
                {what}
              </li>
            ))}
          </ul>
          <ul className="dm-stack">
            {noticeContact(lang).map((line) => <li key={line} className="dm-tag">{line}</li>)}
          </ul>
        </section>

        <section className="dm-stack">
          <ConsentSwitch initial={on} noticeHash={noticeHash(config, lang)} words={{
            label: t(lang, "privSwitch"), on: t(lang, "privOn"), off: t(lang, "privOff"), kept: t(lang, "privRecordKept"),
            offNote: t(lang, "privOffNote"), changed: t(lang, "privChanged"), failed: t(lang, "notSent"),
          }} />
        </section>

        <section className="dm-stack" aria-labelledby="priv-take">
          <h2 className="title" id="priv-take">{t(lang, "privTake")}</h2>
          <TakeRecord label={t(lang, "privTakePdf")} making={t(lang, "privMaking")} failed={t(lang, "notSent")} primary />
          <a href="/api/export/csv" download className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press">
            <FileCsvIcon className="dm-i" weight="bold" aria-hidden />
            {t(lang, "csvButton")}
          </a>
          <p className="dm-tag">{t(lang, "privTakeNote")} {t(lang, "restTakeNote")}</p>
        </section>

        <section className="dm-stack" aria-labelledby="priv-restore">
          <h2 className="title" id="priv-restore">{t(lang, "restRow")}</h2>
          {ownRecord(worker) ? (
            <>
              <RestoreCodeSheet lang={lang} label={t(lang, hasCode ? "restNew" : "restMake")} />
              {hasCode && <p className="dm-tag">{t(lang, "restOldStops")}</p>}
            </>
          ) : <p className="body dm-2">{t(lang, "restDemo")}</p>}
        </section>

        <section className="dm-stack" aria-labelledby="priv-delete">
          <h2 className="title" id="priv-delete">{t(lang, "privDelete")}</h2>
          {pending ? <p className="body">{t(lang, "privAlready")}</p> : (
            <DeleteSheet shared={worker.slug !== null} words={{
              open: t(lang, "privDelete"), title: t(lang, "privDeleteQ"), what: t(lang, "privDeleteWhat"),
              takeFirst: t(lang, "privTakeFirst"), making: t(lang, "privMaking"), wait: t(lang, "privWait"), next: t(lang, "next"),
              cancel: t(lang, "cancel"), confirm: t(lang, "privYesDelete"), shared: t(lang, "privShared"), failed: t(lang, "notSent"),
            }} />
          )}
        </section>
      </main>
    </>
  );
}
