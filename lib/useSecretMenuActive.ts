import { useSyncExternalStore } from "react";
import { isSecretMenuActive } from "@/lib/secretMenuUtils";

// ── Is the secret menu unlocked right now? ──
// Updates when the code is entered ("secretMenuUnlocked", sent by SecretLock), when access
// ends ("secretMenuExpired"), when another tab changes it, and every 3 s (the 4-hour timer).
const RECHECK_EVERY = 3000;

function subscribe(onChange: () => void) {
  window.addEventListener("secretMenuUnlocked", onChange);
  window.addEventListener("secretMenuExpired", onChange);
  window.addEventListener("storage", onChange);
  const interval = setInterval(onChange, RECHECK_EVERY);
  return () => {
    window.removeEventListener("secretMenuUnlocked", onChange);
    window.removeEventListener("secretMenuExpired", onChange);
    window.removeEventListener("storage", onChange);
    clearInterval(interval);
  };
}

export function useSecretMenuActive(): boolean {
  return useSyncExternalStore(subscribe, isSecretMenuActive, () => false);
}
