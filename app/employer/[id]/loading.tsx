import type { ReactElement } from "react";
import { connection } from "next/server";
import { BackButton, Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/lib/db/client";
import { currentWorker } from "@/lib/session";

// While an employer's screen loads: its top bar with the name in grey, the figures card, and the actions.
export default async function Loading(): Promise<ReactElement> {
  await connection();
  const { lang } = await currentWorker(await getDb());
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/employers" />
        <Skeleton className="h-7 w-40" />
      </header>
      <main className="dm-home" aria-busy="true">
        <div className="dm-card">
          <Skeleton className="h-10 w-44" />
          <Skeleton className="h-3 w-full rounded-full" />
          <div className="dm-fields">
            {[0, 1, 2].map((field) => (
              <div key={field} className="dm-stack gap-1">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        </div>
        <Skeleton className="h-16 w-full rounded-(--radius-l)" />
        <div className="dm-chips">
          <Skeleton className="h-12 w-36 rounded-full" />
          <Skeleton className="h-12 w-28 rounded-full" />
        </div>
        <Waiting lang={lang} parent="/employers" />
      </main>
    </>
  );
}
