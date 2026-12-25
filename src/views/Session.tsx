import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { canPlay, playEffect, stopPlayback } from "../audio";
import { AudioButton } from "../components/AudioButton";
import { Icon } from "../components/Icon";
import { ChoiceExercise } from "../exercises/ChoiceExercise";
import { FlashcardExercise } from "../exercises/FlashcardExercise";
import { MatchGame } from "../exercises/MatchGame";
import { SpeakExercise } from "../exercises/SpeakExercise";
import { SpeedGame } from "../exercises/SpeedGame";
import { TypeExercise } from "../exercises/TypeExercise";
import { SessionBar, type AnswerDetail, type ExerciseProps, type SessionSummary } from "../exercises/shared";
import {
  MAX_RETRIES,
  MODES,
  XP_PER_ANSWER,
  XP_SESSION_BONUS,
  buildQueue,
  sessionWords,
  type ItemKind,
  type SessionItem,
} from "../session";
import { useStore } from "../store";
import type { ExerciseMode, Verdict, Word } from "../types";

const EXERCISES: Record<ItemKind, (props: ExerciseProps) => ReactNode> = {
  "type-target": TypeExercise,
  "type-source": TypeExercise,
  "listen-type": TypeExercise,
  dictation: TypeExercise,
  "choice-target": ChoiceExercise,
  "choice-source": ChoiceExercise,
  "listen-choice": ChoiceExercise,
  flashcard: FlashcardExercise,
  speak: SpeakExercise,
};

/** Question kinds that already played the word, so the feedback panel stays quiet. */
const HEARD_IN_PROMPT: ItemKind[] = ["type-source", "listen-type", "dictation", "choice-source", "listen-choice"];

const HEADLINES: Record<Verdict, string[]> = {
  correct: ["Correct!", "Nice!", "That's it!", "Spot on!"],
  almost: ["Almost perfect"],
  wrong: ["Not quite", "Keep at it"],
};

interface Feedback {
  verdict: Verdict;
  headline: string;
  note?: string;
}

interface QuizProps {
  queue: SessionItem[];
  pool: Word[];
  onFinish: (summary: SessionSummary) => void;
  onQuit: () => void;
}

