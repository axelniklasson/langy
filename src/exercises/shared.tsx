import type { ReactNode } from "react";
import { Icon } from "../components/Icon";
import type { SessionItem } from "../session";
import type { Verdict, Word } from "../types";

export interface AnswerDetail {
  /** Extra line for the feedback panel, e.g. a spelling reminder. */
  note?: string;
  /** Self-graded exercises have already shown the answer, so move straight on. */
  skipFeedback?: boolean;
}

export interface ExerciseProps {
  item: SessionItem;
  /** Every word in the course, used for wrong options. */
  pool: Word[];
  /** True once answered, while the feedback panel is showing. */
  locked: boolean;
  onAnswer: (verdict: Verdict, detail?: AnswerDetail) => void;
}

export interface SessionSummary {
  correct: number;
  total: number;
  xp: number;
}

interface SessionBarProps {
  /** 0 to 1. */
  progress: number;
  onQuit: () => void;
  children?: ReactNode;
}

export function SessionBar({ progress, onQuit, children }: SessionBarProps) {
  return (
    <header className="session-bar">
      <button className="icon-button" onClick={onQuit} aria-label="End session">
        <Icon name="close" />
      </button>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }} />
      </div>
      {children}
    </header>
  );
}
