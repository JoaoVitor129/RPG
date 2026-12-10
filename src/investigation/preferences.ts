import { useEffect, useState } from "react";

const prefix = "ultima-colheita.";
export function usePreference<T>(
  key: string,
  initial: T,
  parse: (value: unknown) => T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(prefix + key);
      return stored === null ? initial : parse(JSON.parse(stored));
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    } catch {
      // The session can still run when storage is unavailable.
    }
  }, [key, value]);
  return [value, setValue] as const;
}
