import { useState } from "react";
import { playBlob, useRecorder } from "../audio";
import { AudioButton } from "../components/AudioButton";
import { Icon } from "../components/Icon";
import { useStore } from "../store";
import type { ExerciseProps } from "./shared";

/** Say the word out loud, then compare your own recording with the sample. */
export function SpeakExercise({ item, onAnswer }: ExerciseProps) {
  const { targetLang } = useStore();
  const { word } = item;
  const recorder = useRecorder();
  const [mine, setMine] = useState<Blob | null>(null);
  const [revealed, setRevealed] = useState(false);

  const toggle = async () => {
    if (recorder.status === "recording") {
      const blob = await recorder.stop();
      if (blob) {
        setMine(blob);
        setRevealed(true);
      }
    } else {
      await recorder.start();
    }
  };

  const recording = recorder.status === "recording";
  const micBlocked = recorder.status === "denied" || recorder.status === "unsupported";

  return (
    <div className="exercise">
      <p className="instruction">Say this in {targetLang.name}</p>
      <div className="prompt">
        <span className="prompt-text">{word.source}</span>
      </div>

      {!revealed && (
        <div className="speak-stage">
          <button
            className={`record-button${recording ? " is-recording" : ""}`}
            onClick={() => void toggle()}
            disabled={micBlocked}
            aria-label={recording ? "Stop recording" : "Start recording"}
          >
            <Icon name={recording ? "stop" : "mic"} size={40} />
          </button>
          <p className="muted">
            {recording
              ? "Recording. Tap to stop."
              : micBlocked
                ? "The microphone is not available. Say it out loud, then reveal the answer."
                : "Tap the microphone and say the word."}
          </p>
          {!recording && (
            <button className="button button-ghost" onClick={() => setRevealed(true)}>
              Show the answer without recording
            </button>
          )}
        </div>
      )}

      {revealed && (
        <>
          <div className="speak-answer">
            <span className="flashcard-word target-text">{word.target}</span>
            {word.romanization && <span className="romanization">{word.romanization}</span>}
            <div className="speak-compare">
              {mine && (
                <button className="button button-secondary" onClick={() => void playBlob(mine)}>
                  <Icon name="play" /> Your recording
                </button>
              )}
              <span className="speak-sample">
                <AudioButton word={word} autoPlay={!mine} /> Sample
              </span>
            </div>
          </div>
          <p className="instruction">How did it sound?</p>
          <div className="grade-buttons">
            <button className="button button-miss" onClick={() => onAnswer("wrong", { skipFeedback: true })}>
              Needs work
            </button>
            <button className="button button-hit" onClick={() => onAnswer("correct", { skipFeedback: true })}>
              Sounded right
            </button>
          </div>
        </>
      )}
    </div>
  );
}
