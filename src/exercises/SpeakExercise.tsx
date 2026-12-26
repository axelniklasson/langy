import { useEffect, useState } from "react";
import { playBlob, useRecorder } from "../audio";
import { decodeMono } from "../cleanAudio";
import { AudioButton } from "../components/AudioButton";
import { Icon } from "../components/Icon";
import { PronunciationGauge } from "../components/PronunciationGauge";
import { getAudio } from "../db";
import { compare, type Comparison } from "../pronunciation";
import { useStore } from "../store";
import type { ExerciseProps } from "./shared";
import { meaningText } from "../meanings";

/** Measures the learner's take against the word's stored recording. Null when it cannot be judged. */
async function compareWithSample(audioId: string, attempt: Blob): Promise<Comparison | null> {
  const sample = await getAudio(audioId);
  if (!sample) return null;
  const [reference, mine] = await Promise.all([decodeMono(sample), decodeMono(attempt)]);
  return compare(reference, mine) ?? null;
}

/** Say the word out loud, then compare your own recording with the sample. */
export function SpeakExercise({ item, onAnswer }: ExerciseProps) {
  const { targetName, t } = useStore();
  const { word } = item;
  const recorder = useRecorder();
  const [mine, setMine] = useState<Blob | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [comparison, setComparison] = useState<Comparison | "working" | null>(null);

  useEffect(() => {
    if (!mine || !word.audioId) {
      setComparison(null);
      return;
    }
    let current = true;
    setComparison("working");
    compareWithSample(word.audioId, mine).then(
      (result) => current && setComparison(result),
      () => current && setComparison(null),
    );
    return () => {
      current = false;
    };
  }, [mine, word.audioId]);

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

  const tryAgain = () => {
    setMine(null);
    setRevealed(false);
  };

  const recording = recorder.status === "recording";
  const micBlocked = recorder.status === "denied" || recorder.status === "unsupported";

  return (
    <div className="exercise">
      <p className="instruction">{t.exercise.speakIn(targetName)}</p>
      <div className="prompt">
        <span className="prompt-text">{meaningText(word)}</span>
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

          {comparison === "working" && <p className="muted">{t.exercise.comparing}</p>}
          {comparison && comparison !== "working" && <PronunciationGauge result={comparison} />}

          <p className="instruction">{t.exercise.howDidItSound}</p>
          <div className="grade-buttons">
            <button className="button button-miss" onClick={() => onAnswer("wrong", { skipFeedback: true })}>
              {t.exercise.needsWork}
            </button>
            <button className="button button-hit" onClick={() => onAnswer("correct", { skipFeedback: true })}>
              {t.exercise.soundedRight}
            </button>
          </div>
          {!micBlocked && (
            <button className="button button-ghost speak-retry" onClick={tryAgain}>
              <Icon name="mic" size={18} /> {t.exercise.tryAgain}
            </button>
          )}
        </>
      )}
    </div>
  );
}
