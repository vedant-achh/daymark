import * as React from 'react';

interface CommonControlledStateProps<T> {
  value?: T;
  defaultValue?: T;
}

// Edited from Animate UI: a controlled value is read straight from props rather than copied into state by an effect,
// which the React Compiler's lint refuses and which showed the old value for a render. The state is `T | undefined`,
// since a caller may give neither prop.
export function useControlledState<T, Rest extends unknown[] = []>(
  props: CommonControlledStateProps<T> & {
    onChange?: (value: T, ...args: Rest) => void;
  },
): readonly [T | undefined, (next: T, ...args: Rest) => void] {
  const { value, defaultValue, onChange } = props;

  const [internalState, setInternalState] = React.useState<T | undefined>(
    value !== undefined ? value : defaultValue,
  );
  const state = value !== undefined ? value : internalState;

  const setState = React.useCallback(
    (next: T, ...args: Rest) => {
      setInternalState(next);
      onChange?.(next, ...args);
    },
    [onChange],
  );

  return [state, setState] as const;
}
