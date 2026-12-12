import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Button, Card, Divider, ListRow, LoadingView, Row, Screen, SectionHeader, SegmentedControl, SelectField, StatCard, type IconName } from '@/components/ui';
import { getCategory } from '@/features/content';
import { QUIZ_MODES, canAsk, modeTitle } from '@/features/quiz';
import { useFocusData } from '@/hooks/useAsync';
import { useLearningOverview } from '@/hooks/useLearning';
import { useToday } from '@/hooks/useToday';
import { formatDateTime } from '@/lib/date';
import { formatPercent, plural } from '@/lib/format';
import { QUIZ_SOURCES, resolveQuizPool, type QuizSource } from '@/services/session';
import { useTheme } from '@/theme/ThemeProvider';
import type { QuizMode } from '@/types';

const COUNTS = ['5', '10', '20'] as const;

export default function QuizHome() {
  const db = useSQLiteContext();
  const today = useToday();
  const { colors, spacing, radius } = useTheme();
  const [mode, setMode] = useState<QuizMode>('mcq');
  const [source, setSource] = useState<QuizSource>('all');
  const [count, setCount] = useState<(typeof COUNTS)[number]>('10');
  const { data: overview } = useLearningOverview(today);
  const { data: pool } = useFocusData(() => resolveQuizPool(db, source, today), [db, source, today]);

  if (!overview) return <LoadingView />;
  const askable = pool?.filter((w) => canAsk(w, mode)).length ?? 0;
  const results = overview.quizResults;

  return (
    <Screen>
      <Row gap={spacing.sm}>
        <View style={{ flex: 1 }}>
          <StatCard label="Accuracy" value={overview.accuracy === null ? '–' : formatPercent(overview.accuracy)} icon="ribbon" tone="primary" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Quizzes taken" value={String(results.length)} icon="checkmark-done" />
        </View>
      </Row>

      <SectionHeader title="Question type" />
      <View style={{ gap: spacing.sm }}>
        {QUIZ_MODES.map((m) => {
          const selected = m.mode === mode;
          return (
            <Pressable
              key={m.mode}
              onPress={() => setMode(m.mode)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${m.title}. ${m.description}`}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.md,
                minHeight: 56,
                borderRadius: radius.lg,
                borderWidth: 2,
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primarySoft : colors.surface,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Ionicons name={m.icon as IconName} size={22} color={selected ? colors.primary : colors.textMuted} />
              <View style={{ flex: 1 }}>
                <AppText variant="subheading">{m.title}</AppText>
                <AppText variant="caption" tone="muted">
                  {m.description}
                </AppText>
              </View>
              {selected ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>

      <Card>
        <View style={{ gap: spacing.md }}>
          <SelectField label="Words from" value={source} options={QUIZ_SOURCES} onChange={setSource} />
          <SegmentedControl label="Questions" value={count} onChange={setCount} options={COUNTS.map((c) => ({ value: c, label: c }))} />
          {pool && !askable ? (
            <AppText tone="warning">
              {pool.length
                ? 'None of these words can be asked as fill-in-the-blank. Pick another question type.'
                : source === 'today'
                  ? 'Open Daily Learning first to get today’s words.'
                  : source === 'favorites'
                    ? 'You have no favorites yet.'
                    : source === 'mistakes'
                      ? 'No mistakes to review. Nice work!'
                      : 'You haven’t studied any words yet.'}
            </AppText>
          ) : pool && askable < Number(count) ? (
            <AppText variant="caption" tone="muted">
              Only {plural(askable, 'word')} available, so the quiz will be shorter.
            </AppText>
          ) : null}
          <Button
            title="Start quiz"
            icon="play"
            disabled={!askable}
            onPress={() => router.push({ pathname: '/quiz/play', params: { mode, source, count } })}
          />
        </View>
      </Card>

      <SectionHeader title="History" />
      <Card>
        {results.length ? (
          results.slice(0, 15).map((r, i) => (
            <View key={r.id}>
              {i ? <Divider /> : null}
              <ListRow
                title={modeTitle(r.mode)}
                subtitle={`${formatDateTime(r.createdAt)}${r.categoryId ? ` · ${getCategory(r.categoryId)?.name ?? ''}` : ''}`}
                rightText={`${r.correct}/${r.total}`}
                rightTone={r.correct / r.total >= 0.8 ? 'success' : r.correct / r.total >= 0.5 ? 'default' : 'danger'}
              />
            </View>
          ))
        ) : (
          <AppText tone="muted">Your scores appear here after each quiz. They’re stored only on this device.</AppText>
        )}
      </Card>
    </Screen>
  );
}
