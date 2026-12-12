import type { SQLiteDatabase } from 'expo-sqlite';

import { bumpActivity, getProgress, getProgressMap, listMistakeWordIds, saveProgress } from '@/db/repositories';
import { CATEGORIES, WORDS, getWord } from '@/features/content';
import { applyReview, ensurePlan, markLearned, type DailyPlan } from '@/features/learning';
import { nowISO } from '@/lib/id';
import { readJSON, writeJSON } from '@/lib/storage';
import type { Word, WordProgress } from '@/types';

const PLAN_KEY = 'dailyPlan';

export async function loadPlan(db: SQLiteDatabase, today: string, goal: number): Promise<{ plan: DailyPlan; progress: Map<string, WordProgress> }> {
  const [stored, progress] = await Promise.all([readJSON<DailyPlan | null>(PLAN_KEY, null), getProgressMap(db)]);
  const valid = stored && Array.isArray(stored.wordIds) && Array.isArray(stored.doneIds) ? stored : null;
  const plan = ensurePlan(valid, today, goal, WORDS, progress);
  if (plan !== stored) await writeJSON(PLAN_KEY, plan);
  return { plan, progress };
}

export async function savePlan(plan: DailyPlan): Promise<void> {
  await writeJSON(PLAN_KEY, plan);
}

export async function clearPlan(): Promise<void> {
  await writeJSON(PLAN_KEY, null);
}

/** Where quiz questions come from. `cat:<id>` selects one category. */
export type QuizSource = 'all' | 'studied' | 'today' | 'favorites' | 'mistakes' | `cat:${string}`;

export const QUIZ_SOURCES: readonly { value: QuizSource; label: string; description?: string }[] = [
  { value: 'all', label: 'All words' },
  { value: 'studied', label: 'Words I’ve studied', description: 'Learning and learned words' },
  { value: 'today', label: 'Today’s words', description: 'From your daily session' },
  { value: 'favorites', label: 'Favorites' },
  { value: 'mistakes', label: 'Mistakes to review', description: 'Words you often miss in quizzes' },
  ...CATEGORIES.map((c) => ({ value: `cat:${c.id}` as QuizSource, label: c.name })),
];

export function sourceLabel(source: string): string {
  return QUIZ_SOURCES.find((s) => s.value === source)?.label ?? 'All words';
}

export async function resolveQuizPool(db: SQLiteDatabase, source: QuizSource, today: string): Promise<Word[]> {
  if (source === 'all') return WORDS;
  if (source.startsWith('cat:')) return WORDS.filter((w) => `cat:${w.categoryId}` === source);
  if (source === 'mistakes') return (await listMistakeWordIds(db, 40)).map((id) => getWord(id)).filter((w): w is Word => !!w);
  if (source === 'today') {
    const plan = await readJSON<DailyPlan | null>(PLAN_KEY, null);
    if (!plan || plan.date !== today) return [];
    return plan.wordIds.map((id) => getWord(id)).filter((w): w is Word => !!w);
  }
  const progress = await getProgressMap(db);
  if (source === 'favorites') return WORDS.filter((w) => progress.get(w.id)?.isFavorite);
  return WORDS.filter((w) => (progress.get(w.id)?.status ?? 'new') !== 'new');
}

/** Records a flashcard answer: updates spaced repetition and today's activity. */
export async function recordReview(db: SQLiteDatabase, wordId: string, knew: boolean, today: string): Promise<WordProgress> {
  const before = await getProgress(db, wordId);
  const after = applyReview(before, knew, today, nowISO());
  await db.withTransactionAsync(async () => {
    await saveProgress(db, after);
    await bumpActivity(db, 'reviewed', 1, today);
    if (after.status === 'learned' && before.status !== 'learned') await bumpActivity(db, 'learned', 1, today);
  });
  return after;
}

export async function recordMarkLearned(db: SQLiteDatabase, wordId: string, today: string): Promise<WordProgress> {
  const before = await getProgress(db, wordId);
  const after = markLearned(before, today, nowISO());
  await db.withTransactionAsync(async () => {
    await saveProgress(db, after);
    if (before.status !== 'learned') await bumpActivity(db, 'learned', 1, today);
  });
  return after;
}

/** A missed quiz answer sends a studied word back into tomorrow's review. */
export async function recordQuizMiss(db: SQLiteDatabase, wordId: string, today: string): Promise<void> {
  const p = await getProgress(db, wordId);
  if (p.status === 'new') return;
  await saveProgress(db, applyReview(p, false, today, nowISO()));
}
