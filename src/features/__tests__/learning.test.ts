import type { WordProgress } from '@/types';

import { WORDS } from '../content';
import {
  LEARNED_LEVEL,
  applyReview,
  bestStreak,
  computeStreak,
  countByStatus,
  ensurePlan,
  extendPlan,
  markPlanDone,
  nextPlanWord,
  emptyProgress,
  isDue,
  markLearned,
  pickDailyWords,
  quizAccuracy,
  resetProgress,
} from '../learning';

const NOW = '2026-03-10T09:00:00.000Z';

describe('applyReview', () => {
  it('moves up the interval ladder when the word is known', () => {
    let p = emptyProgress('d1');
    p = applyReview(p, true, '2026-03-10', NOW);
    expect(p).toMatchObject({ level: 1, status: 'learning', nextReview: '2026-03-11', reviewCount: 1, correctCount: 1 });
    p = applyReview(p, true, '2026-03-11', NOW);
    expect(p.nextReview).toBe('2026-03-14');
    p = applyReview(p, true, '2026-03-14', NOW);
    expect(p.level).toBe(LEARNED_LEVEL);
    expect(p.status).toBe('learned');
    expect(p.nextReview).toBe('2026-03-21');
  });

  it('caps at the longest interval', () => {
    let p = emptyProgress('d1');
    for (let i = 0; i < 8; i++) p = applyReview(p, true, '2026-01-01', NOW);
    expect(p.level).toBe(5);
    expect(p.nextReview).toBe('2026-01-31');
  });

  it('drops back to level 1 when forgotten', () => {
    let p = markLearned(emptyProgress('d1'), '2026-03-10', NOW);
    p = applyReview(p, false, '2026-03-17', NOW);
    expect(p).toMatchObject({ level: 1, status: 'learning', nextReview: '2026-03-18', wrongCount: 1 });
  });

  it('reset keeps the favourite flag', () => {
    const p = { ...markLearned(emptyProgress('d1'), '2026-03-10', NOW), isFavorite: true, favoritedAt: NOW };
    expect(resetProgress(p)).toMatchObject({ status: 'new', level: 0, isFavorite: true, reviewCount: 0 });
  });
});

describe('isDue', () => {
  it('is true on or after the review date only for studied words', () => {
    const p = applyReview(emptyProgress('d1'), true, '2026-03-10', NOW);
    expect(isDue(p, '2026-03-10')).toBe(false);
    expect(isDue(p, '2026-03-11')).toBe(true);
    expect(isDue(emptyProgress('d1'), '2030-01-01')).toBe(false);
    expect(isDue(undefined, '2030-01-01')).toBe(false);
  });
});

describe('pickDailyWords', () => {
  const empty = new Map<string, WordProgress>();

  it('is deterministic for a day and starts with easier words', () => {
    const a = pickDailyWords(WORDS, empty, '2026-03-10', 10);
    expect(a).toEqual(pickDailyWords(WORDS, empty, '2026-03-10', 10));
    expect(a).toHaveLength(10);
    expect(new Set(a).size).toBe(10);
    const first = WORDS.find((w) => w.id === a[0]);
    expect(first?.difficulty).toBe('beginner');
    expect(pickDailyWords(WORDS, empty, '2026-03-11', 10)).not.toEqual(a);
  });

  it('puts due reviews first but always leaves room for new words', () => {
    const progress = new Map<string, WordProgress>();
    for (const w of WORDS.slice(0, 20)) progress.set(w.id, applyReview(emptyProgress(w.id), true, '2026-03-01', NOW));
    const picked = pickDailyWords(WORDS, progress, '2026-03-10', 5);
    expect(picked).toHaveLength(5);
    expect(picked.slice(0, 3).every((id) => progress.has(id))).toBe(true);
    expect(picked.slice(3).every((id) => !progress.has(id))).toBe(true);
  });

  it('fills with reviews when every word has been started', () => {
    const progress = new Map<string, WordProgress>();
    for (const w of WORDS) progress.set(w.id, applyReview(emptyProgress(w.id), true, '2026-03-01', NOW));
    expect(pickDailyWords(WORDS, progress, '2026-03-10', 7)).toHaveLength(7);
  });
});

describe('streaks', () => {
  it('counts back from today, or from yesterday when today is empty', () => {
    expect(computeStreak(['2026-03-08', '2026-03-09', '2026-03-10'], '2026-03-10')).toBe(3);
    expect(computeStreak(['2026-03-08', '2026-03-09'], '2026-03-10')).toBe(2);
    expect(computeStreak(['2026-03-07'], '2026-03-10')).toBe(0);
    expect(computeStreak([], '2026-03-10')).toBe(0);
  });

  it('finds the best run across month boundaries', () => {
    expect(bestStreak(['2026-01-30', '2026-01-31', '2026-02-01', '2026-02-05', '2026-02-06'])).toBe(3);
    expect(bestStreak([])).toBe(0);
  });
});

describe('stats', () => {
  it('computes accuracy over all answers', () => {
    expect(quizAccuracy([])).toBeNull();
    expect(quizAccuracy([{ total: 10, correct: 7 }, { total: 10, correct: 9 }])).toBe(0.8);
  });

  it('counts words by status', () => {
    const progress = new Map<string, WordProgress>([['d1', markLearned(emptyProgress('d1'), '2026-03-10', NOW)]]);
    const c = countByStatus(WORDS, progress);
    expect(c.learned).toBe(1);
    expect(c.new).toBe(WORDS.length - 1);
  });
});

describe('daily plan', () => {
  const empty = new Map<string, WordProgress>();


  it('keeps the stored plan for the same day and goal', () => {
    const p = ensurePlan(null, '2026-03-10', 5, WORDS, empty);
    expect(ensurePlan(p, '2026-03-10', 5, WORDS, empty)).toBe(p);
    expect(ensurePlan(p, '2026-03-11', 5, WORDS, empty).date).toBe('2026-03-11');
  });

  it('resizes when the goal changes, keeping finished words', () => {
    let p = ensurePlan(null, '2026-03-10', 5, WORDS, empty);
    p = markPlanDone(markPlanDone(p, p.wordIds[0]!), p.wordIds[1]!);
    const bigger = ensurePlan(p, '2026-03-10', 10, WORDS, empty);
    expect(bigger.wordIds).toHaveLength(10);
    expect(bigger.wordIds.slice(0, 5)).toEqual(p.wordIds);
    expect(bigger.doneIds).toEqual(p.doneIds);
    const smaller = ensurePlan(p, '2026-03-10', 3, WORDS, empty);
    expect(smaller.wordIds).toEqual(p.wordIds.slice(0, 3));
    const tiny = ensurePlan(p, '2026-03-10', 1, WORDS, empty);
    expect(tiny.wordIds).toEqual(p.doneIds);
  });

  it('walks through words and can be extended', () => {
    let p = ensurePlan(null, '2026-03-10', 2, WORDS, empty);
    expect(nextPlanWord(p)).toBe(p.wordIds[0]);
    p = markPlanDone(p, p.wordIds[0]!);
    p = markPlanDone(p, p.wordIds[1]!);
    expect(nextPlanWord(p)).toBeNull();
    const more = extendPlan(p, 3, WORDS, empty);
    expect(more.wordIds).toHaveLength(5);
    expect(new Set(more.wordIds).size).toBe(5);
    expect(nextPlanWord(more)).toBe(more.wordIds[2]);
  });
});
