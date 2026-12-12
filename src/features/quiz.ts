import type { QuizMode, QuizQuestion, Word } from '@/types';

import { shuffle } from './learning';

export const QUIZ_MODES: readonly { mode: QuizMode; title: string; description: string; icon: string }[] = [
  { mode: 'mcq', title: 'Meaning', description: 'Read a definition, pick the word', icon: 'list' },
  { mode: 'en-ar', title: 'English → Arabic', description: 'Choose the Arabic translation', icon: 'arrow-forward' },
  { mode: 'ar-en', title: 'Arabic → English', description: 'Choose the English word', icon: 'arrow-back' },
  { mode: 'fill', title: 'Fill in the blank', description: 'Complete the example sentence', icon: 'create' },
];

export const BLANK = '_____';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Stem used to match inflected forms: give → giv(ing), grocery → grocer(ies). */
function stem(token: string): string {
  if (token.length > 3 && /[ey]$/i.test(token)) return token.slice(0, -1);
  return token;
}

/**
 * Replaces the word or phrase in its example sentence with a blank. Each word
 * of the phrase may be inflected (turn down → turned down, beat → beating).
 * Returns null when the phrase does not appear in the sentence.
 */
export function fillBlank(example: string, english: string): { sentence: string; matched: string } | null {
  const tokens = english.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  const body = tokens.map((t) => `${escapeRegExp(stem(t).replace(/[’']/g, "'")).replace(/'/g, "['’]")}[\\w'’-]*`).join('\\s+');
  const re = new RegExp(`(^|[^\\w'’-])(${body})(?![\\w])`, 'i');
  const m = re.exec(example);
  if (!m) return null;
  const start = m.index + m[1]!.length;
  const matched = m[2]!;
  return { sentence: example.slice(0, start) + BLANK + example.slice(start + matched.length), matched };
}

export function canAsk(word: Word, mode: QuizMode): boolean {
  return mode !== 'fill' || fillBlank(word.example, word.english) !== null;
}

function answerText(word: Word, mode: QuizMode): string {
  return mode === 'en-ar' ? word.arabic : word.english;
}

/**
 * Distractors come from the same category and part of speech where possible
 * (harder and more useful), then the same part of speech, then anything.
 * Duplicated answer texts are never offered twice.
 */
export function pickDistractors(word: Word, all: readonly Word[], mode: QuizMode, n: number, rand: () => number): Word[] {
  const correct = answerText(word, mode).toLowerCase();
  const seen = new Set([correct]);
  const tiers = [
    all.filter((w) => w.categoryId === word.categoryId && w.partOfSpeech === word.partOfSpeech),
    all.filter((w) => w.partOfSpeech === word.partOfSpeech),
    all.filter((w) => w.categoryId === word.categoryId),
    all,
  ];
  const out: Word[] = [];
  for (const tier of tiers) {
    for (const w of shuffle(tier, rand)) {
      if (out.length >= n) return out;
      const key = answerText(w, mode).toLowerCase();
      if (w.id === word.id || seen.has(key)) continue;
      seen.add(key);
      out.push(w);
    }
  }
  return out;
}

export function buildQuestion(word: Word, all: readonly Word[], mode: QuizMode, rand: () => number, optionCount = 4): QuizQuestion | null {
  const distractors = pickDistractors(word, all, mode, optionCount - 1, rand);
  if (distractors.length < 1) return null;
  const choices = shuffle([word, ...distractors], rand);
  const options = choices.map((w) => answerText(w, mode));
  const answerIndex = choices.findIndex((w) => w.id === word.id);
  switch (mode) {
    case 'mcq':
      return {
        wordId: word.id,
        mode,
        prompt: word.definition,
        hint: `Which ${word.partOfSpeech} matches this meaning?`,
        options,
        answerIndex,
        explanation: `“${word.english}” means: ${word.definition} Example: ${word.example}`,
        optionsRtl: false,
        promptRtl: false,
      };
    case 'en-ar':
      return {
        wordId: word.id,
        mode,
        prompt: word.english,
        hint: `${word.partOfSpeech} · /${word.pronunciation}/`,
        options,
        answerIndex,
        explanation: `“${word.english}” means: ${word.definition}`,
        optionsRtl: true,
        promptRtl: false,
      };
    case 'ar-en':
      return {
        wordId: word.id,
        mode,
        prompt: word.arabic,
        hint: `Choose the English ${word.partOfSpeech}`,
        options,
        answerIndex,
        explanation: `“${word.english}” means: ${word.definition} Example: ${word.example}`,
        optionsRtl: false,
        promptRtl: true,
      };
    case 'fill': {
      const blank = fillBlank(word.example, word.english);
      if (!blank) return null;
      const inflected = blank.matched.toLowerCase() !== word.english.toLowerCase();
      return {
        wordId: word.id,
        mode,
        prompt: blank.sentence,
        hint: inflected ? 'Options are shown in their base form.' : 'Choose the word that completes the sentence.',
        options,
        answerIndex,
        explanation: `${word.example}${inflected ? ` (“${word.english}” is used here as “${blank.matched}”.)` : ''} ${word.definition}`,
        optionsRtl: false,
        promptRtl: false,
      };
    }
  }
}

/**
 * Builds a quiz from `pool` (the words being tested) using `all` for
 * distractors. Words that cannot be asked in this mode are skipped.
 */
export function buildQuiz(pool: readonly Word[], all: readonly Word[], mode: QuizMode, count: number, rand: () => number): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  for (const w of shuffle(pool.filter((w) => canAsk(w, mode)), rand)) {
    if (out.length >= count) break;
    const q = buildQuestion(w, all, mode, rand);
    if (q) out.push(q);
  }
  return out;
}

export function scoreLabel(correct: number, total: number): string {
  if (!total) return 'No questions answered';
  const r = correct / total;
  if (r === 1) return 'Perfect score!';
  if (r >= 0.8) return 'Excellent work';
  if (r >= 0.6) return 'Good job, keep practising';
  return 'Keep going, review these words';
}

export function modeTitle(mode: QuizMode): string {
  return QUIZ_MODES.find((m) => m.mode === mode)?.title ?? mode;
}
