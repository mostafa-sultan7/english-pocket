import { CATEGORIES, WORDS, getCategory, normalizeArabic, searchWords, wordsInCategory } from '../content';
import { canAsk } from '../quiz';

describe('static content', () => {
  it('has unique ids and every word belongs to a known category', () => {
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(CATEGORIES.length);
    for (const w of WORDS) expect(getCategory(w.categoryId)).toBeDefined();
  });

  it('fills every field of every word', () => {
    for (const w of WORDS) {
      for (const key of ['english', 'arabic', 'definition', 'example', 'partOfSpeech', 'pronunciation'] as const) {
        expect(w[key].trim().length).toBeGreaterThan(0);
      }
      expect(['beginner', 'intermediate', 'advanced']).toContain(w.difficulty);
      expect(/[؀-ۿ]/.test(w.arabic)).toBe(true);
    }
  });

  it('covers all ten required categories with at least eight words each', () => {
    expect(CATEGORIES).toHaveLength(10);
    for (const c of CATEGORIES) expect(wordsInCategory(c.id).length).toBeGreaterThanOrEqual(8);
  });

  it('uses the headword in the example for every non-grammar entry', () => {
    const missing = WORDS.filter((w) => w.categoryId !== 'grammar' && !canAsk(w, 'fill')).map((w) => w.english);
    expect(missing).toEqual([]);
  });
});

describe('normalizeArabic', () => {
  it('strips diacritics and folds letter variants', () => {
    expect(normalizeArabic('مُرهَق')).toBe('مرهق');
    expect(normalizeArabic('أقل')).toBe('اقل');
    expect(normalizeArabic('فاتورة')).toBe('فاتوره');
    expect(normalizeArabic('إلى')).toBe('الي');
  });
});

describe('searchWords', () => {
  it('ranks exact and prefix matches first', () => {
    const r = searchWords(WORDS, { query: 'dead' });
    expect(r[0]?.english).toBe('deadline');
  });

  it('finds words by Arabic without diacritics', () => {
    expect(searchWords(WORDS, { query: 'مرهق' }).map((w) => w.english)).toContain('exhausted');
    expect(searchWords(WORDS, { query: 'فاتوره' }).map((w) => w.english)).toContain('invoice');
  });

  it('matches definitions and respects filters', () => {
    expect(searchWords(WORDS, { query: 'extremely tired' }).map((w) => w.id)).toEqual(['d5']);
    const advancedIdioms = searchWords(WORDS, { categoryId: 'idioms', difficulty: 'advanced' });
    expect(advancedIdioms.length).toBeGreaterThan(0);
    expect(advancedIdioms.every((w) => w.categoryId === 'idioms' && w.difficulty === 'advanced')).toBe(true);
  });

  it('returns nothing for unknown text', () => {
    expect(searchWords(WORDS, { query: 'zzzzqx' })).toEqual([]);
  });
});