/** Runs one question at a time, re-asking missed words before the session ends. */
function Quiz({ queue: initialQueue, pool, onFinish, onQuit }: QuizProps) {
  const { actions, state } = useStore();
  const [queue, setQueue] = useState(initialQueue);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const tally = useRef({ correct: 0, total: 0, xp: 0, reviewed: new Set<string>() });
  const continueButton = useRef<HTMLButtonElement>(null);

  const item = queue[index];
  const Exercise = EXERCISES[item.kind];

  useEffect(() => {
    if (feedback) continueButton.current?.focus();
  }, [feedback]);

  const advance = (length: number) => {
    if (index + 1 < length) {
      setFeedback(null);
      setIndex(index + 1);
      return;
    }
    const { correct, total, xp } = tally.current;
    actions.addXp(XP_SESSION_BONUS);
    actions.finishSession();
    onFinish({ correct, total, xp: xp + XP_SESSION_BONUS });
  };

  const onAnswer = (verdict: Verdict, detail: AnswerDetail = {}) => {
    if (feedback) return;
    const ok = verdict !== "wrong";
    const t = tally.current;

    // Only the first encounter with a word in a session moves it between review boxes.
    if (!t.reviewed.has(item.word.id)) {
      t.reviewed.add(item.word.id);
      actions.reviewWord(item.word.id, ok);
    }
    if (item.attempt === 0) {
      t.total++;
      if (ok) {
        t.correct++;
        t.xp += XP_PER_ANSWER;
        actions.addXp(XP_PER_ANSWER);
      }
    }
    if (state.settings.soundEffects) playEffect(ok ? "correct" : "wrong");

    let length = queue.length;
    if (!ok && item.attempt < MAX_RETRIES) {
      const retry: SessionItem = { ...item, key: `${item.key}r`, attempt: item.attempt + 1 };
      setQueue([...queue, retry]);
      length++;
    }

    if (detail.skipFeedback) {
      advance(length);
      return;
    }
    const headlines = HEADLINES[verdict];
    setFeedback({
      verdict,
      headline: headlines[Math.floor(Math.random() * headlines.length)],
      note: detail.note,
    });
  };

  return (
    <>
      <SessionBar progress={(index + (feedback ? 1 : 0)) / queue.length} onQuit={onQuit} />
      <div className="session-body">
        {item.attempt > 0 && <p className="retry-badge">Let's try this one again</p>}
        <Exercise key={item.key} item={item} pool={pool} locked={!!feedback} onAnswer={onAnswer} />
      </div>
      {feedback && (
        <footer className={`feedback feedback-${feedback.verdict}`} role="status">
          <div className="feedback-inner">
            <div className="feedback-text">
              <strong>{feedback.headline}</strong>
              {feedback.note && <span>{feedback.note}</span>}
              <div className="feedback-word">
                <AudioButton word={item.word} size="small" autoPlay={!HEARD_IN_PROMPT.includes(item.kind)} hideIfSilent />
                <span>
                  <span className="target-text">{item.word.target}</span>
                  {item.word.romanization && <span className="romanization"> {item.word.romanization}</span>}
                  <span className="feedback-meaning"> = {item.word.source}</span>
                </span>
              </div>
            </div>
            <button ref={continueButton} className="button button-feedback" onClick={() => advance(queue.length)}>
              Continue
            </button>
          </div>
        </footer>
      )}
    </>
  );
}

interface SummaryProps {
  title: string;
  summary: SessionSummary;
  elapsedMs: number;
  goalWasMet: boolean;
  onAgain: () => void;
  onExit: () => void;
}

function Summary({ title, summary, elapsedMs, goalWasMet, onAgain, onExit }: SummaryProps) {
  const { state, streak, xpToday } = useStore();
  const { dailyGoal, soundEffects } = state.settings;
  const goalMet = xpToday >= dailyGoal;
  const accuracy = summary.total ? Math.round((summary.correct / summary.total) * 100) : 0;
  const seconds = Math.round(elapsedMs / 1000);

  useEffect(() => {
    if (soundEffects) playEffect("complete");
  }, [soundEffects]);

  return (
    <div className="session-body summary">
      <div className="summary-emoji">{accuracy === 100 ? "🏆" : accuracy >= 70 ? "🎉" : "💪"}</div>
      <h1>{title} complete</h1>
      <div className="summary-stats">
        <div className="stat stat-xp">
          <span className="stat-value">+{summary.xp}</span>
          <span className="stat-label">XP earned</span>
        </div>
        <div className="stat stat-accuracy">
          <span className="stat-value">{accuracy}%</span>
          <span className="stat-label">
            {summary.correct} of {summary.total} right
          </span>
        </div>
        <div className="stat stat-time">
          <span className="stat-value">
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </span>
          <span className="stat-label">Time</span>
        </div>
      </div>

      {goalMet ? (
        <div className={`streak-banner${goalWasMet ? "" : " is-new"}`}>
          <Icon name="flame" size={28} />
          <div>
            <strong>
              {streak} day{streak === 1 ? "" : "s"} streak
            </strong>
            <span>{goalWasMet ? "Today's goal was already in the bag." : "Daily goal reached. See you tomorrow!"}</span>
          </div>
        </div>
      ) : (
        <p className="muted">
          {xpToday} of {dailyGoal} XP today. {dailyGoal - xpToday} more to reach your daily goal.
        </p>
      )}

      <div className="summary-actions">
        <button className="button button-secondary" onClick={onAgain}>
          Go again
        </button>
        <button className="button button-primary" onClick={onExit} autoFocus>
          Continue
        </button>
      </div>
    </div>
  );
}

interface SessionProps {
  mode: ExerciseMode;
  onExit: () => void;
}

export function Session({ mode, onExit }: SessionProps) {
  const { words, targetLang, state, xpToday } = useStore();
  const { sessionLength, ttsFallback, dailyGoal } = state.settings;
  const info = MODES.find((m) => m.mode === mode) ?? MODES[0];
  const [round, setRound] = useState(0);
  const [summary, setSummary] = useState<{ result: SessionSummary; elapsedMs: number } | null>(null);

  // A session works from a snapshot of the glossary, taken when it starts.
  const [setup, setSetup] = useState(() => prepare());
  function prepare() {
    const options = {
      length: sessionLength,
      now: Date.now(),
      playable: (w: Word) => canPlay(w, targetLang, ttsFallback),
    };
    return {
      pool: words,
      queue: buildQueue(mode, words, options),
      matchWords: sessionWords(mode, words, options),
      startedAt: Date.now(),
      goalWasMet: xpToday >= dailyGoal,
    };
  }

  useEffect(() => stopPlayback, []);

  const startedAt = setup.startedAt;
  const finish = useCallback(
    (result: SessionSummary) => {
      stopPlayback();
      setSummary({ result, elapsedMs: Date.now() - startedAt });
    },
    [startedAt],
  );

  const again = () => {
    setSetup(prepare());
    setSummary(null);
    setRound((r) => r + 1);
  };

  let content: ReactNode;
  if (summary) {
    content = (
      <Summary
        title={info.title}
        summary={summary.result}
        elapsedMs={summary.elapsedMs}
        goalWasMet={setup.goalWasMet}
        onAgain={again}
        onExit={onExit}
      />
    );
  } else if (mode === "match") {
    content = <MatchGame key={round} words={setup.matchWords} onFinish={finish} onQuit={onExit} />;
  } else if (mode === "speed") {
    content = <SpeedGame key={round} pool={setup.pool} onFinish={finish} onQuit={onExit} />;
  } else if (setup.queue.length > 0) {
    content = <Quiz key={round} queue={setup.queue} pool={setup.pool} onFinish={finish} onQuit={onExit} />;
  } else {
    content = (
      <div className="session-body summary">
        <h1>Nothing to practise yet</h1>
        <p className="muted">Add some words to your glossary first.</p>
        <button className="button button-primary" onClick={onExit}>
          Back
        </button>
      </div>
    );
  }

  return <div className="session">{content}</div>;
}
