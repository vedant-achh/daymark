import { connection } from "next/server";
import type { ReactElement } from "react";
import { CasePicker } from "@/components/case-picker";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { filterLog } from "@/lib/engine/projections";
import { t } from "@/lib/i18n";
import { readRecord } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";

// "केस बनाएँ": the employers with something written, to pick one. It only reads; the pick makes the document.
export default async function CasePage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const { id, lang } = await currentWorker(db);
  const view = await readRecord(db, id);
  const written = new Set(filterLog(view, {}).map((row) => row.body.employerId));
  const employers = view.employers.filter((e) => written.has(e.id)).map(({ id: employerId, name }) => ({ id: employerId, name }));
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/help" />
        <h1 className="title">{t(lang, "caseMake")}</h1>
      </header>
      <main className="dm-home">
        {employers.length === 0 ? (
          <p className="body dm-2">{t(lang, "caseNone")}</p>
        ) : (
          <>
            <p className="body dm-2">{t(lang, "casePick")}</p>
            <CasePicker employers={employers} lang={lang} words={{ making: t(lang, "caseMaking"), failed: t(lang, "caseFailed"), full: t(lang, "docsFull") }} />
          </>
        )}
      </main>
    </>
  );
}
