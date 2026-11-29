"use client";

import { type JSX, useState } from "react";
import { AnimatedList } from "@/components/ui/animated-list";

// The rows go in oldest first, as AnimatedList asks, so the newest shows on top.
export function ListCheck(): JSX.Element {
  const [rows, setRows] = useState(["one", "two", "three"]);
  return (
    <div className="p-4">
      <button type="button" className="min-h-12 px-4" onClick={() => setRows((had) => [...had, "four", "five"])}>
        Add two
      </button>
      <AnimatedList>
        {rows.map((row) => (
          <p key={row} data-row={row}>
            {row}
          </p>
        ))}
      </AnimatedList>
    </div>
  );
}
