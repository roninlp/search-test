import { MIN_QUERY_LENGTH } from "../../../lib/search";
import styles from "../search.module.css";

interface SearchHintProps {
  id: string;
  value: string;
}

/** Small helper text below the field; derives its copy from the input value. */
export function SearchHint({ id, value }: SearchHintProps) {
  const length = value.trim().length;

  return (
    <p id={id} className={styles.hint}>
      {length > 0 && length < MIN_QUERY_LENGTH
        ? `Keep typing — enter at least ${MIN_QUERY_LENGTH} characters.`
        : "Results update as you type."}
    </p>
  );
}
