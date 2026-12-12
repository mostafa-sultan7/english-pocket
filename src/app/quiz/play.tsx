import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Button, Card, EmptyState, FadeIn, LoadingView, ProgressBar, Ring, Row, Screen, SectionHeader, tap } from '@/components/ui';
import { ArabicText, WordList } from '@/components/words';
import { getProgressMap, saveQuizResult } from '@/db/repositories';
import { WORDS, getWord } from '@/features/content';
import { seededRandom } from '@/features/learning';
import { QUIZ_MODES, buildQuiz, modeTitle, scoreLabel } from '@/features/quiz';
import { useToday } from '@/hooks/useToday';
import { formatPercent } from '@/lib/format';
import { recordQuizMiss, resolveQuizPool, sourceLabel, type QuizSource } from '@/services/session';
import { useTheme } from '@/theme/ThemeProvider';
import type { QuizMode, QuizQuestion, Word, WordProgress } from '@/types';

interface Answer {
  wordId: string;
  correct: boolean;
}

export default function QuizPlay() {
  const params = useLocalSearchParams<{ mode?: string; source?: string; count?: string }>();
  const mode: QuizMode = QUIZ_MODES.some((m) => m.mode === params.mode) ? (params.mode as QuizMode) : 'mcq';
  const source = (params.source ?? 'all') as QuizSource;
  const count = Math.min(Math.max(Number(params.count) || 10, 1), 50);
  const db = useSQLiteContext();
  const today = useToday();
  const { colors, spacing, radius } = useTheme();

  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [finished, setFinished] = useState<{ progress: Map<string, WordProgress> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    try {
      const pool = await resolveQuizPool(db, source, today);
      setQuestions(buildQuiz(pool, WORDS, mode, count, seededRandom(Date.now())));
      setIndex(0);
      setSelected(null);
      setAnswers([]);
      setFinished(null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [db, source, today, mode, count]);

  useEffect(() => {
    void start();
  }, [start]);

  if (error) {
    return (
      <Screen>
        <EmptyState icon="alert-circle" title="Couldn’t start the quiz" message={error} actionLabel="Try again" onAction={start} />
      </Screen>
    );
  }
  if (!questions) return <LoadingView />;
  if (!questions.length) {
    return (
      <Screen>
        <EmptyState icon="help-circle" title="No questions available" message={`There are no words to ask from “${sourceLabel(source)}” in this mode.`} actionLabel="Back" onAction={() => router.back()} />
      </Screen>
    );
  }

  if (finished) {
    const correct = answers.filter((a) => a.correct).length;
    const missed = answers.filter((a) => !a.correct).map((a) => getWord(a.wordId)).filter((w): w is Word => !!w);
    const ratio = correct / answers.length;
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Results' }} />
        <FadeIn>
          <Card>
            <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md }}>
              <Ring progress={ratio} size={112} thickness={10} color={ratio >= 0.8 ? colors.success : ratio >= 0.5 ? colors.primary : colors.danger}>
                <AppText variant="title">{formatPercent(ratio)}</AppText>
              </Ring>
              <AppText variant="title" align="center">
                {scoreLabel(correct, answers.length)}
              </AppText>
              <AppText tone="muted" align="center">
                {correct} of {answers.length} correct · {modeTitle(mode)} · {sourceLabel(source)}
              </AppText>
            </View>
          </Card>
        </FadeIn>
        {missed.length ? (
          <>
            <SectionHeader title="Review these words" />
            <Card>
              <WordList words={missed} progress={finished.progress} />
            </Card>
          </>
        ) : null}
        <Button title="New quiz" icon="refresh" onPress={start} />
        <Button title="Done" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const q = questions[index]!;
  const answered = selected !== null;
  const isLast = index === questions.length - 1;

  const choose = (i: number) => {
    if (answered) return;
    tap();
    setSelected(i);
    const correct = i === q.answerIndex;
    setAnswers((a) => [...a, { wordId: q.wordId, correct }]);
    if (!correct) void recordQuizMiss(db, q.wordId, today).catch(() => undefined);
  };

  const next = async () => {
    if (!isLast) {
      setIndex((i) => i + 1);
      setSelected(null);
      return;
    }
    const categoryId = source.startsWith('cat:') ? source.slice(4) : null;
    try {
      await saveQuizResult(db, { mode, categoryId, answers });
      setFinished({ progress: await getProgressMap(db) });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const optionColors = (i: number) => {
    if (!answered) return { border: colors.border, bg: colors.surface, icon: null as null | 'checkmark-circle' | 'close-circle' };
    if (i === q.answerIndex) return { border: colors.success, bg: colors.successSoft, icon: 'checkmark-circle' as const };
    if (i === selected) return { border: colors.danger, bg: colors.dangerSoft, icon: 'close-circle' as const };
    return { border: colors.border, bg: colors.surface, icon: null };
  };

  return (
    <Screen
      footer={answered ? <Button title={isLast ? 'See results' : 'Next question'} icon={isLast ? 'flag' : 'arrow-forward'} onPress={next} fullWidth /> : undefined}
    >
      <Stack.Screen options={{ title: modeTitle(mode) }} />
      <View style={{ gap: spacing.xs }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <AppText variant="label" tone="muted">
            Question {index + 1} of {questions.length}
          </AppText>
          <AppText variant="label" tone="muted">
            {answers.filter((a) => a.correct).length} correct
          </AppText>
        </Row>
        <ProgressBar value={(index + (answered ? 1 : 0)) / questions.length} />
      </View>

      <FadeIn key={index}>
        <Card>
          <View style={{ gap: spacing.sm, paddingVertical: spacing.sm }}>
            {q.promptRtl ? (
              <ArabicText variant="title" align="center">
                {q.prompt}
              </ArabicText>
            ) : (
              <AppText variant={q.mode === 'en-ar' ? 'display' : 'heading'} align="center">
                {q.prompt}
              </AppText>
            )}
            <AppText variant="caption" tone="muted" align="center">
              {q.hint}
            </AppText>
          </View>
        </Card>
      </FadeIn>

      <View style={{ gap: spacing.sm }} accessibilityRole="radiogroup">
        {q.options.map((opt, i) => {
          const c = optionColors(i);
          return (
            <Pressable
              key={`${index}-${i}`}
              onPress={() => choose(i)}
              disabled={answered}
              accessibilityRole="radio"
              accessibilityState={{ selected: selected === i, disabled: answered }}
              accessibilityLabel={`Option ${i + 1}: ${opt}${answered && i === q.answerIndex ? ', correct answer' : answered && i === selected ? ', your answer, wrong' : ''}`}
              style={({ pressed }) => ({
                flexDirection: q.optionsRtl ? 'row-reverse' : 'row',
                alignItems: 'center',
                gap: spacing.md,
                minHeight: 56,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                borderRadius: radius.lg,
                borderWidth: 2,
                borderColor: c.border,
                backgroundColor: c.bg,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              {q.optionsRtl ? (
                <ArabicText variant="subheading" style={{ flex: 1 }}>
                  {opt}
                </ArabicText>
              ) : (
                <AppText variant="subheading" style={{ flex: 1 }}>
                  {opt}
                </AppText>
              )}
              {c.icon ? <Ionicons name={c.icon} size={22} color={c.icon === 'checkmark-circle' ? colors.success : colors.danger} /> : null}
            </Pressable>
          );
        })}
      </View>

      {answered ? (
        <FadeIn>
          <Card tone="alt">
            <AppText variant="subheading" tone={selected === q.answerIndex ? 'success' : 'danger'}>
              {selected === q.answerIndex ? 'Correct!' : q.optionsRtl ? 'Not quite. The answer is:' : `Not quite. The answer is “${q.options[q.answerIndex]}”.`}
            </AppText>
            {selected !== q.answerIndex && q.optionsRtl ? (
              <ArabicText variant="subheading" align="left" style={{ marginTop: spacing.xs }}>
                {q.options[q.answerIndex]}
              </ArabicText>
            ) : null}
            <AppText style={{ marginTop: spacing.xs }}>{q.explanation}</AppText>
          </Card>
        </FadeIn>
      ) : null}
    </Screen>
  );
}
