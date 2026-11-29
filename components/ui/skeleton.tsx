import type * as React from "react";
import { cn } from "@/lib/utils";

// GodUI's skeleton: a block in the sunken colour with a soft band sweeping across it, moved by `translate` only. Right
// to left, the sweep plays in reverse. Reduced motion shows a still block. Corners take the app's small radius, so a
// block's shape matches the card or line it stands in for.
function Skeleton({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "relative overflow-hidden rounded-(--radius-s) bg-sunken after:pointer-events-none after:absolute after:inset-0 after:-translate-x-full after:bg-linear-to-r after:from-transparent after:via-foreground/[0.06] after:to-transparent after:animate-godui-shimmer rtl:after:[animation-direction:reverse] motion-reduce:animate-none motion-reduce:after:hidden [&.animate-none]:animate-none [&.animate-none]:after:hidden",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
