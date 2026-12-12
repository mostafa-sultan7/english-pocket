import { useSQLiteContext } from 'expo-sqlite';

import { getProgressMap, listActivity, listQuizResults } from '@/db/repositories';
import { WORDS } from '@/features/content';
import { bestStreak, computeStreak, countByStatus, isActiveDay, isDue, quizAccuracy } from '@/features/learning';
import { useFocusData } from '@/hooks/useAsync';
import type { DailyActivity, QuizResult, WordProgress } from '@/types';

export interface LearningOverview {
  progress: Map<string, WordProgress>;
  counts: { new: number; learning: number; learned: number };
  dueCount: number;
  favorites: number;
  activity: DailyActivity[];
  todayActivity: DailyActivity;
  streak: number;
  bestStreak: number;
  quizResults: QuizResult[];
  accuracy: number | null;
}

/** Everything the dashboard-style screens need, reloaded whenever they regain focus. */
export function useLearningOverview(today: string) {
  const db = useSQLiteContext();
  return useFocusData<LearningOverview>(async () => {
    const [progress, activity, quizResults] = await Promise.all([getProgressMap(db), listActivity(db), listQuizResults(db)]);
    const active = activity.filter(isActiveDay).map((a) => a.date);
    let dueCount = 0;
    let favorites = 0;
    for (const p of progress.values()) {
      if (isDue(p, today)) dueCount += 1;
      if (p.isFavorite) favorites += 1;
    }
    return {
      progress,
      counts: countByStatus(WORDS, progress),
      dueCount,
      favorites,
      activity,
      todayActivity: activity.find((a) => a.date === today) ?? { date: today, reviewed: 0, learned: 0, quizAnswered: 0 },
      streak: computeStreak(active, today),
      bestStreak: bestStreak(active),
      quizResults,
      accuracy: quizAccuracy(quizResults),
    };
  }, [db, today]);
}

/** Just the progress map, for list screens. */
export function useProgressMap() {
  const db = useSQLiteContext();
  return useFocusData(() => getProgressMap(db), [db]);
}
