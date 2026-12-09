import { useSyncExternalStore } from "react";

// ── true once the page runs in the browser (false during the server render) ──
// For things that only exist in the browser (portals, localStorage).
const subscribe = () => () => {};

export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
