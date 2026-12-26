import { useEffect, useRef, useState } from "react";
import { playEffect } from "../audio";
import { Icon } from "../components/Icon";
import { meaningText } from "../meanings";
import { distractors } from "../session";
import { useStore } from "../store";
import type { Word } from "../types";
import { SessionBar, type SessionSummary } from "./shared";

const DURATION_MS = 60_000;
const MAX_XP = 20;

interface Card {
  word: Word;
  shownSource: string;
  isTrue: boolean;
}

function nextCard(pool: Word[], previous?: Word): Card {
  const choices = pool.length > 1 ? pool.filter((w) => w.id !== previous?.id) : pool;
  const word = choices[Math.floor(Math.random() * choices.length)];
  const decoy = Math.random() < 0.5 ? distractors(word, pool, "source", 1)[0] : undefined;
  return { word, shownSource: meaningText(decoy ?? word), isTrue: !decoy };
}

interface SpeedGameProps {
  pool: Word[];
  onFinish: (summary: SessionSummary) => void;
  onQuit: () => void;
}

/** A minute of rapid true-or-false: does the shown meaning belong to the word? */
export function SpeedGame({ pool, onFinish, onQuit }: SpeedGameProps) {
  const { actions, state, t } = useStore();
  const soundEffects = state.settings.soundEffects && !state.settings.silentMode;
  const [card, setCard] = useState(() => nextCard(pool));
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const [score, setScore] = useState({ correct: 0, total: 0, combo: 0 });
  const [flash, setFlash] = useState<"hit" | "miss" | null>(null);
  const finished = useRef(false);
  const scoreRef = useRef(score);
  scoreRef.current = score;

  useEffect(() => {
    const deadline = Date.now() + DURATION_MS;
    const timer = window.setInterval(() => {
      const left = deadline - Date.now();
      setRemainingMs(Math.max(0, left));
      if (left <= 0 && !finished.current) {
        finished.current = true;
        window.clearInterval(timer);
        const { correct, total } = scoreRef.current;
        const xp = Math.min(MAX_XP, Math.floor(correct / 2));
        actions.addXp(xp);
        actions.finishSession();
        onFinish({ correct, total, xp });
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [actions, onFinish]);

  const answer = (saysTrue: boolean) => {
    if (finished.current) return;
    const hit = saysTrue === card.isTrue;
    if (soundEffects) playEffect(hit ? "correct" : "wrong");
    setScore((s) => ({ correct: s.correct + (hit ? 1 : 0), total: s.total + 1, combo: hit ? s.combo + 1 : 0 }));
    setFlash(hit ? "hit" : "miss");
    window.setTimeout(() => setFlash(null), 250);
    setCard(nextCard(pool, card.word));
  };

  const answerRef = useRef(answer);
  answerRef.current = answer;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") answerRef.current(false);
      if (e.key === "ArrowRight") answerRef.current(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <SessionBar progress={remainingMs / DURATION_MS} onQuit={onQuit}>
        <span className="chip chip-xp">
          <Icon name="bolt" size={16} /> {score.correct}
        </span>
      </SessionBar>
      <div className="session-body">
        <div className="exercise">
          <p className="instruction">
            {t.exercise.speedQuestion(Math.ceil(remainingMs / 1000))}
            {score.combo >= 3 && <span className="combo"> · {t.exercise.inARow(score.combo)}</span>}
          </p>
          <div className={`speed-card${flash ? ` flash-${flash}` : ""}`}>
            <span className="flashcard-word target-text">{card.word.target}</span>
            {card.word.romanization && <span className="romanization">{card.word.romanization}</span>}
            <span className="speed-equals">=</span>
            <span className="flashcard-meaning">{card.shownSource}</span>
          </div>
          <div className="grade-buttons">
            <button className="button button-miss" onClick={() => answer(false)}>
              <span className="option-key">←</span> {t.exercise.wrong}
            </button>
            <button className="button button-hit" onClick={() => answer(true)}>
              {t.exercise.right} <span className="option-key">→</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
