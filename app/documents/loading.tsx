import type { ReactElement } from "react";
import { Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";

// While the documents list loads: its top bar with the make button, then three document rows, in grey.
export default function Loading(): ReactElement {
  return (
    <>
      <header className="dm-between">
        <div className="dm-row-h">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-7 w-32" />
        </div>
        <Skeleton className="h-11 w-28 rounded-full" />
      </header>
      <main className="dm-home" aria-busy="true">
        <div className="dm-list">
          {[0, 1, 2].map((row) => (
            <div key={row} className="dm-lrow">
              <div className="dm-stack gap-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          ))}
        </div>
        <Waiting parent="/" />
      </main>
    </>
  );
}
