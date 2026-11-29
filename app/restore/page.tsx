import { connection } from "next/server";
import type { ReactElement } from "react";
import { BackButton } from "@/components/navigation";
import { RestoreForm } from "@/components/restore-form";
import { getDb } from "@/lib/db/client";
import { t } from "@/lib/i18n";
import { currentWorker } from "@/lib/session";

// Brings an old record back to this phone with its restore code (B24). The code is typed and posted, never put in the
// URL or the page, and this page writes nothing.
export default async function RestorePage(): Promise<ReactElement> {
  await connection();
  const { lang } = await currentWorker(await getDb());
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "restBring")}</h1>
      </header>
      <main className="dm-home">
        <RestoreForm lang={lang} />
      </main>
    </>
  );
}
