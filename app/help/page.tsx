import { FileTextIcon } from "@phosphor-icons/react/dist/ssr/FileText";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { HelpList } from "@/components/help-list";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { helpFor } from "@/lib/help";
import { t } from "@/lib/i18n";
import { currentWorker } from "@/lib/session";

// The numbers a worker can call: their state's own first, then the national ones, Tele-MANAS always among them.
export default async function Help(): Promise<ReactElement> {
  await connection();
  const { lang, state } = await currentWorker(await getDb());
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "helpTitle")}</h1>
      </header>
      <main className="dm-home">
        <p className="body dm-2">{t(lang, "helpSay")}</p>
        <Link href="/help/case" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press">
          <FileTextIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "caseMake")}
        </Link>
        <HelpList rows={helpFor(state, null)} lang={lang} />
      </main>
    </>
  );
}
