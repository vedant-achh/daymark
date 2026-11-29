import type * as React from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import type { Lang } from "@/lib/engine/types";
import { LOCALE, screenLang } from "@/lib/i18n";

// Figures that roll to a new value. Money reads as rupees() writes it: Indian grouping, and paise only when there are
// some. A count also rolls up from 0 when its screen arrives through the app.
export function Money({ paise, className }: { paise: number; className?: string }): React.JSX.Element {
  return <AnimatedNumber value={paise} unit="paise" locale="en-IN" className={className} />;
}

export function Count({ value, lang, className }: { value: number; lang: Lang; className?: string }): React.JSX.Element {
  return <AnimatedNumber value={value} unit="count" from={0} locale={LOCALE[screenLang(lang)]} className={className} />;
}
