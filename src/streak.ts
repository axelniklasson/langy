import type { Progress } from "./types";

export const MAX_FREEZES = 2;
/** A freeze is earned each time the streak reaches a multiple of this many days. */
export const FREEZE_EVERY = 7;

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDay(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, delta: number): string {
  const date = parseDay(key);
  date.setDate(date.getDate() + delta);
  return dayKey(date);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000);
}

/**
 * Length of the streak as of `today`. A streak stays alive through today even if
 * today's goal is not reached yet. Frozen days bridge a gap but do not add to the count.
 */
export function currentStreak(progress: Progress, today: string): number {
  const done = new Set(progress.goalDays);
  const frozen = new Set(progress.frozenDays);
  let cursor = done.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (done.has(cursor) || frozen.has(cursor)) {
    if (done.has(cursor)) count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

/**
 * Spends streak freezes on the days missed since the last active day, when there are
 * enough of them to cover the whole gap. Called when the app opens.
 */
export function applyFreezes(progress: Progress, today: string): Progress {
  const active = [...progress.goalDays, ...progress.frozenDays].sort();
  const last = active[active.length - 1];
  if (!last) return progress;
  const missed = daysBetween(last, today) - 1;
  if (missed <= 0 || missed > progress.freezes) return progress;
  const frozenDays = [...progress.frozenDays];
  for (let i = 1; i <= missed; i++) frozenDays.push(addDays(last, i));
  return { ...progress, frozenDays, freezes: progress.freezes - missed };
}

/** Adds XP for `today` and updates goal days, longest streak and earned freezes. */
export function awardXp(progress: Progress, amount: number, dailyGoal: number, today: string): Progress {
  if (amount <= 0) return progress;
  const xpToday = (progress.xpByDay[today] ?? 0) + amount;
  let next: Progress = {
    ...progress,
    xpByDay: { ...progress.xpByDay, [today]: xpToday },
    totalXp: progress.totalXp + amount,
  };
  if (xpToday >= dailyGoal && !next.goalDays.includes(today)) {
    next = { ...next, goalDays: [...next.goalDays, today] };
    const streak = currentStreak(next, today);
    next.longestStreak = Math.max(next.longestStreak, streak);
    if (streak % FREEZE_EVERY === 0) next.freezes = Math.min(MAX_FREEZES, next.freezes + 1);
  }
  return next;
}
