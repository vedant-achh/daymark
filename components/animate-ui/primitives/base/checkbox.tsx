'use client';

import * as React from 'react';
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { type HTMLMotionProps, type SVGMotionProps } from 'motion/react';
import * as m from 'motion/react-m';

import { getStrictContext } from '@/lib/get-strict-context';
import { useControlledState } from '@/hooks/use-controlled-state';

// Animate UI's Base UI checkbox, on @base-ui/react 1.9. Base UI's root is a span with role="checkbox", so it renders
// an `m.span`. The press and hover scales are gone, since the app's checkboxes only show a state. The mark comes in
// with opacity and a small scale, where Animate UI draws its path, so only transform and opacity animate.

type CheckboxContextType = {
  isChecked: boolean | undefined;
  setIsChecked: CheckboxProps['onCheckedChange'];
  isIndeterminate: boolean | undefined;
};

const [CheckboxProvider, useCheckbox] =
  getStrictContext<CheckboxContextType>('CheckboxContext');

type CheckboxProps = Omit<
  React.ComponentProps<typeof CheckboxPrimitive.Root>,
  'render'
> &
  HTMLMotionProps<'span'>;

function Checkbox({
  name,
  checked,
  defaultChecked,
  onCheckedChange,
  indeterminate,
  value,
  nativeButton,
  parent,
  disabled,
  readOnly,
  required,
  inputRef,
  id,
  ...props
}: CheckboxProps): React.JSX.Element {
  const [isChecked, setIsChecked] = useControlledState({
    value: checked,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  });

  return (
    <CheckboxProvider
      value={{ isChecked, setIsChecked, isIndeterminate: indeterminate }}
    >
      <CheckboxPrimitive.Root
        name={name}
        defaultChecked={defaultChecked}
        checked={checked}
        onCheckedChange={setIsChecked}
        indeterminate={indeterminate}
        value={value}
        nativeButton={nativeButton}
        parent={parent}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        inputRef={inputRef}
        id={id}
        render={<m.span data-slot="checkbox" {...props} />}
      />
    </CheckboxProvider>
  );
}

type CheckboxIndicatorProps = SVGMotionProps<SVGSVGElement>;

const mark = {
  on: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } },
  off: { opacity: 0, scale: 0.95, transition: { duration: 0.15, ease: [0.23, 1, 0.32, 1] } },
} as const;

function CheckboxIndicator(props: CheckboxIndicatorProps): React.JSX.Element {
  const { isChecked, isIndeterminate } = useCheckbox();

  return (
    <CheckboxPrimitive.Indicator
      keepMounted
      render={
        <m.svg
          data-slot="checkbox-indicator"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="3.5"
          stroke="currentColor"
          // The first paint, the server's included, shows the mark as it is, so a slow script never leaves a met
          // condition looking empty. Only a change after that animates.
          initial={false}
          animate={isChecked || isIndeterminate ? 'on' : 'off'}
          variants={mark}
          {...props}
        >
          {isIndeterminate ? (
            <line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          )}
        </m.svg>
      }
    ></CheckboxPrimitive.Indicator>
  );
}

export {
  Checkbox,
  CheckboxIndicator,
  useCheckbox,
  type CheckboxProps,
  type CheckboxIndicatorProps,
  type CheckboxContextType,
};
