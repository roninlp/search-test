"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { isEntityType, type EntityType } from "../../../lib/search";

const DEBOUNCE_MS = 300;

interface SearchQueryState {
  /** Local input value, immediately responsive to typing. */
  value: string;
  /** Validated `type` from the URL, used to preserve the filter on submit. */
  activeType?: EntityType;
  /** True while the debounced navigation is in flight. */
  isPending: boolean;
  setValue: (value: string) => void;
  clear: () => void;
}

/**
 * Headless search-query state: mirrors `q` into the URL after a debounce and
 * keeps the input in sync with back/forward navigation.
 *
 * Deliberately knows nothing about markup, so the form can stay a small
 * composition of presentational pieces.
 */
export function useSearchQuery(): SearchQueryState {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";
  const rawType = searchParams.get("type");
  const activeType = isEntityType(rawType) ? rawType : undefined;

  const [value, setValue] = useState(urlQuery);
  const [isPending, startTransition] = useTransition();
  const lastPushedQuery = useRef(urlQuery);

  // Sync from browser back/forward (or an external URL change) without
  // clobbering what the user is typing while a navigation is in flight.
  useEffect(() => {
    if (isPending) return;
    if (urlQuery === lastPushedQuery.current) return;

    lastPushedQuery.current = urlQuery;
    setValue(urlQuery);
  }, [urlQuery, isPending]);

  useEffect(() => {
    const next = value.trim();
    if (next === lastPushedQuery.current) return;

    const timer = setTimeout(() => {
      lastPushedQuery.current = next;

      const params = new URLSearchParams(searchParams.toString());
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
  }, [value, pathname, router, searchParams, startTransition]);

  return {
    value,
    activeType,
    isPending,
    setValue,
    clear: () => setValue(""),
  };
}
