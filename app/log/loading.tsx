import type { ReactElement } from "react";
import { Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";

// While the Log loads: its top bar, the filter chips and a day of rows, in grey.
export default function Loading(): ReactElement {
  return (
    <main className="flex flex-col gap-6" aria-busy="true">
      <header className="dm-row-h">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-7 w-32" />
      </header>
      <div className="dm-chips">
        {[0, 1, 2].map((chip) => <Skeleton key={chip} className="h-11 w-28 rounded-full" />)}
      </div>
      <div className="dm-stack gap-2">
        <Skeleton className="h-4 w-36" />
        <div className="dm-list">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="dm-lrow">
              <Skeleton className="size-10 rounded-full" />
              <div className="dm-stack gap-2">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </div>
      </div>
      <Waiting parent="/" />
    </main>
  );
}
