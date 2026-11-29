import type { ReactElement } from "react";
import { connection } from "next/server";
import { BackButton, Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/lib/db/client";
import { t } from "@/lib/i18n";
import { currentWorker } from "@/lib/session";

// While the Board loads: its top bar, the count and its window, the checklist's rows and the first strips, in grey.
export default async function Loading(): Promise<ReactElement> {
  await connection();
  const { lang } = await currentWorker(await getDb());
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "board")}</h1>
      </header>
      <main className="dm-home" aria-busy="true">
        <div className="dm-stack">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="dm-list">
          {[0, 1, 2].map((row) => (
            <div key={row} className="dm-lrow">
              <Skeleton className="size-6 rounded-[7px]" />
              <Skeleton className="h-5 w-40" />
            </div>
          ))}
        </div>
        <div className="dm-stack">
          {[0, 1, 2].map((strip) => (
            <div key={strip} className="dm-stack">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
        <Waiting lang={lang} parent="/" />
      </main>
    </>
  );
}
