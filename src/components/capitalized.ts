import type { ChangeEvent } from "react";
import { capitalize } from "../i18n";

/**
 * Change handler for word fields: the first letter becomes a capital, and the
 * caret stays put when that rewrites what was typed.
 */
export function capitalized(set: (value: string) => void) {
  return (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const value = capitalize(input.value);
    const caret = input.selectionStart;
    set(value);
    if (value !== input.value) requestAnimationFrame(() => input.setSelectionRange(caret, caret));
  };
}

export function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
