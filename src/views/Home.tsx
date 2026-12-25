import { useMemo } from "react";
import { Icon } from "../components/Icon";
import { MASTERY_LEVELS, isDue, mastery, type Mastery } from "../srs";
import { useStore } from "../store";
import { MAX_FREEZES, addDays, parseDay } from "../streak";
import type { ExerciseMode } from "../types";

const HEATMAP_WEEKS = 14;

interface HomeProps {
  onStart: (mode: ExerciseMode) => void;
  onNavigate: (view: "glossary" | "practice") => void;
  onSeed: () => void;
}

function GoalRing({ value, goal, label }: { value: number; goal: number; label: string }) {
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
        <span>{label}</span>
      </div>
    </div>
  );
}

export function Home({ onStart, onNavigate, onSeed }: HomeProps) {
  const { words, state, streak, xpToday, today, sourceName, targetName, t } = useStore();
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
    const weekday = new Intl.DateTimeFormat(t.locale, { weekday: "short" });
    return Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i - 6);
      return {
        day,
        label: weekday.format(parseDay(day)).replace(".", ""),
        status: done.has(day) ? "done" : frozen.has(day) ? "frozen" : day === today ? "today" : "missed",
      };
    });
  }, [progress.goalDays, progress.frozenDays, today, t.locale]);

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

  let hint: string;
  if (!hasWords) hint = t.home.hintEmpty(targetName);
  else if (counts.due > 0) hint = t.home.hintDue(counts.due);
  else if (counts.byLevel.new > 0) hint = t.home.hintNew(counts.byLevel.new);
  else hint = t.home.hintCaughtUp;

  return (
    <div className="view">
      <section className="hero">
        <div className="hero-streak">
          <div className={`flame${streak > 0 ? " is-lit" : ""}`}>
            <Icon name="flame" size={52} />
          </div>
          <div>
            <div className="hero-number">{streak}</div>
            <div className="hero-caption">{t.home.streakCaption(streak)}</div>
          </div>
        </div>

        <div className="hero-main">
          <h1>{goalMet ? t.home.goalReached : streak > 0 ? t.home.keepStreak : t.home.learn(targetName, sourceName)}</h1>
          <p className="muted">{hint}</p>
          {hasWords ? (
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={() => onStart("lesson")}>
                {goalMet ? t.home.practiseMore : t.home.startLesson}
              </button>
              <button className="button button-secondary button-large" onClick={() => onNavigate("practice")}>
                {t.home.moreExercises}
              </button>
            </div>
          ) : (
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={onSeed}>
                <Icon name="cards" size={18} /> {t.seed.emptyAction}
              </button>
              <button className="button button-secondary button-large" onClick={() => onNavigate("glossary")}>
                <Icon name="plus" size={18} /> {t.home.addWords}
              </button>
            </div>
          )}
        </div>

        <GoalRing value={xpToday} goal={settings.dailyGoal} label={t.home.ofGoal(settings.dailyGoal)} />
      </section>

      <section className="card">
        <div className="card-title">
          <h2>{t.home.thisWeek}</h2>
          <span className="freezes" title={t.home.freezesHelp}>
            <Icon name="snow" size={16} /> {t.home.freezes(progress.freezes, MAX_FREEZES)}
          </span>
        </div>
        <div className="week">
          {week.map((d) => (
            <div key={d.day} className={`week-day is-${d.status}`}>
              <span className="week-dot">
                {d.status === "done" && <Icon name="check" size={18} />}
                {d.status === "frozen" && <Icon name="snow" size={18} />}
              </span>
              <span className="week-label">{d.day === today ? t.home.today : d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="stats">
        <div className="stat">
          <span className="stat-value">{words.length}</span>
          <span className="stat-label">{t.home.statWords}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{counts.byLevel.mastered}</span>
          <span className="stat-label">{t.home.statMastered}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{progress.totalXp}</span>
          <span className="stat-label">{t.home.statTotalXp}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{Math.max(progress.longestStreak, streak)}</span>
          <span className="stat-label">{t.home.statLongest}</span>
        </div>
      </section>

      {hasWords && (
        <section className="card">
          <div className="card-title">
            <h2>{t.home.progress}</h2>
            <button className="link" onClick={() => onNavigate("glossary")}>
              {t.home.openGlossary}
            </button>
          </div>
          <div className="mastery-bar" role="img" aria-label={t.home.byLevel}>
            {MASTERY_LEVELS.filter((level) => counts.byLevel[level] > 0).map((level) => (
              <div key={level} className={`mastery-segment pill-${level}`} style={{ flexGrow: counts.byLevel[level] }} />
            ))}
          </div>
          <div className="mastery-legend">
            {MASTERY_LEVELS.map((level) => (
              <span key={level}>
                <i className={`legend-dot pill-${level}`} />
                {t.mastery[level]} <b>{counts.byLevel[level]}</b>
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-title">
          <h2>{t.home.activity}</h2>
          <span className="muted">{t.home.sessions(progress.sessions)}</span>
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
