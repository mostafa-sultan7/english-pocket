export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export interface Category {
  id: string;
  name: string;
  arabic: string;
  icon: string;
  color: string;
}

export interface Word {
  id: string;
  english: string;
  arabic: string;
  definition: string;
  example: string;
  categoryId: string;
  difficulty: Difficulty;
  partOfSpeech: string;
  pronunciation: string;
}

export type WordStatus = 'new' | 'learning' | 'learned';

/** Learning state for one word. Words without a stored row are `new`. */
export interface WordProgress {
  wordId: string;
  status: WordStatus;
  /** Spaced-repetition step, 0 … REVIEW_INTERVALS.length. */
  level: number;
  reviewCount: number;
  correctCount: number;
  wrongCount: number;
  lastReviewedAt: string | null;
  nextReview: string | null;
  isFavorite: boolean;
  favoritedAt: string | null;
}

export type QuizMode = 'mcq' | 'en-ar' | 'ar-en' | 'fill';

export interface QuizQuestion {
  wordId: string;
  mode: QuizMode;
  prompt: string;
  /** Extra line under the prompt (e.g. part of speech). */
  hint: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  /** Options are Arabic and should be laid out right-to-left. */
  optionsRtl: boolean;
  promptRtl: boolean;
}

export interface QuizResult {
  id: string;
  mode: QuizMode;
  categoryId: string | null;
  total: number;
  correct: number;
  createdAt: string;
  date: string;
}

export interface DailyActivity {
  date: string;
  reviewed: number;
  learned: number;
  quizAnswered: number;
}
