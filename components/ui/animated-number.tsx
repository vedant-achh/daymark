'use client';
import { cn } from '@/lib/utils';
import { type SpringOptions, useReducedMotion, useSpring, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import type * as React from 'react';
import { useEffect, useSyncExternalStore } from 'react';

// Motion Primitives' AnimatedNumber, with the app's changes: it formats in the given locale, renders one `m.span` made
// once, and jumps straight to a new value under reduced motion (MotionConfig doesn't reach useSpring). In the server's
// HTML it starts at its value, so a slow page never shows a figure it doesn't hold and nothing drops back when the
// script loads. Mounted on an open page, as when a screen arrives through the app, it starts at `from` when given.
// While it rolls it shows whole numbers, and it lands on the value exactly.
export type AnimatedNumberProps = {
  value: number;
  locale: string;
  format?: Intl.NumberFormatOptions;
  from?: number;
  className?: string;
  springOptions?: SpringOptions;
};

const subscribe = (): (() => void) => () => {};

export function AnimatedNumber({
  value,
  locale,
  format,
  from,
  className,
  springOptions,
}: AnimatedNumberProps): React.JSX.Element {
  const reduce = useReducedMotion();
  // False on the server and while the page hydrates, true for a number mounted after that.
  const open = useSyncExternalStore(subscribe, () => true, () => false);
  const spring = useSpring(from !== undefined && open && !reduce ? from : value, springOptions);
  // One formatter per render, not one per frame.
  const formatter = new Intl.NumberFormat(locale, format);
  const display = useTransform(spring, (current) =>
    formatter.format(Math.abs(current - value) < 0.5 ? value : Math.round(current))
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
