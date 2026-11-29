"use client";

import type { ReactNode } from "react";
import type { LangCode } from "@/lib/engine/languages";
import { type Batch, registerStrings, setRoman } from "@/lib/i18n";

// Puts the worker's language table where t() reads it, in the browser and in the render that makes the page's HTML.
// Registering during render is safe: it only replaces the table with itself, and the table doesn't change in a session.
// `roman` is Hindi in Roman letters (Settings' script switch); setting it during render is the same kind of write.
// Left out, as on the first run's page, it leaves the layout's choice as it is.
export function StringsProvider({ lang, table, roman, children }: { lang: LangCode; table: Batch | null; roman?: boolean; children: ReactNode }) {
  if (table) registerStrings(lang, table);
  if (roman !== undefined) setRoman(roman);
  return children;
}
