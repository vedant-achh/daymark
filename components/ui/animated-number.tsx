'use client';
import { cn } from '@/lib/utils';
import { type SpringOptions, useReducedMotionConfig, useSpring, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect, useMemo } from 'react';

// motion-primitives' animated-number, edited: it formats with Intl.NumberFormat in the worker's locale, so Indian
// grouping (1,25,000) comes out right; it jumps straight to a new value under reduced motion; and it is an `m.span`
// under the app's LazyMotion. The published `as` prop is gone, since it built a new component on every render.
export type AnimatedNumberProps = {
  value: number;
  locale: string; // LOCALE[screenLang(worker.lang)]
  className?: string;
  springOptions?: SpringOptions;
};

export function AnimatedNumber({
  value,
  locale,
  className,
  springOptions,
}: AnimatedNumberProps) {
  const format = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const reduce = useReducedMotionConfig();

  const spring = useSpring(value, springOptions);
  const display = useTransform(spring, (current) =>
    format.format(Math.round(current))
  );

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
