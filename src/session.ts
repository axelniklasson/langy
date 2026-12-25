import { mastery, pickSessionWords, shuffle } from "./srs";
import type { ExerciseMode, Word } from "./types";

export type ItemKind =
  | "type-target" // see the meaning, type the word
  | "type-source" // see the word, type the meaning
  | "listen-type" // hear the word, type the meaning
  | "dictation" // hear the word, type the word
  | "choice-target" // see the meaning, pick the word
  | "choice-source" // see the word, pick the meaning
  | "listen-choice" // hear the word, pick the meaning
  | "flashcard"
  | "speak";

export interface SessionItem {
  key: string;
  word: Word;
  kind: ItemKind;
  /** 0 for the first time a word is asked; higher when it comes back after a miss. */
  attempt: number;
}

export interface ModeInfo {
  mode: ExerciseMode;
  title: string;
  blurb: string;
  emoji: string;
  minWords: number;
  needsAudio?: boolean;
}

export const MODES: ModeInfo[] = [
  { mode: "lesson", title: "Daily lesson", blurb: "A smart mix that starts with what is due for review.", emoji: "🎯", minWords: 1 },
  { mode: "typing", title: "Type it", blurb: "Translate by typing, in both directions.", emoji: "⌨️", minWords: 1 },
  { mode: "listening", title: "Listen", blurb: "Hear the word, then write it or pick what it means.", emoji: "🎧", minWords: 1, needsAudio: true },
  { mode: "choice", title: "Multiple choice", blurb: "Pick the right translation from the options.", emoji: "🔤", minWords: 3 },
  { mode: "match", title: "Match pairs", blurb: "Tap the two halves that belong together.", emoji: "🧩", minWords: 3 },
  { mode: "flashcards", title: "Flashcards", blurb: "Flip the card and grade yourself honestly.", emoji: "🃏", minWords: 1 },
  { mode: "speak", title: "Say it", blurb: "Record yourself and compare with the sample.", emoji: "🎙️", minWords: 1 },
  { mode: "speed", title: "Speed round", blurb: "60 seconds: is each pair right or wrong?", emoji: "⚡", minWords: 4 },
];

export const XP_PER_ANSWER = 1;
export const XP_SESSION_BONUS = 5;
/** How many times a missed word comes back within the same session. */
export const MAX_RETRIES = 2;

type Playable = (word: Word) => boolean;

function candidates(mode: ExerciseMode, words: Word[], playable: Playable): Word[] {
  return mode === "listening" ? words.filter(playable) : words;
}

/** Explains why a mode cannot start yet, or returns undefined when it can. */
export function unavailableReason(info: ModeInfo, words: Word[], playable: Playable): string | undefined {
  const usable = candidates(info.mode, words, playable);
  if (info.needsAudio && usable.length === 0 && words.length > 0) return "Add a recording to a word first";
  if (usable.length < info.minWords) {
    return info.minWords === 1 ? "Add a word first" : `Needs at least ${info.minWords} words`;
  }
  return undefined;
}

function pick<T>(options: T[]): T {
  return options[Math.floor(Math.random() * options.length)];
}

function lessonKind(word: Word, canChoose: boolean, canPlay: boolean): ItemKind {
  const level = mastery(word);
  if (level === "new") return canChoose ? pick<ItemKind>(["choice-source", "choice-target"]) : "flashcard";
  if (level === "learning") {
    const options: ItemKind[] = ["type-source", "type-target"];
    if (canChoose) options.push("choice-target", "choice-source");
    if (canChoose && canPlay) options.push("listen-choice");
    return pick(options);
  }
  const options: ItemKind[] = ["type-target", "type-target", "type-source"];
  if (canPlay) options.push("listen-type", "dictation");
  return pick(options);
}

function kindFor(mode: ExerciseMode, word: Word, canChoose: boolean, canPlay: boolean): ItemKind {
  switch (mode) {
    case "typing":
      return pick<ItemKind>(["type-target", "type-target", "type-source"]);
    case "listening":
      return pick<ItemKind>(canChoose ? ["listen-choice", "listen-type", "dictation"] : ["listen-type", "dictation"]);
    case "choice":
      return pick<ItemKind>(["choice-target", "choice-source"]);
    case "flashcards":
      return "flashcard";
    case "speak":
      return "speak";
    default:
      return lessonKind(word, canChoose, canPlay);
  }
}

export interface QueueOptions {
  length: number;
  now: number;
  playable: Playable;
}

/** Words to study in this session, most urgent first. */
export function sessionWords(mode: ExerciseMode, words: Word[], options: QueueOptions): Word[] {
  return pickSessionWords(candidates(mode, words, options.playable), options.length, options.now);
}

/**
 * Builds the list of questions for a session. With a small glossary each word is asked
 * a second time, so a session is still worth doing.
 */
export function buildQueue(mode: ExerciseMode, words: Word[], options: QueueOptions): SessionItem[] {
  const picked = sessionWords(mode, words, options);
  const canChoose = words.length >= 2;
  const order = shuffle(picked);
  if (picked.length < options.length) {
    const extra = shuffle(picked);
    if (extra.length > 1 && extra[0].id === order[order.length - 1].id) extra.reverse();
    order.push(...extra.slice(0, options.length - picked.length));
  }
  return order.map((word, i) => ({
    key: `${word.id}-${i}`,
    word,
    kind: kindFor(mode, word, canChoose, options.playable(word)),
    attempt: 0,
  }));
}

/** Wrong options for a multiple-choice question, never duplicating the right answer's text. */
export function distractors(word: Word, pool: Word[], field: "source" | "target", count: number): Word[] {
  const seen = new Set([word[field].trim().toLowerCase()]);
  const out: Word[] = [];
  for (const other of shuffle(pool)) {
    const text = other[field].trim().toLowerCase();
    if (other.id === word.id || seen.has(text)) continue;
    seen.add(text);
    out.push(other);
    if (out.length === count) break;
  }
  return out;
}
