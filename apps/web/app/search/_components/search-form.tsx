"use client";

import Form from "next/form";
import { useId, useRef } from "react";
import { useSearchQuery } from "../_hooks/use-search-query";
import { SearchField } from "./search-field";
import { SearchHint } from "./search-hint";

/**
 * Search form composition root.
 *
 * URL/state logic is delegated to `useSearchQuery`; the input and hint are
 * independent presentational pieces. This component only wires them together
 * and provides the native GET form used for submit/no-JS behaviour.
 */
export function SearchForm() {
  const { value, activeType, isPending, setValue, clear } = useSearchQuery();
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const clearAndFocus = () => {
    clear();
    inputRef.current?.focus();
  };

  return (
    <Form
      action="/search"
      replace
      scroll={false}
      role="search"
      aria-label="Search the catalog"
    >
      {activeType ? (
        <input type="hidden" name="type" value={activeType} />
      ) : null}

      <SearchField
        id={inputId}
        hintId={hintId}
        value={value}
        isPending={isPending}
        inputRef={inputRef}
        onChange={setValue}
        onClear={clearAndFocus}
      />

      <SearchHint id={hintId} value={value} />
    </Form>
  );
}
