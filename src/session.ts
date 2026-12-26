import type { IconName } from "./components/Icon";
import { sharesMeaning } from "./meanings";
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
  icon: IconName;
  /** Colour family of the icon tile. */
  tone: "teal" | "amber" | "blue" | "flame";
  minWords: number;
  needsAudio?: boolean;
}

export const MODES: ModeInfo[] = [
  { mode: "lesson", icon: "target", tone: "teal", minWords: 1 },
  { mode: "typing", icon: "keyboard", tone: "blue", minWords: 1 },
  { mode: "listening", icon: "speaker", tone: "amber", minWords: 1, needsAudio: true },
  { mode: "choice", icon: "check", tone: "teal", minWords: 3 },
  { mode: "match", icon: "grid", tone: "blue", minWords: 3 },
  { mode: "flashcards", icon: "cards", tone: "amber", minWords: 1 },
  { mode: "speak", icon: "mic", tone: "flame", minWords: 1 },
  { mode: "speed", icon: "bolt", tone: "flame", minWords: 4 },
];

export const XP_PER_ANSWER = 1;
export const XP_SESSION_BONUS = 5;
/** How many times a missed word comes back within the same session. */
export const MAX_RETRIES = 2;

type Playable = (word: Word) => boolean;

function candidates(mode: ExerciseMode, words: Word[], playable: Playable): Word[] {
  return mode === "listening" ? words.filter(playable) : words;
}

export type Unavailable = { kind: "recording" } | { kind: "words"; count: number };

/** Why a mode cannot start yet, or undefined when it can. */
export function unavailableReason(info: ModeInfo, words: Word[], playable: Playable): Unavailable | undefined {
  const usable = candidates(info.mode, words, playable);
  if (info.needsAudio && usable.length === 0 && words.length > 0) return { kind: "recording" };
  if (usable.length < info.minWords) return { kind: "words", count: info.minWords };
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

/**
 * Wrong options for a multiple-choice question. A word that shares a meaning with the
 * right answer would be right too, so it is never offered, and no text appears twice.
 */
export function distractors(word: Word, pool: Word[], field: "source" | "target", count: number): Word[] {
  const seen = new Set([word[field].trim().toLowerCase()]);
  const out: Word[] = [];
  for (const other of shuffle(pool)) {
    const text = other[field].trim().toLowerCase();
    if (other.id === word.id || seen.has(text) || sharesMeaning(word, other)) continue;
    seen.add(text);
    out.push(other);
    if (out.length === count) break;
  }
  return out;
}
