import categoriesJson from '@/data/categories.json';
import wordsJson from '@/data/words.json';
import type { Category, Difficulty, Word } from '@/types';

export const CATEGORIES = categoriesJson as Category[];
export const WORDS = wordsJson as Word[];

const wordIndex = new Map(WORDS.map((w) => [w.id, w]));
const categoryIndex = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getWord(id: string): Word | undefined {
  return wordIndex.get(id);
}

export function getCategory(id: string): Category | undefined {
  return categoryIndex.get(id);
}

export function wordsInCategory(categoryId: string, words: readonly Word[] = WORDS): Word[] {
  return words.filter((w) => w.categoryId === categoryId);
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

/**
 * Normalises Arabic for matching: strips diacritics and tatweel and folds the
 * common letter variants (أ إ آ → ا, ة → ه, ى → ي) so a search without
 * harakat still finds the word.
 */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

function normalize(text: string): string {
  return normalizeArabic(text.toLowerCase()).replace(/[’']/g, "'").trim();
}

export interface WordFilter {
  query?: string;
  categoryId?: string | null;
  difficulty?: Difficulty | null;
}

/** Search English, Arabic and definitions. Exact and prefix matches on the headword rank first. */
export function searchWords(words: readonly Word[], filter: WordFilter): Word[] {
  const q = normalize(filter.query ?? '');
  const pool = words.filter(
    (w) => (!filter.categoryId || w.categoryId === filter.categoryId) && (!filter.difficulty || w.difficulty === filter.difficulty),
  );
  if (!q) return [...pool].sort((a, b) => a.english.localeCompare(b.english));
  const scored: { w: Word; score: number }[] = [];
  for (const w of pool) {
    const en = normalize(w.english);
    const ar = normalize(w.arabic);
    let score = 0;
    if (en === q || ar === q) score = 100;
    else if (en.startsWith(q)) score = 80;
    else if (en.includes(q) || ar.includes(q)) score = 60;
    else if (normalize(w.definition).includes(q)) score = 30;
    else if (normalize(w.example).includes(q)) score = 10;
    if (score) scored.push({ w, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.w.english.localeCompare(b.w.english)).map((s) => s.w);
}
