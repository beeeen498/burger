"use client";

import { useEffect, useState } from "react";
import { ACCESS_DURATION } from "@/lib/secretMenuUtils";

import styles from "./CountdownTimer.module.scss";

// ── localStorage key ──────────────────────────────────
const LS_UNLOCK_TIME = "secretMenu_unlockedAt";

// ── Props ─────────────────────────────────────────────
interface CountdownTimerProps {
  onExpire?: () => void;
}

export default function CountdownTimer({ onExpire }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    // ── Read unlock timestamp (none = already expired) ──
    const unlockedAt = localStorage.getItem(LS_UNLOCK_TIME);
    const expiresAt = unlockedAt ? new Date(unlockedAt).getTime() + ACCESS_DURATION : 0;

    let intervalId: NodeJS.Timeout | null = null;

    const tick = () => {
      const remaining = expiresAt - Date.now();

      if (remaining <= 0) {
        setTimeLeft(0);
        setExpired(true);
        onExpire?.();
        if (intervalId) clearInterval(intervalId);
        return;
      }

      setTimeLeft(remaining);
    };

    // First tick right after this effect (not inside it), then every second
    const firstTick = setTimeout(tick, 0);
    intervalId = setInterval(tick, 1000);

    return () => {
      clearTimeout(firstTick);
      if (intervalId) clearInterval(intervalId);
    };
  }, [onExpire]);

  // ── Format milliseconds to HH:MM:SS ────────────────
  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
      String(hours).padStart(2, "0"),
      String(minutes).padStart(2, "0"),
      String(seconds).padStart(2, "0"),
    ].join(":");
  };

  // ── Expired state — hidden, page handles the message ──
  if (expired) return null;

  // ── Loading state ──
  if (timeLeft === null) return null;

  return (
    <div className={styles.timer}>
      <span className={styles.label}>Access expires in</span>
      <span className={styles.countdown}>{formatTime(timeLeft)}</span>
    </div>
  );
}
