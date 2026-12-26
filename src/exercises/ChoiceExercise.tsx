import { useEffect, useMemo, useRef, useState } from "react";
import { AudioButton } from "../components/AudioButton";
import { meaningText } from "../meanings";
import { distractors } from "../session";
import { shuffle } from "../srs";
import { useStore } from "../store";
import type { Word } from "../types";
import type { ExerciseProps } from "./shared";

export function ChoiceExercise({ item, pool, locked, onAnswer }: ExerciseProps) {
  const { sourceName, targetName, t } = useStore();
  const { word, kind } = item;
  const [selected, setSelected] = useState<string | null>(null);
  const optionField = kind === "choice-target" ? "target" : "source";

  // Built once per question so the options do not reshuffle when the store updates.
  const options = useMemo(() => shuffle([word, ...distractors(word, pool, optionField, 3)]), [item.key]);

  const choose = (option: Word) => {
    if (locked || selected) return;
    setSelected(option.id);
    onAnswer(option.id === word.id ? "correct" : "wrong");
  };

  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const option = options[Number(e.key) - 1];
      if (option) chooseRef.current(option);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [options]);

  return (
    <div className="exercise">
      {kind === "choice-target" && (
        <>
          <p className="instruction">{t.exercise.sayIn(targetName)}</p>
          <div className="prompt">
            <span className="prompt-text">{meaningText(word)}</span>
          </div>
        </>
      )}
      {kind === "choice-source" && (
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
      {kind === "listen-choice" && (
        <>
          <p className="instruction">{t.exercise.listenMeaning(sourceName)}</p>
          <div className="prompt prompt-audio">
            <AudioButton word={word} size="large" autoPlay label={t.audio.playWord} />
          </div>
        </>
      )}

      <div className="options">
        {options.map((option, i) => {
          const answered = selected !== null;
          const state =
            answered && option.id === word.id ? " is-correct" : answered && option.id === selected ? " is-wrong" : "";
          return (
            <button
              key={option.id}
              className={`option${state}`}
              onClick={() => choose(option)}
              disabled={answered && !state}
            >
              <span className="option-key">{i + 1}</span>
              <span className="option-text">
                {optionField === "target" ? (
                  <span className="target-text">{option.target}</span>
                ) : (
                  <span>{meaningText(option)}</span>
                )}
                {optionField === "target" && option.romanization && (
                  <span className="romanization">{option.romanization}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
