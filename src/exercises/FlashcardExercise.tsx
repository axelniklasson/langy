import { useEffect, useRef, useState } from "react";
import { AudioButton } from "../components/AudioButton";
import { useStore } from "../store";
import type { ExerciseProps } from "./shared";

export function FlashcardExercise({ item, onAnswer }: ExerciseProps) {
  const { sourceLang } = useStore();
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
      <p className="instruction">
        {flipped ? "Did you know it?" : `Think of the meaning in ${sourceLang.name}, then flip the card`}
      </p>
      <div
        className={`flashcard${flipped ? " is-flipped" : ""}`}
        onClick={() => setFlipped(true)}
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Flashcard, answer showing" : "Flashcard, tap to flip"}
      >
        <AudioButton word={word} autoPlay hideIfSilent />
        <span className="flashcard-word target-text">{word.target}</span>
        {flipped ? (
          <div className="flashcard-back">
            {word.romanization && <span className="romanization">{word.romanization}</span>}
            <span className="flashcard-meaning">{word.source}</span>
            {word.notes && <span className="notes">{word.notes}</span>}
          </div>
        ) : (
          <span className="flashcard-hint">Tap or press space to flip</span>
        )}
      </div>

      {flipped && (
        <div className="grade-buttons">
          <button className="button button-miss" onClick={() => onAnswer("wrong", { skipFeedback: true })}>
            <span className="option-key">1</span> Still learning
          </button>
          <button className="button button-hit" onClick={() => onAnswer("correct", { skipFeedback: true })}>
            <span className="option-key">2</span> Knew it
          </button>
        </div>
      )}
    </div>
  );
}
