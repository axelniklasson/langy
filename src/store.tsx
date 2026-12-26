import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { forgetAudioUrl } from "./audio";
import { cleanRecording } from "./cleanAudio";
import { clearAudio, deleteAudio, getAllAudio, loadState, putAudio, saveState } from "./db";
import { DEFAULT_UI_LANGUAGE, DICTS, languageName, type Dict } from "./i18n";
import { DEFAULT_SOURCE_LANG, DEFAULT_TARGET_LANG, findLanguage } from "./languages";
import { review } from "./srs";
import { applyFreezes, awardXp, currentStreak, dayKey } from "./streak";
import type { AppState, Course, Language, Settings, Word } from "./types";

/** Daily XP goals on offer; their names live in the translations. */
export const GOAL_OPTIONS = [10, 20, 40, 60];

export interface WordInput {
  /** What the word means in the source language, main meaning first. Never empty. */
  meanings: string[];
  target: string;
  romanization: string;
  notes: string;
  tags: string[];
  seedId?: string;
  alsoSeeded?: string[];
}

export type AudioChange = { kind: "keep" } | { kind: "remove" } | { kind: "set"; blob: Blob };

interface ExportFile {
  app: "langy";
  version: 1;
  exportedAt: string;
  state: AppState;
  audio: { id: string; type: string; base64: string; cleaned?: boolean }[];
}

function newId(): string {
  return crypto.randomUUID();
}

/** The editable fields of a word, as they are stored. */
function wordFields({ meanings, ...rest }: WordInput) {
  return { ...rest, source: meanings[0], otherMeanings: meanings.slice(1) };
}

function defaultState(): AppState {
  const course: Course = {
    id: newId(),
    sourceLang: DEFAULT_SOURCE_LANG,
    targetLang: DEFAULT_TARGET_LANG,
    createdAt: Date.now(),
  };
  return {
    version: 1,
    customLanguages: [],
    courses: [course],
    activeCourseId: course.id,
    words: [],
    progress: {
      xpByDay: {},
      goalDays: [],
      frozenDays: [],
      freezes: 0,
      longestStreak: 0,
      totalXp: 0,
      sessions: 0,
    },
    settings: {
      dailyGoal: 20,
      sessionLength: 10,
      ttsFallback: true,
      soundEffects: true,
      silentMode: false,
      uiLanguage: DEFAULT_UI_LANGUAGE,
    },
  };
}

