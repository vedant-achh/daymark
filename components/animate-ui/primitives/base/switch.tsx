'use client';

import * as React from 'react';
// Edited from Animate UI: Base UI under its current package name, which this app already has, and `m` in place of
// `motion` for the app's LazyMotion. The press state is gone, since all it did was animate the thumb's width, and so
// are the two `whileTap` labels no variant defined. An icon fades in and out rather than growing from nothing.
import { Switch as SwitchPrimitives } from '@base-ui/react/switch';
import { type HTMLMotionProps } from 'motion/react';
import * as m from 'motion/react-m';

import { getStrictContext } from '@/lib/get-strict-context';
import { useControlledState } from '@/hooks/use-controlled-state';

type SwitchContextType = {
  isChecked: boolean | undefined;
  setIsChecked: SwitchProps['onCheckedChange'];
};

const [SwitchProvider, useSwitch] =
  getStrictContext<SwitchContextType>('SwitchContext');

type SwitchProps = Omit<
  React.ComponentProps<typeof SwitchPrimitives.Root>,
  'render'
> &
  HTMLMotionProps<'button'>;

function Switch({
  name,
  defaultChecked,
  checked,
  onCheckedChange,
  nativeButton = true, // it renders a <button>, and Base UI 1.9's Switch assumes a span unless told
  disabled,
  readOnly,
  required,
  inputRef,
  id,
  ...props
}: SwitchProps): React.JSX.Element {
  const [isChecked, setIsChecked] = useControlledState({
    value: checked,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  });

  return (
    <SwitchProvider value={{ isChecked, setIsChecked }}>
      <SwitchPrimitives.Root
        name={name}
        defaultChecked={defaultChecked}
        checked={checked}
        onCheckedChange={setIsChecked}
        nativeButton={nativeButton}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        inputRef={inputRef}
        id={id}
        render={<m.button data-slot="switch" initial={false} {...props} />}
      />
    </SwitchProvider>
  );
}

type SwitchThumbProps = Omit<
  React.ComponentProps<typeof SwitchPrimitives.Thumb>,
  'render'
> &
  HTMLMotionProps<'div'>;

// The thumb slides with a layout animation, which motion runs as a transform.
function SwitchThumb({
  transition = { type: 'spring', stiffness: 300, damping: 25 },
  ...props
}: SwitchThumbProps): React.JSX.Element {
  return (
    <SwitchPrimitives.Thumb
      render={
        <m.div
          data-slot="switch-thumb"
          layout
          transition={transition}
          {...props}
        />
      }
    />
  );
}

type SwitchIconPosition = 'left' | 'right' | 'thumb';

type SwitchIconProps = HTMLMotionProps<'div'> & {
  position: SwitchIconPosition;
};

function SwitchIcon({
  position,
  transition = { type: 'spring', bounce: 0 },
  ...props
}: SwitchIconProps): React.JSX.Element {
  const { isChecked } = useSwitch();

  const isShown = React.useMemo(() => {
    if (position === 'right') return !isChecked;
    if (position === 'left') return isChecked;
    if (position === 'thumb') return true;
    return false;
  }, [position, isChecked]);

  // initial={false}: the first render, the server HTML included, already has the icon's opacity, so only the current
  // icon shows before motion loads.
  return (
    <m.div
      data-slot={`switch-${position}-icon`}
      initial={false}
      animate={{ opacity: isShown ? 1 : 0 }}
      transition={transition}
      {...props}
    />
  );
}

export {
  Switch,
  SwitchThumb,
  SwitchIcon,
  useSwitch,
  type SwitchProps,
  type SwitchThumbProps,
  type SwitchIconProps,
  type SwitchIconPosition,
  type SwitchContextType,
};
