import type { SQLiteDatabase } from 'expo-sqlite';

import { emptyProgress } from '@/features/learning';
import { createId, nowISO } from '@/lib/id';
import { todayKey } from '@/lib/date';
import type { DailyActivity, QuizMode, QuizResult, WordProgress, WordStatus } from '@/types';

interface ProgressRow {
  word_id: string;
  status: WordStatus;
  level: number;
  review_count: number;
  correct_count: number;
  wrong_count: number;
  last_reviewed_at: string | null;
  next_review: string | null;
  is_favorite: number;
  favorited_at: string | null;
}

function toProgress(r: ProgressRow): WordProgress {
  return {
    wordId: r.word_id,
    status: r.status,
    level: r.level,
    reviewCount: r.review_count,
    correctCount: r.correct_count,
    wrongCount: r.wrong_count,
    lastReviewedAt: r.last_reviewed_at,
    nextReview: r.next_review,
    isFavorite: !!r.is_favorite,
    favoritedAt: r.favorited_at,
  };
}

/* ------------------------------------------------------------ progress */

export async function getProgressMap(db: SQLiteDatabase): Promise<Map<string, WordProgress>> {
  const rows = await db.getAllAsync<ProgressRow>('SELECT * FROM word_progress');
  return new Map(rows.map((r) => [r.word_id, toProgress(r)]));
}

export async function getProgress(db: SQLiteDatabase, wordId: string): Promise<WordProgress> {
  const r = await db.getFirstAsync<ProgressRow>('SELECT * FROM word_progress WHERE word_id = ?', wordId);
  return r ? toProgress(r) : emptyProgress(wordId);
}

export async function saveProgress(db: SQLiteDatabase, p: WordProgress): Promise<void> {
  await db.runAsync(
    `INSERT INTO word_progress (word_id, status, level, review_count, correct_count, wrong_count, last_reviewed_at, next_review, is_favorite, favorited_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(word_id) DO UPDATE SET status = excluded.status, level = excluded.level, review_count = excluded.review_count,
       correct_count = excluded.correct_count, wrong_count = excluded.wrong_count, last_reviewed_at = excluded.last_reviewed_at,
       next_review = excluded.next_review, is_favorite = excluded.is_favorite, favorited_at = excluded.favorited_at`,
    p.wordId,
    p.status,
    p.level,
    p.reviewCount,
    p.correctCount,
    p.wrongCount,
    p.lastReviewedAt,
    p.nextReview,
    p.isFavorite ? 1 : 0,
    p.favoritedAt,
  );
}

export async function setFavorite(db: SQLiteDatabase, wordId: string, favorite: boolean): Promise<void> {
  const p = await getProgress(db, wordId);
  await saveProgress(db, { ...p, isFavorite: favorite, favoritedAt: favorite ? nowISO() : null });
}

export async function listFavorites(db: SQLiteDatabase): Promise<WordProgress[]> {
  const rows = await db.getAllAsync<ProgressRow>('SELECT * FROM word_progress WHERE is_favorite = 1 ORDER BY favorited_at DESC');
  return rows.map(toProgress);
}

/** Clears learning progress but keeps favourites. */
export async function resetAllProgress(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM word_progress WHERE is_favorite = 0');
    await db.runAsync(
      `UPDATE word_progress SET status = 'new', level = 0, review_count = 0, correct_count = 0, wrong_count = 0, last_reviewed_at = NULL, next_review = NULL`,
    );
    await db.runAsync('DELETE FROM daily_activity');
  });
}

/* ------------------------------------------------------------ activity */

export async function bumpActivity(db: SQLiteDatabase, field: 'reviewed' | 'learned' | 'quiz_answered', by = 1, date = todayKey()): Promise<void> {
  await db.runAsync(
    `INSERT INTO daily_activity (date, ${field}) VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET ${field} = ${field} + excluded.${field}`,
    date,
    by,
  );
}

export async function listActivity(db: SQLiteDatabase): Promise<DailyActivity[]> {
  const rows = await db.getAllAsync<{ date: string; reviewed: number; learned: number; quiz_answered: number }>(
    'SELECT * FROM daily_activity ORDER BY date',
  );
  return rows.map((r) => ({ date: r.date, reviewed: r.reviewed, learned: r.learned, quizAnswered: r.quiz_answered }));
}

/* ------------------------------------------------------------ quizzes */

export async function saveQuizResult(
  db: SQLiteDatabase,
  input: { mode: QuizMode; categoryId: string | null; answers: readonly { wordId: string; correct: boolean }[] },
): Promise<QuizResult> {
  const result: QuizResult = {
    id: createId(),
    mode: input.mode,
    categoryId: input.categoryId,
    total: input.answers.length,
    correct: input.answers.filter((a) => a.correct).length,
    createdAt: nowISO(),
    date: todayKey(),
  };
  if (!result.total) return result;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO quiz_results (id, mode, category_id, total, correct, created_at, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      result.id,
      result.mode,
      result.categoryId,
      result.total,
      result.correct,
      result.createdAt,
      result.date,
    );
    for (const a of input.answers) {
      await db.runAsync('INSERT INTO quiz_answers (id, result_id, word_id, is_correct) VALUES (?, ?, ?, ?)', createId(), result.id, a.wordId, a.correct ? 1 : 0);
    }
    await bumpActivity(db, 'quiz_answered', result.total, result.date);
  });
  return result;
}

export async function listQuizResults(db: SQLiteDatabase, limit = 1000): Promise<QuizResult[]> {
  const rows = await db.getAllAsync<{ id: string; mode: QuizMode; category_id: string | null; total: number; correct: number; created_at: string; date: string }>(
    'SELECT * FROM quiz_results ORDER BY created_at DESC LIMIT ?',
    limit,
  );
  return rows.map((r) => ({ id: r.id, mode: r.mode, categoryId: r.category_id, total: r.total, correct: r.correct, createdAt: r.created_at, date: r.date }));
}

/** Words missed at least as often as they were answered correctly, most-missed first. */
export async function listMistakeWordIds(db: SQLiteDatabase, limit = 20): Promise<string[]> {
  const rows = await db.getAllAsync<{ word_id: string }>(
    `SELECT word_id FROM quiz_answers GROUP BY word_id
     HAVING SUM(1 - is_correct) > 0 AND SUM(1 - is_correct) >= SUM(is_correct)
     ORDER BY SUM(1 - is_correct) DESC, MAX(rowid) DESC LIMIT ?`,
    limit,
  );
  return rows.map((r) => r.word_id);
}

export async function clearQuizHistory(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('DELETE FROM quiz_answers; DELETE FROM quiz_results; UPDATE daily_activity SET quiz_answered = 0;');
}

export async function deleteAllData(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('DELETE FROM quiz_answers; DELETE FROM quiz_results; DELETE FROM daily_activity; DELETE FROM word_progress;');
}
