import type { ReactElement } from "react";
import { Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";

// While the employers screen loads: its top bar, then the total and three rows in grey. It reads nothing, so it is
// prefetched with the link and shows the moment the link is tapped.
export default function Loading(): ReactElement {
  return (
    <>
      <header className="dm-row-h">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-7 w-40" />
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
        <Waiting parent="/" />
      </main>
    </>
  );
}
