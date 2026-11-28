'use client';
import { NUMBER_SPRING, numberText, towards, type NumberUnit } from '@/lib/animated-number';
import { cn } from '@/lib/utils';
import { useMotionValue, useMotionValueEvent, useReducedMotionConfig, useSpring, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { type JSX, useEffect, useMemo } from 'react';

// motion-primitives' animated-number, edited: `unit` says what the number is, so money (paise) prints every frame
// through rupees() and a count through Intl.NumberFormat in the worker's locale, which gets Indian grouping (1,25,000)
// right; it always rolls on NUMBER_SPRING and prints each frame through towards(), so the published `springOptions`
// prop is gone; it jumps straight to a new value under reduced motion; and it is an `m.span` under the app's LazyMotion. The
// published `as` prop is gone too, since it built a new component on every render.
export type AnimatedNumberProps = {
  value: number;
  unit: NumberUnit; // a literal, so a server component can pass it
  locale: string; // LOCALE[screenLang(worker.lang)]; money ignores it, as rupees() does
  className?: string;
};

export function AnimatedNumber({ value, unit, locale, className }: AnimatedNumberProps): JSX.Element {
  const text = useMemo(() => numberText(unit, locale), [unit, locale]);
  const reduce = useReducedMotionConfig();

  const spring = useSpring(value, NUMBER_SPRING);
  // The number on screen. Each frame goes through towards(), so a value that changes mid-roll never shows a number
  // past its target or moving away from it.
  const shown = useMotionValue(value);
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
