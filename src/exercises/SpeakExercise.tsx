import { useState } from "react";
import { playBlob, useRecorder } from "../audio";
import { AudioButton } from "../components/AudioButton";
import { Icon } from "../components/Icon";
import { useStore } from "../store";
import type { ExerciseProps } from "./shared";

/** Say the word out loud, then compare your own recording with the sample. */
export function SpeakExercise({ item, onAnswer }: ExerciseProps) {
  const { targetName, t } = useStore();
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
      <p className="instruction">{t.exercise.speakIn(targetName)}</p>
      <div className="prompt">
        <span className="prompt-text">{word.source}</span>
      </div>

      {!revealed && (
        <div className="speak-stage">
          <button
            className={`record-button${recording ? " is-recording" : ""}`}
            onClick={() => void toggle()}
            disabled={micBlocked}
            aria-label={recording ? t.exercise.stopRecording : t.exercise.startRecording}
          >
            <Icon name={recording ? "stop" : "mic"} size={36} />
          </button>
          <p className="muted">
            {recording ? t.exercise.recordingNow : micBlocked ? t.exercise.micUnavailable : t.exercise.tapMic}
          </p>
          {!recording && (
            <button className="button button-ghost" onClick={() => setRevealed(true)}>
              {t.exercise.showAnswer}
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
                  <Icon name="play" size={18} /> {t.exercise.yourRecording}
                </button>
              )}
              <span className="speak-sample">
                <AudioButton word={word} autoPlay={!mine} /> {t.exercise.sample}
              </span>
            </div>
          </div>
          <p className="instruction">{t.exercise.howDidItSound}</p>
          <div className="grade-buttons">
            <button className="button button-miss" onClick={() => onAnswer("wrong", { skipFeedback: true })}>
              {t.exercise.needsWork}
            </button>
            <button className="button button-hit" onClick={() => onAnswer("correct", { skipFeedback: true })}>
              {t.exercise.soundedRight}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
