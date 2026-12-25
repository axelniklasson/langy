import type { Verdict } from "./types";

const PUNCTUATION = /[.,!?¿¡;:'"“”‘’()[\]{}…·。，！？、；：「」『』（）]/g;
const COMBINING_MARKS = /[\u0300-\u036f]/g;

/** Case, punctuation and whitespace are never significant. */
export function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(PUNCTUATION, " ").replace(/\s+/g, " ").trim();
}

/**
 * Drops accents, tone marks, tone numbers and spaces, so "nǐ hǎo", "ni3 hao3" and
 * "nihao" all compare equal.
 */
export function loosen(text: string): string {
  return normalize(text).normalize("NFD").replace(COMBINING_MARKS, "").replace(/[\d\s-]/g, "");
}

/**
 * Expands a glossary field into every form that should be accepted. "bil / fordon" gives
 * both words, and "hund (djur)" also accepts plain "hund".
 */
export function alternatives(field: string): string[] {
  const out = new Set<string>();
  const withoutParens = field.replace(/[(（][^)）]*[)）]/g, " ");
  for (const variant of [field, withoutParens]) {
    // The whole field counts too, so a phrase containing a comma can be typed in full.
    out.add(normalize(variant));
    for (const part of variant.split(/[/;,，；、]/)) out.add(normalize(part));
  }
  out.delete("");
  return [...out];
}

export function levenshtein(a: string, b: string): number {
  const s = [...a];
  const t = [...b];
  let prev = t.map((_, i) => i);
  prev.push(t.length);
  for (let i = 1; i <= s.length; i++) {
    const row = [i];
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = row;
  }
  return prev[t.length];
}

function allowedTypos(length: number): number {
  if (length >= 10) return 2;
  if (length >= 5) return 1;
  return 0;
}

export interface CheckResult {
  verdict: Verdict;
  /** The accepted form the answer was matched against, for "almost" feedback. */
  matched?: string;
}

/**
 * Grades a typed answer against the accepted fields. Exact matches are correct; answers
 * that differ only by accents, tone marks or a small typo are accepted as "almost".
 */
export function checkAnswer(given: string, acceptedFields: string[]): CheckResult {
  const answer = normalize(given);
  if (!answer) return { verdict: "wrong" };
  const accepted = acceptedFields.flatMap(alternatives);

  if (accepted.includes(answer)) return { verdict: "correct" };

  const looseAnswer = loosen(answer);
  if (looseAnswer) {
    const loose = accepted.find((a) => loosen(a) === looseAnswer);
    if (loose) return { verdict: "almost", matched: loose };
  }

  const typo = accepted.find((a) => {
    const budget = allowedTypos([...a].length);
    return budget > 0 && levenshtein(answer, a) <= budget;
  });
  if (typo) return { verdict: "almost", matched: typo };

  return { verdict: "wrong" };
}
