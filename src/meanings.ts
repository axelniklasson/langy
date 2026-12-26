import { alternatives, normalize } from "./answers";
import type { Word } from "./types";

type Meant = Pick<Word, "source" | "otherMeanings">;

/** Everything a word means in the source language, the main meaning first. */
export function meaningsOf(word: Meant): string[] {
  return [word.source, ...(word.otherMeanings ?? [])];
}

/** All meanings on one line, for prompts and lists. */
export function meaningText(word: Meant): string {
  return meaningsOf(word).join(", ");
}

/** A semicolon between meanings is shorthand for typing them one by one. */
export function splitMeanings(text: string): string[] {
  return text.split(/[;；]/);
}

/** Trims a list of typed meanings and drops the empty and repeated ones. */
export function cleanMeanings(typed: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const meaning of typed.flatMap(splitMeanings).map((text) => text.trim())) {
    const key = normalize(meaning);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(meaning);
  }
  return out;
}

/** Every form of every meaning that counts as the same answer. */
export function meaningKeys(word: Meant): string[] {
  return meaningsOf(word).flatMap(alternatives);
}

/** Whether two words can be translated the same way, which makes one a bad wrong answer for the other. */
export function sharesMeaning(a: Meant, b: Meant): boolean {
  const keys = new Set(meaningKeys(a));
  return meaningKeys(b).some((key) => keys.has(key));
}
