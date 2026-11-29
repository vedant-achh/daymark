import { connection } from "next/server";
import type { ReactElement } from "react";
import { type DocListLabels, type DocRow, DocumentsList } from "@/components/documents-list";
import { MakeSheet } from "@/components/make-sheet";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { rangePhrase } from "@/lib/engine/dates";
import { LOCALE, screenLang, t } from "@/lib/i18n";
import { boardPackFor } from "@/lib/packs/board";
import { listDocuments } from "@/lib/record/documents";
import { currentWorker } from "@/lib/session";

// The worker's documents, newest first, and the way to make one. It only reads.
export default async function Documents(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const docs = await listDocuments(db, worker.id);
  const { lang } = worker;
  const screen = screenLang(lang);

  // When a document was made, in India's time, as "28 नवंबर, शाम 6:40".
  const day = new Intl.DateTimeFormat(LOCALE[screen], { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const time = new Intl.DateTimeFormat(LOCALE[screen],
    { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata", ...(screen === "hi" ? { dayPeriod: "long" } : {}) });
  const rows = docs.map((doc): DocRow => {
    const made = new Date(doc.createdAt);
    return {
      id: doc.id, title: doc.title,
      covers: doc.coversFrom && doc.coversTo ? rangePhrase(doc.coversFrom, doc.coversTo, screen, false) : null,
      made: `${day.format(made)}, ${time.format(made)}`,
      receipt: doc.lastReceipt ? t(lang, "docsReceipt", { code: doc.lastReceipt }) : null,
    };
  });
  const labels: DocListLabels = {
    open: t(lang, "docsOpen"), pdf: t(lang, "printSave"), send: t(lang, "printSend"), remove: t(lang, "docsRemove"),
    removeAsk: t(lang, "docsRemoveAsk"), cancel: t(lang, "docsCancel"), confirm: t(lang, "remove"),
    copied: t(lang, "printCopied"), failed: t(lang, "notSent"),
  };

  return (
    <>
      <header className="dm-between">
        <div className="dm-row-h">
          <BackButton lang={lang} parent="/" />
          <h1 className="title">{t(lang, "docsTitle")}</h1>
        </div>
        <MakeSheet boardPack={worker.pack === "construction" && boardPackFor(worker.state) !== null}
          labels={{ make: t(lang, "docsMake"), boardPart: t(lang, "docsBoardPart"), fullRecord: t(lang, "docsFullRecord"),
            caseSummary: t(lang, "caseMake"), full: t(lang, "docsFull"), failed: t(lang, "notSent") }} />
      </header>
      <main className="dm-home">
        {rows.length === 0 ? (
          <p className="body dm-2">{t(lang, "docsEmpty")}</p>
        ) : (
          <DocumentsList rows={rows} labels={labels} />
        )}
        <p className="dm-tag">{t(lang, "docsFooter")}</p>
      </main>
    </>
  );
}
