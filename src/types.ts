import type { UiLanguage } from "./i18n";

export interface Language {
  /** Stable identifier. Built-ins use ISO 639 codes; custom languages get a generated id. */
  code: string;
  name: string;
  nativeName?: string;
  emoji: string;
  /** BCP 47 tag used for browser text-to-speech. Omit when no voice exists (e.g. Hainanese). */
  ttsLang?: string;
  /** Name of the romanization system, shown as a hint in the word form. */
  romanization?: string;
  builtin?: boolean;
}

/** A course is a direction of study: someone who speaks `sourceLang` learning `targetLang`. */
export interface Course {
  id: string;
  sourceLang: string;
  targetLang: string;
  createdAt: number;
  /** Starter-list entries the learner chose to skip in the seeder. */
  seedSkipped?: string[];
}

export interface Word {
  id: string;
  courseId: string;
  /** The main meaning, written in the course's source language. */
  source: string;
  /** Further meanings, when the word covers more than one in the source language. */
  otherMeanings?: string[];
  /** The word, written in the language being learned. */
  target: string;
  /** Optional pronunciation aid (pinyin, jyutping, IPA, ...). Accepted as a typed answer. */
  romanization: string;
  notes: string;
  tags: string[];
  /** Key into the audio store when a recording exists. */
  audioId?: string;
  /** Id of the starter-list entry this word was added from, if any. */
  seedId?: string;
  /** Further starter-list entries whose meaning was added to this word. */
  alsoSeeded?: string[];
  createdAt: number;

  /** Leitner box, 0 (new) to MAX_BOX (mastered). */
  box: number;
  /** Timestamp when the word is next due for review. */
  due: number;
  correct: number;
  wrong: number;
  lastReviewed?: number;
}

export interface Progress {
  /** XP earned per local day, keyed by YYYY-MM-DD. */
  xpByDay: Record<string, number>;
  /** Days on which the daily goal was reached. These build the streak. */
  goalDays: string[];
  /** Missed days that were covered by a streak freeze. */
  frozenDays: string[];
  freezes: number;
  longestStreak: number;
  totalXp: number;
  sessions: number;
}

export interface Settings {
  dailyGoal: number;
  sessionLength: number;
  /** Use the browser's text-to-speech when a word has no recording. */
  ttsFallback: boolean;
  soundEffects: boolean;
  /** Nothing plays by itself: no automatic playback of words and no sound effects. */
  silentMode: boolean;
  /** Language of the interface itself, independent of the languages being studied. */
  uiLanguage: UiLanguage;
}

export interface AppState {
  version: 1;
  customLanguages: Language[];
  courses: Course[];
  activeCourseId: string;
  words: Word[];
  progress: Progress;
  settings: Settings;
}

export type Verdict = "correct" | "almost" | "wrong";

export type ExerciseMode =
  | "lesson"
  | "typing"
  | "listening"
  | "choice"
  | "flashcards"
  | "speak"
  | "match"
  | "speed";
