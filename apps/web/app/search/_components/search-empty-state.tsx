import type { ReactNode } from "react";
import styles from "../search.module.css";

interface SearchEmptyStateProps {
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
  tone?: "neutral" | "error";
}

/**
 * Reusable placeholder for "not enough input", "no matches", and "search
 * failed". Keeps the results area visually consistent without coupling the
 * copy to the data layer.
 */
export function SearchEmptyState({
  title,
  description,
  action,
  tone = "neutral",
}: SearchEmptyStateProps) {
  return (
    <div
      className={
        tone === "error" ? `${styles.empty} ${styles.emptyError}` : styles.empty
      }
      role={tone === "error" ? "alert" : undefined}
    >
      <h2 className={styles.emptyTitle}>{title}</h2>
      <p className={styles.emptyDescription}>{description}</p>
      {action ? <div className={styles.emptyAction}>{action}</div> : null}
    </div>
  );
}
