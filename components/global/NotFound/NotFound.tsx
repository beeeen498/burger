// ----- 404 page -----
// Has the normal main header, so navigation works and the sticky header knows when to slide in.

import Link from "next/link";
import Header from "@/components/global/Header/Header";
import styles from "./NotFound.module.scss";

export default function NotFound() {
  return (
    <div className={styles.notFoundPage}>
      <div className={styles.headerWrap}>
        <Header />
      </div>

      <div className={styles.content}>
        <div className={styles.card}>
          <h1>404</h1>
          <p>This page got smashed. Nothing to see here.</p>
          <Link href="/menu" className={styles.menuLink}>
            Browse Menu 🍔
          </Link>
        </div>
      </div>
    </div>
  );
}
