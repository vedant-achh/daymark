import type * as React from 'react';

import {
  Checkbox as CheckboxPrimitive,
  CheckboxIndicator as CheckboxIndicatorPrimitive,
  type CheckboxProps as CheckboxPrimitiveProps,
} from '@/components/animate-ui/primitives/base/checkbox';
import { cn } from '@/lib/utils';

// Animate UI's styled checkbox in the app's colours, at one size: a met condition is a filled signal box with a tick,
// an unknown one a dash, and an unmet one an empty box. The colour changes at once; only the mark animates.
type CheckboxProps = CheckboxPrimitiveProps & {
  children?: React.ReactNode;
};

function Checkbox({ className, children, ...props }: CheckboxProps): React.JSX.Element {
  return (
    <CheckboxPrimitive
      className={cn(
        'peer flex size-6 shrink-0 items-center justify-center rounded-[7px] border-2 border-ink-3 bg-surface text-on-signal outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[checked]:border-signal data-[checked]:bg-signal data-[indeterminate]:bg-sunken data-[indeterminate]:text-ink-2',
        className,
      )}
      {...props}
    >
      {children}
      <CheckboxIndicatorPrimitive className="size-4" />
    </CheckboxPrimitive>
  );
}

export { Checkbox, type CheckboxProps };
