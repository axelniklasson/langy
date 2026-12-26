import { useEffect, useMemo, useRef, useState } from "react";
import { canPlay, playEffect, playWord } from "../audio";
import { capitalize } from "../i18n";
import { XP_PER_ANSWER, XP_SESSION_BONUS } from "../session";
import { shuffle } from "../srs";
import { useStore } from "../store";
import type { Word } from "../types";
import { SessionBar, type SessionSummary } from "./shared";
import { meaningText } from "../meanings";

const PAIRS_PER_ROUND = 5;

/** Splits words into rounds of even size, so the last round is never a single pair. */
function toRounds(words: Word[]): Word[][] {
  const roundCount = Math.ceil(words.length / PAIRS_PER_ROUND);
  const size = Math.ceil(words.length / roundCount);
  return Array.from({ length: roundCount }, (_, i) => words.slice(i * size, (i + 1) * size));
}

interface MatchGameProps {
  words: Word[];
  onFinish: (summary: SessionSummary) => void;
  onQuit: () => void;
}

export function MatchGame({ words, onFinish, onQuit }: MatchGameProps) {
  const { actions, targetLang, sourceName, targetName, state, t } = useStore();
  const { ttsFallback, silentMode } = state.settings;
  const soundEffects = state.settings.soundEffects && !silentMode;
  const rounds = useMemo(() => toRounds(words), [words]);
  const [roundIndex, setRoundIndex] = useState(0);
  const round = rounds[roundIndex];
  const columns = useMemo(() => ({ source: shuffle(round), target: shuffle(round) }), [round]);

  const [pickedSource, setPickedSource] = useState<string | null>(null);
  const [pickedTarget, setPickedTarget] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [mismatch, setMismatch] = useState<{ source: string; target: string } | null>(null);
  const missed = useRef(new Set<string>());
  const totalMatched = useRef(0);

  const attempt = (sourceId: string, targetId: string) => {
    if (sourceId !== targetId) {
      if (soundEffects) playEffect("wrong");
      for (const id of [sourceId, targetId]) {
        if (!missed.current.has(id)) {
          missed.current.add(id);
          actions.reviewWord(id, false);
        }
      }
      setMismatch({ source: sourceId, target: targetId });
      window.setTimeout(() => {
        setMismatch(null);
        setPickedSource(null);
        setPickedTarget(null);
      }, 600);
      return;
    }

    if (soundEffects) playEffect("correct");
    if (!missed.current.has(sourceId)) {
      actions.reviewWord(sourceId, true);
      actions.addXp(XP_PER_ANSWER);
    }
    totalMatched.current++;
    setMatched((prev) => new Set(prev).add(sourceId));
    setPickedSource(null);
    setPickedTarget(null);
  };

  const pick = (side: "source" | "target", word: Word) => {
    if (mismatch || matched.has(word.id)) return;
    if (side === "target" && !silentMode && canPlay(word, targetLang, ttsFallback)) {
      void playWord(word, targetLang, ttsFallback);
    }
    const sourceId = side === "source" ? word.id : pickedSource;
    const targetId = side === "target" ? word.id : pickedTarget;
    setPickedSource(sourceId);
    setPickedTarget(targetId);
    if (sourceId && targetId) attempt(sourceId, targetId);
  };

  useEffect(() => {
    if (matched.size < round.length) return;
    const timer = window.setTimeout(() => {
      if (roundIndex + 1 < rounds.length) {
        setMatched(new Set());
        setRoundIndex(roundIndex + 1);
        return;
      }
      const clean = words.length - missed.current.size;
      actions.addXp(XP_SESSION_BONUS);
      actions.finishSession();
      onFinish({ correct: clean, total: words.length, xp: clean * XP_PER_ANSWER + XP_SESSION_BONUS });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [matched, round, roundIndex, rounds, words, actions, onFinish]);

  const tileClass = (side: "source" | "target", id: string) => {
    if (matched.has(id)) return "tile is-matched";
    if (mismatch?.[side] === id) return "tile is-wrong";
    if ((side === "source" ? pickedSource : pickedTarget) === id) return "tile is-picked";
    return "tile";
  };

  return (
    <>
      <SessionBar progress={totalMatched.current / words.length} onQuit={onQuit} />
      <div className="session-body">
        <div className="exercise">
          <p className="instruction">{t.exercise.matchPairs}</p>
          <div className="match-grid">
            <div className="match-column" aria-label={capitalize(sourceName)}>
              {columns.source.map((word) => (
                <button key={word.id} className={tileClass("source", word.id)} onClick={() => pick("source", word)}>
                  {meaningText(word)}
                </button>
              ))}
            </div>
            <div className="match-column" aria-label={capitalize(targetName)}>
              {columns.target.map((word) => (
                <button key={word.id} className={tileClass("target", word.id)} onClick={() => pick("target", word)}>
                  <span className="target-text">{word.target}</span>
                  {word.romanization && <span className="romanization">{word.romanization}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
