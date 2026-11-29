import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { getDb } from "@/lib/db/client";
import { t } from "@/lib/i18n";
import { currentWorker } from "@/lib/session";

// A screen that isn't here, such as an employer the worker doesn't have: the top bar, in the worker's language, with
// Back to Home. Next sends the root not-found with every page, so Back is a plain link that takes this screen's place
// rather than the client Back the other screens use.
export default async function NotFound(): Promise<ReactElement> {
  await connection();
  const { lang } = await currentWorker(await getDb());
  return (
    <>
      <header className="dm-row-h">
        <Link href="/" replace className="dm-btn dm-btn-quiet dm-press" aria-label={t(lang, "back")}>
          <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
        </Link>
        <h1 className="title">{t(lang, "notFound")}</h1>
      </header>
      <main className="dm-home" />
    </>
  );
}
