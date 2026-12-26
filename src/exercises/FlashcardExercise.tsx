import { useEffect, useRef, useState } from "react";
import { AudioButton } from "../components/AudioButton";
import { useStore } from "../store";
import type { ExerciseProps } from "./shared";
import { meaningText } from "../meanings";

export function FlashcardExercise({ item, onAnswer }: ExerciseProps) {
  const { sourceName, t } = useStore();
  const { word } = item;
  const [flipped, setFlipped] = useState(false);

  const keyHandler = useRef((_: KeyboardEvent) => {});
  keyHandler.current = (e) => {
    if (!flipped && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      setFlipped(true);
    } else if (flipped && e.key === "1") {
      onAnswer("wrong", { skipFeedback: true });
    } else if (flipped && e.key === "2") {
      onAnswer("correct", { skipFeedback: true });
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyHandler.current(e);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="exercise">
      <p className="instruction">{flipped ? t.exercise.cardKnew : t.exercise.cardThink(sourceName)}</p>
      <div
        className={`flashcard${flipped ? " is-flipped" : ""}`}
        onClick={() => setFlipped(true)}
        role="button"
        tabIndex={0}
        aria-label={flipped ? t.exercise.cardBack : t.exercise.cardFront}
      >
        <AudioButton word={word} autoPlay hideIfSilent />
        <span className="flashcard-word target-text">{word.target}</span>
        {flipped ? (
          <div className="flashcard-back">
            {word.romanization && <span className="romanization">{word.romanization}</span>}
            <span className="flashcard-meaning">{meaningText(word)}</span>
            {word.notes && <span className="notes">{word.notes}</span>}
          </div>
        ) : (
          <span className="flashcard-hint">{t.exercise.cardHint}</span>
        )}
      </div>

      {flipped && (
        <div className="grade-buttons">
          <button className="button button-miss" onClick={() => onAnswer("wrong", { skipFeedback: true })}>
            <span className="option-key">1</span> {t.exercise.stillLearning}
          </button>
          <button className="button button-hit" onClick={() => onAnswer("correct", { skipFeedback: true })}>
            <span className="option-key">2</span> {t.exercise.knewIt}
          </button>
        </div>
      )}
    </div>
  );
}
