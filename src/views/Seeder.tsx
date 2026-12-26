import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { normalize } from "../answers";
import { playBlob, stopPlayback, useRecorder } from "../audio";
import { capitalized, formatElapsed } from "../components/capitalized";
import { Icon } from "../components/Icon";
import { MeaningsField } from "../components/MeaningsField";
import { SessionBar } from "../exercises/shared";
import { capitalize } from "../i18n";
import { cleanMeanings, meaningKeys, meaningText, meaningsOf } from "../meanings";
import { HINT_SOURCE_URL, STARTER_HINTS } from "../starterHints";
import { STARTER_CATEGORIES, STARTER_WORDS, starterText, type StarterWord } from "../starterWords";
import { useStore } from "../store";
import type { Word } from "../types";

const NO_SKIPS: string[] = [];

/** Dialects the hint data covers, with their names as written in English. */
const HINT_DIALECTS = [
  { key: "haikou", name: "Haikou" },
  { key: "wenchang", name: "Wenchang" },
] as const;

/**
 * Starter-list entries the glossary already covers: words added from the list,
 * and any word with a meaning that matches an entry.
 */
function coveredEntries(words: Word[], sourceCode: string): Set<string> {
  const covered = new Set<string>();
  const meanings = new Set<string>();
  for (const word of words) {
    if (word.seedId) covered.add(word.seedId);
    for (const id of word.alsoSeeded ?? []) covered.add(id);
    for (const meaning of meaningKeys(word)) meanings.add(meaning);
  }
  for (const entry of STARTER_WORDS) {
    const text = starterText(entry, sourceCode);
    if (text && meanings.has(normalize(text))) covered.add(entry.id);
  }
  return covered;
}

interface Draft {
  entryId: string;
  meanings: string[];
  target: string;
  romanization: string;
  audio: Blob | null;
}

/**
 * Fills a course quickly: one starter word at a time, with the meaning given.
 * The learner types the word, records it and moves on.
 */
