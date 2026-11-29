'use client';
import { NUMBER_SPRING, numberText, towards, type NumberUnit } from '@/lib/animated-number';
import { cn } from '@/lib/utils';
import { useMotionValue, useMotionValueEvent, useReducedMotionConfig, useSpring, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { type JSX, useEffect, useMemo, useSyncExternalStore } from 'react';

// motion-primitives' animated-number, edited: `unit` says what the number is, so money (paise) prints every frame
// through rupees() and a count through Intl.NumberFormat in the worker's locale, which gets Indian grouping (1,25,000)
// right; it always rolls on NUMBER_SPRING and prints each frame through towards(), so the published `springOptions`
// prop is gone; it jumps straight to a new value under reduced motion; and it is an `m.span` under the app's LazyMotion. The
// published `as` prop is gone too, since it built a new component on every render.
// `from` is one addition: a number mounted on an already open page, as when a screen arrives through the app, starts
// there and rolls to `value`. In the server's HTML, while the page hydrates and under reduced motion it paints `value`,
// so a slow page never shows a figure it doesn't hold and nothing drops back when the script loads.
export type AnimatedNumberProps = {
  value: number;
  unit: NumberUnit; // a literal, so a server component can pass it
  locale: string; // LOCALE[screenLang(worker.lang)]; money ignores it, as rupees() does
  from?: number;
  className?: string;
};

const subscribe = (): (() => void) => () => {};

export function AnimatedNumber({ value, unit, locale, from, className }: AnimatedNumberProps): JSX.Element {
  const text = useMemo(() => numberText(unit, locale), [unit, locale]);
  const reduce = useReducedMotionConfig();
  // False on the server and while the page hydrates, true for a number mounted after that.
  const open = useSyncExternalStore(subscribe, () => true, () => false);
  const start = from !== undefined && open && !reduce ? from : value;

  const spring = useSpring(start, NUMBER_SPRING);
  // The number on screen. Each frame goes through towards(), so a value that changes mid-roll never shows a number
  // past its target or moving away from it.
  const shown = useMotionValue(start);
  useMotionValueEvent(spring, 'change', (frame) => shown.set(towards(shown.get(), value, frame)));
  const display = useTransform(shown, text);

  useEffect(() => {
    if (reduce) spring.jump(value);
    else spring.set(value);
  }, [spring, value, reduce]);

  return (
    <m.span className={cn('tabular-nums', className)}>
      {display}
    </m.span>
  );
}
