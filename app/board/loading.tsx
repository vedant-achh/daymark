import type { ReactElement } from "react";
import { Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";

// While the Board loads: its top bar, the count and its window, the checklist's rows and the first strips, in grey.
// It reads nothing, so it is prefetched with the link and shows the moment the link is tapped.
export default function Loading(): ReactElement {
  return (
    <>
      <header className="dm-row-h">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-7 w-28" />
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
        <Waiting parent="/" />
      </main>
    </>
  );
}
