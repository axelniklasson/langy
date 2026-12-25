import { useMemo } from "react";
import { Icon } from "../components/Icon";
import { MASTERY_LABEL, isDue, mastery, type Mastery } from "../srs";
import { useStore } from "../store";
import { MAX_FREEZES, addDays, parseDay } from "../streak";
import type { ExerciseMode } from "../types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HEATMAP_WEEKS = 14;
const LEVELS: Mastery[] = ["new", "learning", "familiar", "mastered"];

interface HomeProps {
  onStart: (mode: ExerciseMode) => void;
  onNavigate: (view: "glossary" | "practice") => void;
}

function GoalRing({ value, goal }: { value: number; goal: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const fraction = Math.min(1, value / goal);
  return (
    <div className={`goal-ring${fraction >= 1 ? " is-complete" : ""}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="goal-ring-track" cx="60" cy="60" r={radius} />
        <circle
          className="goal-ring-fill"
          cx="60"
          cy="60"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
        />
      </svg>
      <div className="goal-ring-label">
        <strong>{value}</strong>
        <span>of {goal} XP</span>
      </div>
    </div>
  );
}

export function Home({ onStart, onNavigate }: HomeProps) {
  const { words, state, streak, xpToday, today, sourceLang, targetLang } = useStore();
  const { progress, settings } = state;

  const counts = useMemo(() => {
    const now = Date.now();
    const byLevel: Record<Mastery, number> = { new: 0, learning: 0, familiar: 0, mastered: 0 };
    let due = 0;
    for (const word of words) {
      const level = mastery(word);
      byLevel[level]++;
      if (level !== "new" && isDue(word, now)) due++;
    }
    return { byLevel, due };
  }, [words]);

  const week = useMemo(() => {
    const done = new Set(progress.goalDays);
    const frozen = new Set(progress.frozenDays);
    return Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i - 6);
      return {
        day,
        label: WEEKDAYS[parseDay(day).getDay()],
        status: done.has(day) ? "done" : frozen.has(day) ? "frozen" : day === today ? "today" : "missed",
      };
    });
  }, [progress.goalDays, progress.frozenDays, today]);

  const heatmap = useMemo(() => {
    // Columns are weeks starting on Monday, ending with the current week.
    const mondayOffset = (parseDay(today).getDay() + 6) % 7;
    const start = addDays(today, -mondayOffset - (HEATMAP_WEEKS - 1) * 7);
    return Array.from({ length: HEATMAP_WEEKS * 7 }, (_, i) => {
      const day = addDays(start, i);
      const xp = progress.xpByDay[day] ?? 0;
      const level = day > today ? "future" : xp === 0 ? 0 : xp < settings.dailyGoal ? 1 : xp < settings.dailyGoal * 2 ? 2 : 3;
      return { day, xp, level };
    });
  }, [progress.xpByDay, settings.dailyGoal, today]);

  const goalMet = xpToday >= settings.dailyGoal;
  const hasWords = words.length > 0;

  let lessonHint: string;
  if (!hasWords) lessonHint = `Start by adding a few ${targetLang.name} words to your glossary.`;
  else if (counts.due > 0) lessonHint = `${counts.due} ${counts.due === 1 ? "word is" : "words are"} due for review.`;
  else if (counts.byLevel.new > 0) lessonHint = `${counts.byLevel.new} new ${counts.byLevel.new === 1 ? "word" : "words"} waiting to be learned.`;
  else lessonHint = "You're all caught up. Extra practice never hurts.";

  return (
    <div className="view">
      <section className="hero">
        <div className="hero-streak">
          <div className={`flame${streak > 0 ? " is-lit" : ""}`}>
            <Icon name="flame" size={56} />
          </div>
          <div>
            <div className="hero-number">{streak}</div>
            <div className="hero-caption">day streak</div>
          </div>
        </div>

        <div className="hero-main">
          <h1>
            {goalMet
              ? "Goal reached today!"
              : streak > 0
                ? "Keep the streak alive"
                : `Learn ${targetLang.name} from ${sourceLang.name}`}
          </h1>
          <p className="muted">{lessonHint}</p>
          {hasWords ? (
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={() => onStart("lesson")}>
                {goalMet ? "Practise more" : "Start lesson"}
              </button>
              <button className="button button-secondary button-large" onClick={() => onNavigate("practice")}>
                More exercises
              </button>
            </div>
          ) : (
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={() => onNavigate("glossary")}>
                <Icon name="plus" /> Add words
              </button>
            </div>
          )}
        </div>

        <GoalRing value={xpToday} goal={settings.dailyGoal} />
      </section>

      <section className="card">
        <div className="card-title">
          <h2>This week</h2>
          <span className="freezes" title="A streak freeze covers one missed day. You earn one for every 7-day streak.">
            <Icon name="snow" size={16} /> {progress.freezes} of {MAX_FREEZES} streak freezes
          </span>
        </div>
        <div className="week">
          {week.map((d) => (
            <div key={d.day} className={`week-day is-${d.status}`}>
              <span className="week-dot">
                {d.status === "done" && <Icon name="check" size={18} />}
                {d.status === "frozen" && <Icon name="snow" size={18} />}
              </span>
              <span className="week-label">{d.day === today ? "Today" : d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="stats">
        <div className="stat">
          <span className="stat-value">{words.length}</span>
          <span className="stat-label">Words</span>
        </div>
        <div className="stat">
          <span className="stat-value">{counts.byLevel.mastered}</span>
          <span className="stat-label">Mastered</span>
        </div>
        <div className="stat">
          <span className="stat-value">{progress.totalXp}</span>
          <span className="stat-label">Total XP</span>
        </div>
        <div className="stat">
          <span className="stat-value">{Math.max(progress.longestStreak, streak)}</span>
          <span className="stat-label">Longest streak</span>
        </div>
      </section>

      {hasWords && (
        <section className="card">
          <div className="card-title">
            <h2>Glossary progress</h2>
            <button className="link" onClick={() => onNavigate("glossary")}>
              Open glossary
            </button>
          </div>
          <div className="mastery-bar" role="img" aria-label="Words by level">
            {LEVELS.filter((level) => counts.byLevel[level] > 0).map((level) => (
              <div key={level} className={`mastery-segment pill-${level}`} style={{ flexGrow: counts.byLevel[level] }} />
            ))}
          </div>
          <div className="mastery-legend">
            {LEVELS.map((level) => (
              <span key={level}>
                <i className={`legend-dot pill-${level}`} /> {MASTERY_LABEL[level]} <b>{counts.byLevel[level]}</b>
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-title">
          <h2>Activity</h2>
          <span className="muted">{progress.sessions} sessions completed</span>
        </div>
        <div className="heatmap" style={{ gridTemplateColumns: `repeat(${HEATMAP_WEEKS}, 1fr)` }}>
          {heatmap.map((cell) => (
            <span
              key={cell.day}
              className={`heat heat-${cell.level}${cell.day === today ? " is-today" : ""}`}
              title={cell.level === "future" ? undefined : `${cell.day}: ${cell.xp} XP`}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
