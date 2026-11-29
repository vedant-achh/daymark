import type { ReactElement } from "react";
import { Waiting } from "@/components/navigation";
import { Skeleton } from "@/components/ui/skeleton";

// While Settings loads: its top bar, then the first sections' titles and choices, in grey.
export default function Loading(): ReactElement {
  return (
    <>
      <header className="dm-row-h">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-7 w-32" />
      </header>
      <main className="dm-home" aria-busy="true">
        {[0, 1, 2].map((section) => (
          <section key={section} className="dm-stack">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-14 w-full rounded-(--radius-l)" />
            <Skeleton className="h-14 w-full rounded-(--radius-l)" />
          </section>
        ))}
        <Waiting parent="/" />
      </main>
    </>
  );
}
