import { addDays, compareKeys, diffDays, type DateKey } from '@/lib/date';
import type { DailyActivity, QuizResult, Word, WordProgress } from '@/types';

/** Days until the next review after reaching each level (level 1 → 1 day, … level 5 → 30 days). */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;
/** A word counts as learned once it has been recalled correctly this many times in a row. */
export const LEARNED_LEVEL = 3;

export function emptyProgress(wordId: string): WordProgress {
  return {
    wordId,
    status: 'new',
    level: 0,
    reviewCount: 0,
    correctCount: 0,
    wrongCount: 0,
    lastReviewedAt: null,
    nextReview: null,
    isFavorite: false,
    favoritedAt: null,
  };
}

export function intervalForLevel(level: number): number {
  const i = Math.min(Math.max(level, 1), REVIEW_INTERVALS.length) - 1;
  return REVIEW_INTERVALS[i]!;
}

/**
 * Applies one review. Knowing the word moves it up a level and pushes the next
 * review further out; not knowing it drops it back to level 1 (review tomorrow).
 */
export function applyReview(p: WordProgress, knew: boolean, today: DateKey, nowIso: string): WordProgress {
  const level = knew ? Math.min(p.level + 1, REVIEW_INTERVALS.length) : 1;
  return {
    ...p,
    level,
    status: level >= LEARNED_LEVEL ? 'learned' : 'learning',
    reviewCount: p.reviewCount + 1,
    correctCount: p.correctCount + (knew ? 1 : 0),
    wrongCount: p.wrongCount + (knew ? 0 : 1),
    lastReviewedAt: nowIso,
    nextReview: addDays(today, intervalForLevel(level)),
  };
}

/** Marks a word learned straight away (the learner already knows it). */
export function markLearned(p: WordProgress, today: DateKey, nowIso: string): WordProgress {
  const level = Math.max(p.level, LEARNED_LEVEL);
  return { ...p, level, status: 'learned', lastReviewedAt: nowIso, nextReview: addDays(today, intervalForLevel(level)) };
}

export function resetProgress(p: WordProgress): WordProgress {
  return { ...emptyProgress(p.wordId), isFavorite: p.isFavorite, favoritedAt: p.favoritedAt };
}

export function isDue(p: WordProgress | undefined, today: DateKey): boolean {
  return !!p && p.status !== 'new' && !!p.nextReview && compareKeys(p.nextReview, today) <= 0;
}

/** Small deterministic PRNG so a day's selection is stable and testable. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const DIFF_ORDER = { beginner: 0, intermediate: 1, advanced: 2 } as const;

/**
 * Picks today's session: words due for review first (most overdue first),
 * then new words, easier levels before harder ones, shuffled per day.
 * The result is deterministic for a given date and progress.
 */
export function pickDailyWords(
  words: readonly Word[],
  progress: ReadonlyMap<string, WordProgress>,
  today: DateKey,
  count: number,
): string[] {
  const due = words
    .filter((w) => isDue(progress.get(w.id), today))
    .sort((a, b) => compareKeys(progress.get(a.id)!.nextReview!, progress.get(b.id)!.nextReview!) || a.id.localeCompare(b.id))
    .map((w) => w.id);
  const rand = seededRandom(hashString(today));
  const fresh = shuffle(
    words.filter((w) => (progress.get(w.id)?.status ?? 'new') === 'new'),
    rand,
  )
    .sort((a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty])
    .map((w) => w.id);
  // Always leave room for a couple of new words so a review backlog never blocks progress.
  const minNew = Math.min(2, fresh.length, count);
  const reviews = due.slice(0, count - minNew);
  const picked = [...reviews, ...fresh.slice(0, count - reviews.length)];
  if (picked.length < count) picked.push(...due.slice(reviews.length, reviews.length + count - picked.length));
  return picked;
}

/**
 * Consecutive days with any learning activity, ending today, or yesterday if
 * nothing has been done yet today (so the streak isn't shown as broken mid-day).
 */
export function computeStreak(activeDates: readonly DateKey[], today: DateKey): number {
  const set = new Set(activeDates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function bestStreak(activeDates: readonly DateKey[]): number {
  const sorted = [...new Set(activeDates)].sort(compareKeys);
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && diffDays(sorted[i - 1]!, sorted[i]!) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

export function isActiveDay(a: DailyActivity): boolean {
  return a.reviewed + a.learned + a.quizAnswered > 0;
}

/** Overall quiz accuracy as a 0…1 ratio, or null with no answers yet. */
export function quizAccuracy(results: readonly Pick<QuizResult, 'total' | 'correct'>[]): number | null {
  const total = results.reduce((s, r) => s + r.total, 0);
  if (!total) return null;
  return results.reduce((s, r) => s + r.correct, 0) / total;
}

export function countByStatus(words: readonly Word[], progress: ReadonlyMap<string, WordProgress>) {
  const counts = { new: 0, learning: 0, learned: 0 };
  for (const w of words) counts[progress.get(w.id)?.status ?? 'new'] += 1;
  return counts;
}

/** Today's learning session, persisted so it stays stable through the day. */
export interface DailyPlan {
  date: DateKey;
  wordIds: string[];
  doneIds: string[];
}

/**
 * Returns the plan for `today`: the stored one if still valid, a resized one
 * if the daily goal changed (keeping words already done), or a fresh one.
 */
export function ensurePlan(
  stored: DailyPlan | null,
  today: DateKey,
  goal: number,
  words: readonly Word[],
  progress: ReadonlyMap<string, WordProgress>,
): DailyPlan {
  if (!stored || stored.date !== today) {
    return { date: today, wordIds: pickDailyWords(words, progress, today, goal), doneIds: [] };
  }
  if (stored.wordIds.length === goal) return stored;
  const done = stored.doneIds.filter((id) => stored.wordIds.includes(id));
  if (done.length >= goal) return { ...stored, wordIds: done, doneIds: done };
  const pending = stored.wordIds.filter((id) => !done.includes(id));
  const extra = pickDailyWords(
    words.filter((w) => !stored.wordIds.includes(w.id)),
    progress,
    today,
    Math.max(0, goal - done.length - pending.length),
  );
  return { ...stored, wordIds: [...done, ...pending, ...extra].slice(0, goal), doneIds: done };
}

/** Adds another batch of words after the day's goal is complete. */
export function extendPlan(plan: DailyPlan, n: number, words: readonly Word[], progress: ReadonlyMap<string, WordProgress>): DailyPlan {
  const extra = pickDailyWords(
    words.filter((w) => !plan.wordIds.includes(w.id)),
    progress,
    plan.date,
    n,
  );
  return { ...plan, wordIds: [...plan.wordIds, ...extra] };
}

export function markPlanDone(plan: DailyPlan, wordId: string): DailyPlan {
  return plan.doneIds.includes(wordId) ? plan : { ...plan, doneIds: [...plan.doneIds, wordId] };
}

export function nextPlanWord(plan: DailyPlan): string | null {
  return plan.wordIds.find((id) => !plan.doneIds.includes(id)) ?? null;
}
