import { useSyncExternalStore } from "react";

const subscribe = (): (() => void) => () => {};

// False on the server and during hydration, true after it. Anything that depends on the phone's settings (reduced
// motion) waits for this, so the first client render matches the server's HTML.
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
