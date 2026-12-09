"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { usePathname } from "next/navigation";
import { useLoadingStore } from "@/store/useLoadingStore";
import styles from "./LoadingScreen.module.scss";

// ---------- config ----------
const MIN_DISPLAY_TIME = 1500;
const MIN_NAV_TIME = 600;
const DOT_INTERVAL = 400;
// ── Never show the loader longer than this, whatever is stuck (review item #3) ──
const MAX_WAIT = 8000;

export default function LoadingScreen() {
  const [visible, setVisible] = useState(true);

  const pathname = usePathname();
  const isPageReady = useLoadingStore((state) => state.isPageReady);

  // ── tracks whether first load has completed ──
  const [firstLoadDone, setFirstLoadDone] = useState(false);
  // Effects read the latest value without re-running when it changes
  const isFirstLoadDone = useEffectEvent(() => firstLoadDone);

  // ---------- first load: hide after min time ----------
  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setFirstLoadDone(true);
    }, MIN_DISPLAY_TIME);

    return () => clearTimeout(timer);
  }, []);

  // ---------- route changes: show loading, then hide ----------
  useEffect(() => {
    if (!isFirstLoadDone()) return;

    // ── Scroll to top on every route change ──
    window.scrollTo(0, 0);

    // (The loader was already shown while drawing: see "catch route change" below)

    // ── Only hide after min time AND page is ready ──
    const timer = setTimeout(() => {
      if (useLoadingStore.getState().isPageReady) {
        setVisible(false);
      }
    }, MIN_NAV_TIME);

    return () => clearTimeout(timer);
  }, [pathname]);

  // These two are adjusted while drawing (React's pattern for "state follows a changing
  // value"): no extra render, and no frame of the new page before the loader shows.

  // ---------- page ready after nav min time ----------
  const [prevIsPageReady, setPrevIsPageReady] = useState(isPageReady);
  if (isPageReady !== prevIsPageReady) {
    setPrevIsPageReady(isPageReady);
    if (firstLoadDone && isPageReady) {
      setVisible(false);
    }
  }

  // ---------- catch route change immediately (no flash) ----------
  // The path is always tracked, also during the first load: a redirect in the first
  // 1.5 s (e.g. /secret-menu → /menu) used to be "seen" later and show the loader forever.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (firstLoadDone && !visible) {
      setVisible(true);
    }
  }

  // ---------- safety net: hide after MAX_WAIT, even if the page never says it's ready ----------
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(false), MAX_WAIT);
    return () => clearTimeout(timer);
  }, [visible]);

  // ---------- block scroll while visible ----------
  useEffect(() => {
    document.body.style.overflow = visible ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className={styles.loadingScreen} data-testid="loading-screen">
      <div className={styles.burgerWrapper}>
        <div className={styles.ring} />
        <svg
          className={styles.burger}
          viewBox="0 0 200 160"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g className={styles.topBun}>
            <path
              d="M 30 60 Q 30 20 100 20 Q 170 20 170 60 Z"
              fill="var(--white)"
              stroke="var(--black)"
              strokeWidth="5"
              strokeLinejoin="round"
            />
          </g>
          <g className={styles.patty}>
            <rect
              x="30"
              y="66"
              width="140"
              height="22"
              rx="10"
              fill="var(--white)"
              stroke="var(--black)"
              strokeWidth="5"
            />
          </g>
          <g className={styles.bottomBun}>
            <path
              d="M 30 94 Q 30 132 100 132 Q 170 132 170 94 Z"
              fill="var(--white)"
              stroke="var(--black)"
              strokeWidth="5"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>

      <p className={styles.text}>
        Heating up the grill
        <span className={styles.dots} />
      </p>
    </div>
  );
}
