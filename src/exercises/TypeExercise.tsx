import { useState, type FormEvent } from "react";
import { checkAnswer } from "../answers";
import { AudioButton } from "../components/AudioButton";
import { useStore } from "../store";
import type { ExerciseProps } from "./shared";

/** Typed answers: translating either way, or writing down what was heard. */
export function TypeExercise({ item, locked, onAnswer }: ExerciseProps) {
  const { sourceLang, targetLang } = useStore();
  const [value, setValue] = useState("");
  const { word, kind } = item;

  const answerInTarget = kind === "type-target" || kind === "dictation";
  const accepted = answerInTarget ? [word.target, word.romanization] : [word.source];
  const answerLang = answerInTarget ? targetLang : sourceLang;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (locked || !value.trim()) return;
    const result = checkAnswer(value, accepted);
    onAnswer(result.verdict, {
      note: result.verdict === "almost" ? "Close enough, but check the spelling and accents." : undefined,
    });
  };

  return (
    <form className="exercise" onSubmit={submit}>
      {kind === "type-target" && (
        <>
          <p className="instruction">Write this in {targetLang.name}</p>
          <div className="prompt">
            <span className="prompt-text">{word.source}</span>
          </div>
        </>
      )}
      {kind === "type-source" && (
        <>
          <p className="instruction">What does this mean in {sourceLang.name}?</p>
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
          <p className="instruction">Listen. What does it mean in {sourceLang.name}?</p>
          <div className="prompt prompt-audio">
            <AudioButton word={word} size="large" autoPlay label="Play the word" />
          </div>
        </>
      )}
      {kind === "dictation" && (
        <>
          <p className="instruction">Listen and write what you hear in {targetLang.name}</p>
          <div className="prompt prompt-audio">
            <AudioButton word={word} size="large" autoPlay label="Play the word" />
          </div>
        </>
      )}

      <input
        className={`answer-input${answerInTarget ? " input-target" : ""}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        readOnly={locked}
        autoFocus
        placeholder={`Type in ${answerLang.name}`}
        aria-label={`Your answer in ${answerLang.name}`}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
      />
      {answerInTarget && word.romanization && !locked && (
        <p className="field-hint">The written word and its pronunciation both count.</p>
      )}

      {!locked && (
        <div className="exercise-actions">
          <button type="button" className="button button-ghost" onClick={() => onAnswer("wrong")}>
            I don't know
          </button>
          <button type="submit" className="button button-primary" disabled={!value.trim()}>
            Check
          </button>
        </div>
      )}
    </form>
  );
}
