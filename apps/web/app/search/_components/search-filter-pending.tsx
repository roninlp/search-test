"use client";

import { useLinkStatus } from "next/link";
import styles from "../search.module.css";

/**
 * Fixed-size dot toggled by `useLinkStatus` so filter navigation gives
 * immediate feedback when the URL-specific results still have to stream in.
 * Always rendered to avoid layout shift.
 */
export function SearchFilterPending() {
  const { pending } = useLinkStatus();

  return (
    <span
      className={
        pending
          ? `${styles.filterPending} ${styles.filterPendingActive}`
          : styles.filterPending
      }
      aria-hidden="true"
    />
  );
}
