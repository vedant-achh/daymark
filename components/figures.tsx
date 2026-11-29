import type * as React from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import type { Lang } from "@/lib/engine/types";
import { LOCALE, screenLang } from "@/lib/i18n";

// Figures that roll to a new value, on a spring with no bounce, so one never runs past what is owed or counted. Money
// reads as rupees() writes it: Indian grouping, and paise only when there are some. A count also rolls up from 0 when
// its screen arrives through the app.
const SPRING = { bounce: 0, visualDuration: 0.28 };
const MONEY = {
  style: "currency", currency: "INR", minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger",
} satisfies Intl.NumberFormatOptions;

export function Money({ paise, className }: { paise: number; className?: string }): React.JSX.Element {
  return <AnimatedNumber value={paise / 100} locale="en-IN" format={MONEY} springOptions={SPRING} className={className} />;
}

export function Count({ value, lang, className }: { value: number; lang: Lang; className?: string }): React.JSX.Element {
  return <AnimatedNumber value={value} from={0} locale={LOCALE[screenLang(lang)]} springOptions={SPRING} className={className} />;
}
