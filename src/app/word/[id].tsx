import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, IconButton, LoadingView, Row, Screen, SectionHeader } from '@/components/ui';
import { ArabicText, DifficultyBadge, SpeakButton, StatusBadge, WordList } from '@/components/words';
import { getProgress, getProgressMap, saveProgress, setFavorite } from '@/db/repositories';
import { WORDS, getCategory, getWord } from '@/features/content';
import { resetProgress } from '@/features/learning';
import { fillBlank } from '@/features/quiz';
import { useFocusData } from '@/hooks/useAsync';
import { useToday } from '@/hooks/useToday';
import { confirmDestructive } from '@/lib/confirm';
import { formatDate, formatDateTime, relativeDay } from '@/lib/date';
import { recordMarkLearned } from '@/services/session';
import { useTheme } from '@/theme/ThemeProvider';

function HighlightedExample({ example, english }: { example: string; english: string }) {
  const { colors } = useTheme();
  const m = fillBlank(example, english);
  if (!m) return <AppText style={{ fontStyle: 'italic' }}>“{example}”</AppText>;
  const [before, after] = m.sentence.split('_____');
  return (
    <AppText style={{ fontStyle: 'italic' }}>
      “{before}
      <AppText weight="700" color={colors.primary} style={{ fontStyle: 'italic' }}>
        {m.matched}
      </AppText>
      {after}”
    </AppText>
  );
}

export default function WordDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const today = useToday();
  const { colors, spacing } = useTheme();
  const word = id ? getWord(id) : undefined;
  const [busy, setBusy] = useState(false);
  const { data, reload } = useFocusData(async () => (word ? { p: await getProgress(db, word.id), all: await getProgressMap(db) } : null), [db, word?.id]);

  if (!word) {
    return (
      <Screen>
        <EmptyState icon="alert-circle" title="Word not found" message="This word is no longer in the library." actionLabel="Back" onAction={() => router.back()} />
      </Screen>
    );
  }
  if (!data) return <LoadingView />;
  const { p, all } = data;
  const category = getCategory(word.categoryId);
  const related = WORDS.filter((w) => w.categoryId === word.categoryId && w.id !== word.id).slice(0, 4);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      await reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: word.english,
          headerRight: () => (
            <IconButton
              icon={p.isFavorite ? 'star' : 'star-outline'}
              color={p.isFavorite ? colors.warning : undefined}
              accessibilityLabel={p.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              onPress={() => run(() => setFavorite(db, word.id, !p.isFavorite))}
            />
          ),
        }}
      />
      <Card>
        <Row gap={spacing.sm} wrap>
          <StatusBadge status={p.status} />
          <DifficultyBadge word={word} />
          <Badge label={word.partOfSpeech} tone="muted" />
        </Row>
        <Row gap={spacing.md} style={{ marginTop: spacing.md }}>
          <View style={{ flex: 1 }}>
            <AppText variant="display" accessibilityRole="header">
              {word.english}
            </AppText>
            <AppText tone="muted">/{word.pronunciation}/</AppText>
          </View>
          <SpeakButton text={word.english} size={22} />
        </Row>
        <ArabicText variant="title" color={colors.primary} style={{ marginTop: spacing.md }}>
          {word.arabic}
        </ArabicText>
      </Card>

      <SectionHeader title="Definition" />
      <Card>
        <AppText>{word.definition}</AppText>
      </Card>

      <SectionHeader title="Example" />
      <Card>
        <Row gap={spacing.md} style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <HighlightedExample example={word.example} english={word.english} />
          </View>
          <SpeakButton text={word.example} size={18} />
        </Row>
      </Card>

      <SectionHeader title="Your progress" />
      <Card>
        <View style={{ gap: spacing.xs }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText tone="muted">Reviews</AppText>
            <AppText>
              {p.reviewCount} ({p.correctCount} known, {p.wrongCount} again)
            </AppText>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText tone="muted">Last reviewed</AppText>
            <AppText>{p.lastReviewedAt ? formatDateTime(p.lastReviewedAt) : 'Never'}</AppText>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText tone="muted">Next review</AppText>
            <AppText>{p.nextReview ? `${relativeDay(p.nextReview, today)} · ${formatDate(p.nextReview, 'short')}` : '–'}</AppText>
          </Row>
        </View>
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          {p.status !== 'learned' ? (
            <Button title="Mark as learned" icon="checkmark-circle" loading={busy} onPress={() => run(() => recordMarkLearned(db, word.id, today))} />
          ) : (
            <Row gap={spacing.xs}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <AppText tone="success">Learned. It will come back for review on schedule.</AppText>
            </Row>
          )}
          {p.status !== 'new' ? (
            <Button
              title="Reset progress"
              variant="ghost"
              icon="refresh"
              disabled={busy}
              onPress={async () => {
                if (await confirmDestructive('Reset this word?', 'Its review history is cleared and it becomes a new word again.', 'Reset')) {
                  await run(() => saveProgress(db, resetProgress(p)));
                }
              }}
            />
          ) : null}
        </View>
      </Card>

      {category ? (
        <>
          <SectionHeader title={`More in ${category.name}`} actionLabel="See all" onAction={() => router.push({ pathname: '/category/[id]', params: { id: category.id } })} />
          <Card>
            <WordList words={related} progress={all} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