export function Seeder({ onExit }: { onExit: () => void }) {
  const { words, course, sourceLang, targetLang, sourceName, targetName, actions, t } = useStore();
  const recorder = useRecorder();
  const [category, setCategory] = useState("all");
  const [saving, setSaving] = useState(false);
  /** What the last save did, shown until the next one. */
  const [saved, setSaved] = useState<string | null>(null);
  const targetInput = useRef<HTMLInputElement>(null);

  useEffect(() => stopPlayback, []);

  const skipped = course.seedSkipped ?? NO_SKIPS;
  const covered = useMemo(() => coveredEntries(words, sourceLang.code), [words, sourceLang.code]);
  const open = useMemo(() => STARTER_WORDS.filter((entry) => !covered.has(entry.id)), [covered]);

  const inCategory = (entry: StarterWord) => category === "all" || entry.category === category;
  const total = STARTER_WORDS.filter(inCategory).length;
  const openHere = open.filter(inCategory);
  const queue = openHere.filter((entry) => !skipped.includes(entry.id));
  const entry = queue[0];

  const blankDraft = (next: StarterWord): Draft => ({
    entryId: next.id,
    meanings: [capitalize(starterText(next, sourceLang.code) ?? next.en)],
    target: capitalize(starterText(next, targetLang.code) ?? ""),
    romanization: "",
    audio: null,
  });
  const [draft, setDraft] = useState<Draft | null>(() => (entry ? blankDraft(entry) : null));
  // The fields stay mounted between words (so a phone keeps its keyboard open); only their contents reset.
  if (entry && draft?.entryId !== entry.id) setDraft(blankDraft(entry));

  // The hint data is Hainanese; other courses get none.
  const hints = entry && targetLang.code === "hnm" ? STARTER_HINTS[entry.id] : undefined;

  // Typing a word the glossary already has usually means one word with two meanings.
  const typedTarget = normalize(draft?.target ?? "");
  const existing = useMemo(
    () => (typedTarget ? words.find((word) => normalize(word.target) === typedTarget) : undefined),
    [words, typedTarget],
  );
  const newMeanings = existing && draft ? cleanMeanings([...meaningsOf(existing), ...draft.meanings]) : [];
  const addedMeanings = existing ? newMeanings.slice(meaningsOf(existing).length) : [];

  const recording = recorder.status === "recording";
  const canSave = !!draft && cleanMeanings(draft.meanings).length > 0 && draft.target.trim() !== "" && !saving && !recording;
  const edit = (patch: Partial<Draft>) => setDraft((current) => current && { ...current, ...patch });

  const toggleRecording = async () => {
    if (recording) {
      const blob = await recorder.stop();
      if (blob) edit({ audio: blob });
    } else {
      await recorder.start();
    }
  };

  const categoryTag = (starter: StarterWord): string[] => {
    const names = STARTER_CATEGORIES.find((c) => c.key === starter.category);
    return names ? [sourceLang.code === "sv" ? names.sv : names.en] : [];
  };

  /** Adds the meaning to the word that is already there, in place of a second word. */
  const merge = async () => {
    if (!entry || !draft || !existing || saving || recording) return;
    setSaving(true);
    await actions.saveWord(
      existing.id,
      {
        meanings: newMeanings,
        target: existing.target,
        romanization: existing.romanization || draft.romanization.trim(),
        notes: existing.notes,
        tags: [...new Set([...existing.tags, ...categoryTag(entry)])],
        alsoSeeded: [...(existing.alsoSeeded ?? []), entry.id],
      },
      // A recording made just now is only used when the word had none.
      draft.audio && !existing.audioId ? { kind: "set", blob: draft.audio } : { kind: "keep" },
    );
    setSaving(false);
    setSaved(t.seed.mergedInto(existing.target));
    targetInput.current?.focus();
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!entry || !draft || !canSave) return;
    setSaving(true);
    await actions.saveWord(
      undefined,
      {
        meanings: cleanMeanings(draft.meanings),
        target: draft.target.trim(),
        romanization: draft.romanization.trim(),
        notes: "",
        tags: categoryTag(entry),
        seedId: entry.id,
      },
      draft.audio ? { kind: "set", blob: draft.audio } : { kind: "keep" },
    );
    setSaving(false);
    setSaved(t.seed.added(draft.target.trim()));
    targetInput.current?.focus();
  };

  const skip = () => {
    if (!entry) return;
    actions.setSeedSkipped([...skipped, entry.id]);
    targetInput.current?.focus();
  };

  const skippedHere = openHere.length - queue.length;
  const reviewSkipped = () => {
    const here = new Set(openHere.map((e) => e.id));
    actions.setSeedSkipped(skipped.filter((id) => !here.has(id)));
  };

  return (
    <div className="session">
      <SessionBar progress={total ? (total - openHere.length) / total : 1} onQuit={onExit}>
        <span className="chip">{t.seed.count(total - openHere.length, total)}</span>
      </SessionBar>

      <div className="session-body seeder-body">
        <select
          className="seeder-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label={t.seed.category}
        >
          <option value="all">{t.seed.categoryOption(t.seed.allCategories, open.length)}</option>
          {STARTER_CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {t.seed.categoryOption(c[t.code], open.filter((e) => e.category === c.key).length)}
            </option>
          ))}
        </select>

        {entry && draft ? (
          <form className="exercise" onSubmit={(e) => void save(e)}>
            <p className="instruction">{t.seed.instruction(targetName)}</p>

            <MeaningsField
              label={`${sourceLang.emoji} ${capitalize(sourceName)}`}
              values={draft.meanings}
              onChange={(meanings) => edit({ meanings })}
              hint={sourceLang.code !== "en" && <span className="field-hint">{t.seed.english(entry.en)}</span>}
            />

            <label className="field">
              <span className="field-label">
                {targetLang.emoji} {capitalize(targetName)}
              </span>
              <input
                ref={targetInput}
                className="answer-input input-target"
                value={draft.target}
                onChange={capitalized((target) => edit({ target }))}
                placeholder={t.wordForm.wordIn(targetName)}
                autoFocus
                autoComplete="off"
                autoCapitalize="sentences"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>

            {existing && (
              <div className="seeder-existing" role="status">
                <span>{t.seed.existing(existing.target, meaningText(existing))}</span>
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() => void merge()}
                  disabled={saving || recording}
                >
                  <Icon name="plus" size={16} />
                  {addedMeanings.length ? t.seed.addToExisting(addedMeanings.join(", ")) : t.seed.sameWord}
                </button>
              </div>
            )}

            {hints && (
              <div className="seeder-hints">
                {HINT_DIALECTS.map(
                  ({ key, name }) =>
                    hints[key] && (
                      <div key={key} className="seeder-hint-row">
                        <span className="seeder-hint-dialect">{name}</span>
                        {hints[key].map((form) => (
                          <button
                            key={form}
                            type="button"
                            className="seeder-hint target-text"
                            onClick={() => {
                              edit({ target: form });
                              targetInput.current?.focus();
                            }}
                          >
                            {form}
                          </button>
                        ))}
                      </div>
                    ),
                )}
                <p className="field-hint">
                  {t.seed.hintsNote}{" "}
                  <a href={HINT_SOURCE_URL} target="_blank" rel="noreferrer">
                    {t.seed.hintsSource}
                  </a>
                </p>
              </div>
            )}

            <label className="field">
              <span className="field-label">
                {t.wordForm.pronunciation} <span className="optional">{t.common.optional}</span>
              </span>
              <input
                value={draft.romanization}
                onChange={(e) => edit({ romanization: e.target.value })}
                placeholder={targetLang.romanization ?? t.wordForm.pronunciationPlaceholder}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>

            <div className="recorder">
              <button
                type="button"
                className={`button ${recording ? "button-danger" : draft.audio ? "button-secondary" : "button-record"}`}
                onClick={() => void toggleRecording()}
                disabled={recorder.status === "unsupported"}
              >
                <Icon name={recording ? "stop" : "mic"} size={18} />
                {recording
                  ? t.seed.stop(formatElapsed(recorder.elapsedMs))
                  : draft.audio
                    ? t.seed.recordAgain
                    : t.seed.record}
              </button>
              {draft.audio && !recording && (
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => draft.audio && void playBlob(draft.audio)}
                >
                  <Icon name="play" size={18} /> {t.seed.play}
                </button>
              )}
            </div>
            {recorder.status === "denied" && <span className="field-hint field-error">{t.wordForm.micDenied}</span>}
            {recorder.status === "unsupported" && <span className="field-hint">{t.wordForm.micUnsupported}</span>}

            <div className="exercise-actions">
              <button type="button" className="button button-ghost" onClick={skip} disabled={recording || saving}>
                {t.seed.skip}
              </button>
              <button type="submit" className="button button-primary" disabled={!canSave}>
                {t.seed.saveNext}
              </button>
            </div>
            <p className={`seeder-status${saved ? " is-added" : ""}`} role="status">
              {saved ? (
                <>
                  <Icon name="check" size={16} /> {saved}
                </>
              ) : (
                t.seed.needWord(targetName)
              )}
            </p>
          </form>
        ) : (
          <div className="summary seeder-done">
            <div className="summary-emoji">🌱</div>
            <h1>{category === "all" ? t.seed.doneTitle : t.seed.doneCategoryTitle}</h1>
            <p className="muted">{t.seed.doneBody(STARTER_WORDS.length - open.length)}</p>
            <div className="summary-actions">
              {skippedHere > 0 && (
                <button className="button button-secondary" onClick={reviewSkipped}>
                  {t.seed.reviewSkipped(skippedHere)}
                </button>
              )}
              {category !== "all" && (
                <button className="button button-secondary" onClick={() => setCategory("all")}>
                  {t.seed.showAll}
                </button>
              )}
              <button className="button button-primary" onClick={onExit}>
                {t.common.back}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
