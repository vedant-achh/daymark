import type { ReactElement } from "react";
import { Skeleton } from "@/components/ui/skeleton";

// The fallback for every screen without a loading file of its own, Home first: a top bar, a line with a strip, two cards
// and a few rows, in grey. It reads nothing, so it is prefetched with the link and shows the moment the link is tapped.
export default function Loading(): ReactElement {
  return (
    <main className="dm-home" aria-busy="true">
      <header className="dm-between">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="size-11 rounded-full" />
      </header>
      <section className="dm-stack">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-12 w-full" />
      </section>
      <div className="dm-stack">
        {[0, 1].map((card) => (
          <Skeleton key={card} className="h-36 w-full rounded-(--radius-l)" />
        ))}
      </div>
      <div className="dm-list">
        {[0, 1, 2].map((row) => (
          <div key={row} className="dm-lrow">
            <Skeleton className="size-10 rounded-full" />
            <div className="dm-stack gap-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </main>
  );
}
