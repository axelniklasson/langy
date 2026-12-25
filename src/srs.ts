import type { Word } from "./types";

export const MAX_BOX = 5;
/** Days until the next review after a correct answer moves a word into each box. */
const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
const DAY_MS = 86_400_000;

export type Mastery = "new" | "learning" | "familiar" | "mastered";

export const MASTERY_LABEL: Record<Mastery, string> = {
  new: "New",
  learning: "Learning",
  familiar: "Familiar",
  mastered: "Mastered",
};

export function mastery(word: Word): Mastery {
  if (!word.lastReviewed) return "new";
  if (word.box >= MAX_BOX) return "mastered";
  if (word.box >= 3) return "familiar";
  return "learning";
}

export function isDue(word: Word, now: number): boolean {
  return word.due <= now;
}

/** Applies one review. A miss sends the word back to the first box, due immediately. */
export function review(word: Word, correct: boolean, now: number): Word {
  if (!correct) {
    return { ...word, box: 0, due: now, wrong: word.wrong + 1, lastReviewed: now };
  }
  const box = Math.min(MAX_BOX, word.box + 1);
  return {
    ...word,
    box,
    due: now + INTERVAL_DAYS[box] * DAY_MS,
    correct: word.correct + 1,
    lastReviewed: now,
  };
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Chooses which words to study: overdue reviews first (most overdue first), then words
 * never studied, then whatever is coming up soonest.
 */
export function pickSessionWords(words: readonly Word[], count: number, now: number): Word[] {
  const due = words.filter((w) => w.lastReviewed && isDue(w, now)).sort((a, b) => a.due - b.due);
  const fresh = shuffle(words.filter((w) => !w.lastReviewed));
  const later = words.filter((w) => w.lastReviewed && !isDue(w, now)).sort((a, b) => a.due - b.due);
  return [...due, ...fresh, ...later].slice(0, count);
}
