import type { ReactElement } from "react";
import { connection } from "next/server";
import { BackButton, Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/lib/db/client";
import { screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { currentWorker } from "@/lib/session";

// While the employers screen loads: its top bar, then the total and three rows in grey.
export default async function Loading(): Promise<ReactElement> {
  await connection();
  const { lang, pack } = await currentWorker(await getDb());
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "employers", { noun: packs[pack].employerNoun[screenLang(lang)] })}</h1>
      </header>
      <main className="dm-home" aria-busy="true">
        <Skeleton className="h-10 w-52" />
        <div className="dm-list">
          {[0, 1, 2].map((row) => (
            <div key={row} className="dm-lrow">
              <Skeleton className="size-10 rounded-full" />
              <div className="dm-stack gap-2">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-40" />
              </div>
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
        <Waiting lang={lang} parent="/" />
      </main>
    </>
  );
}
