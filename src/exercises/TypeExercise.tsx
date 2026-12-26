import { useState, type FormEvent } from "react";
import { checkAnswer } from "../answers";
import { AudioButton } from "../components/AudioButton";
import { meaningText, meaningsOf } from "../meanings";
import { useStore } from "../store";
import type { ExerciseProps } from "./shared";

/** Typed answers: translating either way, or writing down what was heard. */
export function TypeExercise({ item, locked, onAnswer }: ExerciseProps) {
  const { sourceName, targetName, t } = useStore();
  const [value, setValue] = useState("");
  const { word, kind } = item;

  const answerInTarget = kind === "type-target" || kind === "dictation";
  const accepted = answerInTarget ? [word.target, word.romanization] : meaningsOf(word);
  const answerLanguage = answerInTarget ? targetName : sourceName;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (locked || !value.trim()) return;
    const result = checkAnswer(value, accepted);
    onAnswer(result.verdict, { note: result.verdict === "almost" ? t.exercise.almostNote : undefined });
  };

  return (
    <form className="exercise" onSubmit={submit}>
      {kind === "type-target" && (
        <>
          <p className="instruction">{t.exercise.writeIn(targetName)}</p>
          <div className="prompt">
            <span className="prompt-text">{meaningText(word)}</span>
          </div>
        </>
      )}
      {kind === "type-source" && (
        <>
          <p className="instruction">{t.exercise.meaningIn(sourceName)}</p>
          <div className="prompt">
            <AudioButton word={word} autoPlay hideIfSilent />
            <span className="prompt-stack">
              <span className="prompt-text target-text">{word.target}</span>
              {word.romanization && <span className="romanization">{word.romanization}</span>}
            </span>
          </div>
        </>
      )}
      {kind === "listen-type" && (
        <>
          <p className="instruction">{t.exercise.listenMeaning(sourceName)}</p>
          <div className="prompt prompt-audio">
            <AudioButton word={word} size="large" autoPlay label={t.audio.playWord} />
          </div>
        </>
      )}
      {kind === "dictation" && (
        <>
          <p className="instruction">{t.exercise.dictation(targetName)}</p>
          <div className="prompt prompt-audio">
            <AudioButton word={word} size="large" autoPlay label={t.audio.playWord} />
          </div>
        </>
      )}

      <input
        className={`answer-input${answerInTarget ? " input-target" : ""}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        readOnly={locked}
        autoFocus
        placeholder={t.exercise.typeIn(answerLanguage)}
        aria-label={t.exercise.answerIn(answerLanguage)}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
      />
      {answerInTarget && word.romanization && !locked && <p className="field-hint">{t.exercise.bothCount}</p>}

      {!locked && (
        <div className="exercise-actions">
          <button type="button" className="button button-ghost" onClick={() => onAnswer("wrong")}>
            {t.exercise.dontKnow}
          </button>
          <button type="submit" className="button button-primary" disabled={!value.trim()}>
            {t.exercise.check}
          </button>
        </div>
      )}
    </form>
  );
}
