"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import styles from "../search.module.css";

const DEBOUNCE_MS = 300;

/**
 * Client input that mirrors the `q` URL param. Navigation is debounced and
 * wrapped in a transition so the server component can fetch in the background
 * while the input stays responsive. The actual data read happens on the server.
 */
export function SearchInput() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const [value, setValue] = useState(urlQuery);
  const [isPending, startTransition] = useTransition();
  const lastPushedRef = useRef(urlQuery);
  const searchParamsRef = useRef(searchParams);

  // Keep the latest params around without restarting the debounce timer when
  // a filter link changes the URL.
  useEffect(() => {
    searchParamsRef.current = searchParams;
  }, [searchParams]);

  // Sync from browser back/forward without clobbering in-flight typing.
  useEffect(() => {
    if (urlQuery !== lastPushedRef.current) {
      lastPushedRef.current = urlQuery;
      setValue(urlQuery);
    }
  }, [urlQuery]);

  useEffect(() => {
    const next = value.trim();
    if (next === lastPushedRef.current) return;

    const timer = setTimeout(() => {
      lastPushedRef.current = next;

      const params = new URLSearchParams(searchParamsRef.current.toString());
      if (next) {
        params.set("q", next);
      } else {
        params.delete("q");
      }

      const search = params.toString();
      startTransition(() => {
        router.replace(search ? `${pathname}?${search}` : pathname, {
          scroll: false,
        });
      });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [value, pathname, router, startTransition]);

  return (
    <div>
      <div className={styles.searchBox}>
        <label htmlFor="search-q" className={styles.srOnly}>
          Search
        </label>
        <input
          id="search-q"
          type="search"
          name="q"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setValue("");
          }}
          placeholder="Search collections, categories, and products…"
          autoComplete="off"
          autoFocus
          aria-busy={isPending}
          aria-describedby="search-hint"
          className={styles.input}
        />
        {value ? (
          <button
            type="button"
            className={styles.clear}
            onClick={() => setValue("")}
            aria-label="Clear search"
          >
            &times;
          </button>
        ) : null}
        {isPending ? (
          <span className={styles.spinner} aria-hidden="true" />
        ) : null}
      </div>
      <p id="search-hint" className={styles.hint}>
        Type at least 3 characters. Results update as you type.
      </p>
    </div>
  );
}
