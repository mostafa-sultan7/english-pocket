import { WORDS, getWord } from '../content';
import { seededRandom } from '../learning';
import { BLANK, buildQuestion, buildQuiz, fillBlank, pickDistractors } from '../quiz';

describe('fillBlank', () => {
  it('blanks exact matches case-insensitively', () => {
    expect(fillBlank('The deadline for the report is Friday.', 'deadline')?.sentence).toBe(`The ${BLANK} for the report is Friday.`);
    expect(fillBlank('Never mind, I found my keys.', 'never mind')?.sentence).toBe(`${BLANK}, I found my keys.`);
  });

  it('matches inflected words inside phrases', () => {
    expect(fillBlank('She turned down the job offer.', 'turn down')).toEqual({ sentence: `She ${BLANK} the job offer.`, matched: 'turned down' });
    expect(fillBlank('Stop beating around the bush.', 'beat around the bush')?.matched).toBe('beating around the bush');
    expect(fillBlank('Can you pick up some groceries?', 'grocery')?.matched).toBe('groceries');
    expect(fillBlank('Stop putting off your homework.', 'put off')?.matched).toBe('putting off');
  });

  it('handles apostrophes and hyphens', () => {
    expect(fillBlank('Pizza or pasta? — It’s up to you.', "it's up to you")?.matched).toBe('It’s up to you');
    expect(fillBlank('The site is more user-friendly now.', 'user-friendly')?.matched).toBe('user-friendly');
  });

  it('does not match inside other words', () => {
    expect(fillBlank('He is a candidate.', 'and')).toBeNull();
    expect(fillBlank('I have lived here since 2020.', 'present perfect')).toBeNull();
  });
});

describe('pickDistractors', () => {
  it('returns unique options that never include the answer', () => {
    const word = getWord('c3')!;
    const d = pickDistractors(word, WORDS, 'en-ar', 3, seededRandom(1));
    expect(d).toHaveLength(3);
    expect(d.map((w) => w.id)).not.toContain('c3');
    expect(new Set(d.map((w) => w.arabic)).size).toBe(3);
    // Same category and part of speech come first: lend is the other confused verb.
    expect(d.map((w) => w.id)).toEqual(expect.arrayContaining(['c4']));
  });
});

describe('buildQuestion', () => {
  it('builds each mode with the right answer at answerIndex', () => {
    const word = getWord('b1')!;
    for (const mode of ['mcq', 'en-ar', 'ar-en', 'fill'] as const) {
      const q = buildQuestion(word, WORDS, mode, seededRandom(7))!;
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      const expected = mode === 'en-ar' ? word.arabic : word.english;
      expect(q.options[q.answerIndex]).toBe(expected);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
    expect(buildQuestion(word, WORDS, 'ar-en', seededRandom(1))!.promptRtl).toBe(true);
    expect(buildQuestion(word, WORDS, 'en-ar', seededRandom(1))!.optionsRtl).toBe(true);
    expect(buildQuestion(word, WORDS, 'fill', seededRandom(1))!.prompt).toContain(BLANK);
  });

  it('returns null for fill when the word is not in its example', () => {
    expect(buildQuestion(getWord('g1')!, WORDS, 'fill', seededRandom(1))).toBeNull();
  });
});

describe('buildQuiz', () => {
  it('builds the requested number of distinct questions, reproducibly', () => {
    const a = buildQuiz(WORDS, WORDS, 'mcq', 10, seededRandom(42));
    expect(a).toHaveLength(10);
    expect(new Set(a.map((q) => q.wordId)).size).toBe(10);
    expect(buildQuiz(WORDS, WORDS, 'mcq', 10, seededRandom(42))).toEqual(a);
  });

  it('skips words that cannot be asked and stops at the pool size', () => {
    const grammar = WORDS.filter((w) => w.categoryId === 'grammar');
    const q = buildQuiz(grammar, WORDS, 'fill', 10, seededRandom(3));
    expect(q.length).toBeLessThan(grammar.length);
    expect(q.every((x) => x.prompt.includes(BLANK))).toBe(true);
  });
});
