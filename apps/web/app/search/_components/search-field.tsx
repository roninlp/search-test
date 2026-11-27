"use client";

import type { RefObject } from "react";
import { MAX_QUERY_LENGTH } from "../../../lib/search";
import styles from "../search.module.css";

interface SearchFieldProps {
  id: string;
  hintId: string;
  value: string;
  isPending: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (value: string) => void;
  onClear: () => void;
}

/**
 * The input and its overlay controls. Purely presentational: state lives in
 * `useSearchQuery`, and the form owns submission.
 */
export function SearchField({
  id,
  hintId,
  value,
  isPending,
  inputRef,
  onChange,
  onClear,
}: SearchFieldProps) {
  return (
    <div className={styles.searchBox}>
      <label htmlFor={id} className={styles.srOnly}>
        Search
      </label>

      <input
        ref={inputRef}
        id={id}
        type="search"
        name="q"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClear();
        }}
        placeholder="Search collections, categories, and products…"
        autoComplete="off"
        enterKeyHint="search"
        maxLength={MAX_QUERY_LENGTH}
        aria-busy={isPending}
        aria-describedby={hintId}
        className={styles.input}
      />

      {value ? <SearchClearButton onClick={onClear} /> : null}
      {isPending ? <SearchPendingIndicator /> : null}
    </div>
  );
}

function SearchClearButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.clear}
      onClick={onClick}
      aria-label="Clear search"
    >
      &times;
    </button>
  );
}

function SearchPendingIndicator() {
  return <span className={styles.spinner} aria-hidden="true" />;
}
