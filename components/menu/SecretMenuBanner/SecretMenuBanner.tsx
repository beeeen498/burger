"use client";

import { useSecretMenuActive } from "@/lib/useSecretMenuActive";
import Link from "next/link";
import styles from "./SecretMenuBanner.module.scss";

export default function SecretMenuBanner() {
  const show = useSecretMenuActive();

  if (!show) return null;

  return (
    <Link href="/secret-menu" className={styles.banner}>
      <span className={styles.lock}>🔓</span>
      <span className={styles.text}>You have access to the Secret Menu</span>
      <span className={styles.arrow}>→</span>
    </Link>
  );
}