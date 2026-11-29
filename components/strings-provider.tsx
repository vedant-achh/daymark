"use client";

import type { ReactNode } from "react";
import type { LangCode } from "@/lib/engine/languages";
import { type Batch, registerStrings } from "@/lib/i18n";

// Puts the worker's language table where t() reads it, in the browser and in the render that makes the page's HTML.
// Registering during render is safe: it only replaces the table with itself, and the table doesn't change in a session.
export function StringsProvider({ lang, table, children }: { lang: LangCode; table: Batch | null; children: ReactNode }) {
  if (table) registerStrings(lang, table);
  return children;
}