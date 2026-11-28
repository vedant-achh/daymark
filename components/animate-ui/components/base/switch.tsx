import * as React from 'react';

import {
  Switch as SwitchPrimitive,
  SwitchThumb as SwitchThumbPrimitive,
  SwitchIcon as SwitchIconPrimitive,
  type SwitchProps as SwitchPrimitiveProps,
} from '@/components/animate-ui/primitives/base/switch';
import { cn } from '@/lib/utils';

// Edited from Animate UI: no `pressedWidth`, since the thumb never changes width; no `outline-none` or focus ring, so
// the app's own 2 px focus outline shows; and the icons take the ink-3 token. The switch is 20 by 32 px, under the
// 48 px target, so it sits in a labelled row that is the target (Task 7).
type SwitchProps = SwitchPrimitiveProps & {
  startIcon?: React.ReactElement;
  endIcon?: React.ReactElement;
  thumbIcon?: React.ReactElement;
};

function Switch({
  className,
  startIcon,
  endIcon,
  thumbIcon,
  ...props
}: SwitchProps): React.JSX.Element {
  return (
    <SwitchPrimitive
      className={cn(
        'relative peer flex h-5 w-8 px-px shrink-0 items-center justify-start rounded-full border border-transparent shadow-xs disabled:cursor-not-allowed disabled:opacity-50',
        'data-[checked]:bg-primary data-[unchecked]:bg-input dark:data-[unchecked]:bg-input/80 data-[checked]:justify-end',
        className,
      )}
      {...props}
    >
      <SwitchThumbPrimitive
        className={cn(
          'relative z-10 bg-background dark:data-[unchecked]:bg-foreground dark:data-[checked]:bg-primary-foreground pointer-events-none block size-4 rounded-full ring-0',
        )}
      >
        {thumbIcon && (
          <SwitchIconPrimitive
            position="thumb"
            className="absolute [&_svg]:size-[9px] start-1/2 top-1/2 -translate-1/2 text-ink-3"
          >
            {thumbIcon}
          </SwitchIconPrimitive>
        )}
      </SwitchThumbPrimitive>

      {startIcon && (
        <SwitchIconPrimitive
          position="left"
          className="absolute [&_svg]:size-[9px] start-0.5 top-1/2 -translate-y-1/2 text-ink-3"
        >
          {startIcon}
        </SwitchIconPrimitive>
      )}
      {endIcon && (
        <SwitchIconPrimitive
          position="right"
          className="absolute [&_svg]:size-[9px] end-0.5 top-1/2 -translate-y-1/2 text-ink-3"
        >
          {endIcon}
        </SwitchIconPrimitive>
      )}
    </SwitchPrimitive>
  );
}

export { Switch, type SwitchProps };