/** Fills in anything missing from a stored state, so older saves keep working. */
function hydrate(stored: AppState | undefined): AppState {
  const base = defaultState();
  if (!stored) return base;
  const state: AppState = {
    ...base,
    ...stored,
    progress: { ...base.progress, ...stored.progress },
    settings: { ...base.settings, ...stored.settings },
  };
  if (!state.courses.length) {
    state.courses = base.courses;
    state.activeCourseId = base.activeCourseId;
  }
  if (!state.courses.some((c) => c.id === state.activeCourseId)) state.activeCourseId = state.courses[0].id;
  state.progress = applyFreezes(state.progress, dayKey());
  return state;
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function createActions(setState: (update: (state: AppState) => AppState) => void, getState: () => AppState) {
  const removeAudio = async (ids: (string | undefined)[]) => {
    for (const id of ids) {
      if (!id) continue;
      forgetAudioUrl(id);
      await deleteAudio(id);
    }
  };

  return {
    async saveWord(id: string | undefined, input: WordInput, audio: AudioChange): Promise<void> {
      const existing = id ? getState().words.find((w) => w.id === id) : undefined;
      let audioId = existing?.audioId;
      if (audio.kind !== "keep") {
        await removeAudio([audioId]);
        audioId = undefined;
      }
      if (audio.kind === "set") {
        audioId = newId();
        await putAudio(audioId, audio.blob);
      }
      setState((state) => {
        if (existing) {
          return {
            ...state,
            words: state.words.map((w) => (w.id === existing.id ? { ...w, ...wordFields(input), audioId } : w)),
          };
        }
        const now = Date.now();
        const word: Word = {
          id: newId(),
          courseId: state.activeCourseId,
          ...wordFields(input),
          audioId,
          createdAt: now,
          box: 0,
          due: now,
          correct: 0,
          wrong: 0,
        };
        return { ...state, words: [...state.words, word] };
      });
    },

    addWords(inputs: WordInput[]): void {
      setState((state) => {
        const now = Date.now();
        const added = inputs.map<Word>((input, i) => ({
          id: newId(),
          courseId: state.activeCourseId,
          ...wordFields(input),
          createdAt: now + i,
          box: 0,
          due: now,
          correct: 0,
          wrong: 0,
        }));
        return { ...state, words: [...state.words, ...added] };
      });
    },

    async deleteWord(id: string): Promise<void> {
      const word = getState().words.find((w) => w.id === id);
      await removeAudio([word?.audioId]);
      setState((state) => ({ ...state, words: state.words.filter((w) => w.id !== id) }));
    },

    reviewWord(id: string, correct: boolean): void {
      const now = Date.now();
      setState((state) => ({
        ...state,
        words: state.words.map((w) => (w.id === id ? review(w, correct, now) : w)),
      }));
    },

    addXp(amount: number): void {
      setState((state) => ({
        ...state,
        progress: awardXp(state.progress, amount, state.settings.dailyGoal, dayKey()),
      }));
    },

    finishSession(): void {
      setState((state) => ({
        ...state,
        progress: { ...state.progress, sessions: state.progress.sessions + 1 },
      }));
    },

    refreshDay(): void {
      setState((state) => {
        const progress = applyFreezes(state.progress, dayKey());
        return progress === state.progress ? state : { ...state, progress };
      });
    },

    updateSettings(patch: Partial<Settings>): void {
      setState((state) => ({ ...state, settings: { ...state.settings, ...patch } }));
    },

    setActiveCourse(id: string): void {
      setState((state) => ({ ...state, activeCourseId: id }));
    },

    /** Replaces the active course's list of skipped starter-list entries. */
    setSeedSkipped(ids: string[]): void {
      setState((state) => ({
        ...state,
        courses: state.courses.map((c) => (c.id === state.activeCourseId ? { ...c, seedSkipped: ids } : c)),
      }));
    },

    /** Opens the course for this language pair, creating it when it does not exist yet. */
    addCourse(sourceLang: string, targetLang: string): void {
      setState((state) => {
        const existing = state.courses.find((c) => c.sourceLang === sourceLang && c.targetLang === targetLang);
        if (existing) return { ...state, activeCourseId: existing.id };
        const course: Course = { id: newId(), sourceLang, targetLang, createdAt: Date.now() };
        return { ...state, courses: [...state.courses, course], activeCourseId: course.id };
      });
    },

    async deleteCourse(id: string): Promise<void> {
      const state = getState();
      if (state.courses.length <= 1) return;
      await removeAudio(state.words.filter((w) => w.courseId === id).map((w) => w.audioId));
      setState((s) => {
        const courses = s.courses.filter((c) => c.id !== id);
        return {
          ...s,
          courses,
          words: s.words.filter((w) => w.courseId !== id),
          activeCourseId: s.activeCourseId === id ? courses[0].id : s.activeCourseId,
        };
      });
    },

    addLanguage(input: { name: string; emoji: string; ttsLang?: string }): string {
      const code = `x-${newId().slice(0, 8)}`;
      const language: Language = {
        code,
        name: input.name,
        emoji: input.emoji || "🏳️",
        ttsLang: input.ttsLang || undefined,
      };
      setState((state) => ({ ...state, customLanguages: [...state.customLanguages, language] }));
      return code;
    },

    deleteLanguage(code: string): void {
      setState((state) => {
        const inUse = state.courses.some((c) => c.sourceLang === code || c.targetLang === code);
        if (inUse) return state;
        return { ...state, customLanguages: state.customLanguages.filter((l) => l.code !== code) };
      });
    },

    async exportData(): Promise<Blob> {
      const audio = await getAllAudio();
      const file: ExportFile = {
        app: "langy",
        version: 1,
        exportedAt: new Date().toISOString(),
        state: getState(),
        audio: audio.map((a) => ({ id: a.id, type: a.type, base64: toBase64(a.data), cleaned: a.cleaned })),
      };
      return new Blob([JSON.stringify(file)], { type: "application/json" });
    },

    /**
     * Merges a backup into the current data. Courses, languages and words that are not
     * here yet are added; words that already exist keep their local progress. Streak and
     * XP are restored only when nothing has been earned locally.
     */
    async importData(text: string): Promise<{ words: number }> {
      const file = JSON.parse(text) as Partial<ExportFile>;
      if (file.app !== "langy" || !file.state || !Array.isArray(file.state.words)) {
        throw new Error("Not a Langy backup file");
      }
      const incoming = hydrate(file.state);
      const current = getState();
      const knownWords = new Set(current.words.map((w) => w.id));
      const newWords = incoming.words.filter((w) => !knownWords.has(w.id));
      const wantedAudio = new Set(newWords.map((w) => w.audioId).filter(Boolean));
      for (const clip of file.audio ?? []) {
        if (!wantedAudio.has(clip.id)) continue;
        const blob = new Blob([fromBase64(clip.base64)], { type: clip.type });
        await putAudio(clip.id, clip.cleaned ? blob : await cleanRecording(blob));
      }
      setState((state) => {
        const courseIds = new Set(state.courses.map((c) => c.id));
        const languageCodes = new Set(state.customLanguages.map((l) => l.code));
        return {
          ...state,
          courses: [...state.courses, ...incoming.courses.filter((c) => !courseIds.has(c.id))],
          customLanguages: [
            ...state.customLanguages,
            ...incoming.customLanguages.filter((l) => !languageCodes.has(l.code)),
          ],
          words: [...state.words, ...newWords],
          progress: state.progress.totalXp === 0 ? incoming.progress : state.progress,
        };
      });
      return { words: newWords.length };
    },

    /** Cleans up clips stored before recordings were trimmed and denoised automatically. */
    async cleanStoredAudio(): Promise<void> {
      for (const clip of await getAllAudio()) {
        if (clip.cleaned) continue;
        const cleaned = await cleanRecording(new Blob([clip.data], { type: clip.type }));
        await putAudio(clip.id, cleaned, { type: clip.type, data: clip.data });
        forgetAudioUrl(clip.id);
      }
    },

    async resetAll(): Promise<void> {
      for (const word of getState().words) if (word.audioId) forgetAudioUrl(word.audioId);
      await clearAudio();
      setState(() => defaultState());
    },
  };
}

export type Actions = ReturnType<typeof createActions>;

interface Store {
  state: AppState;
  actions: Actions;
  course: Course;
  sourceLang: Language;
  targetLang: Language;
  /** Interface text in the chosen app language. */
  t: Dict;
  /** The course's languages named in the app language, in mid-sentence form. */
  sourceName: string;
  targetName: string;
  /** Words of the active course. */
  words: Word[];
  today: string;
  streak: number;
  xpToday: number;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}

function useToday(): string {
  const [today, setToday] = useState(dayKey);
  useEffect(() => {
    const tick = () => setToday(dayKey());
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return today;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = useToday();

  useEffect(() => {
    loadState()
      .then((stored) => setState(hydrate(stored)))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    if (state) saveState(state).catch((e: unknown) => console.error("Could not save", e));
  }, [state]);

  // Actions read the latest state through this holder rather than a stale closure.
  const latest = useMemo(() => ({ state: state as AppState }), []);
  if (state) latest.state = state;

  const actions = useMemo(
    () =>
      createActions(
        (update) => setState((s) => (s ? update(s) : s)),
        () => latest.state,
      ),
    [latest],
  );

  useEffect(() => {
    actions.refreshDay();
  }, [today, actions]);

  useEffect(() => {
    actions.cleanStoredAudio().catch((e: unknown) => console.error("Could not clean stored audio", e));
  }, [actions]);

  const store = useMemo<Store | null>(() => {
    if (!state) return null;
    const course = state.courses.find((c) => c.id === state.activeCourseId) ?? state.courses[0];
    const sourceLang = findLanguage(state.customLanguages, course.sourceLang);
    const targetLang = findLanguage(state.customLanguages, course.targetLang);
    const t = DICTS[state.settings.uiLanguage] ?? DICTS[DEFAULT_UI_LANGUAGE];
    return {
      state,
      actions,
      course,
      sourceLang,
      targetLang,
      t,
      sourceName: languageName(t, sourceLang),
      targetName: languageName(t, targetLang),
      words: state.words.filter((w) => w.courseId === course.id),
      today,
      streak: currentStreak(state.progress, today),
      xpToday: state.progress.xpByDay[today] ?? 0,
    };
  }, [state, actions, today]);

  const uiLanguage = state?.settings.uiLanguage;
  useEffect(() => {
    if (uiLanguage) document.documentElement.lang = uiLanguage;
  }, [uiLanguage]);

  if (error) {
    const t = DICTS[DEFAULT_UI_LANGUAGE];
    return (
      <div className="splash">
        <h1>{t.storage.title}</h1>
        <p>{t.storage.body(error)}</p>
      </div>
    );
  }
  if (!store) return <div className="splash" aria-busy="true" />;
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
