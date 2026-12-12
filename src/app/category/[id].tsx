import { Stack, router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, EmptyState, IconCircle, LoadingView, ProgressBar, Row, Screen, type IconName } from '@/components/ui';
import { ArabicText, WordList } from '@/components/words';
import { getCategory, wordsInCategory } from '@/features/content';
import { countByStatus } from '@/features/learning';
import { useProgressMap } from '@/hooks/useLearning';
import { useTheme } from '@/theme/ThemeProvider';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useTheme();
  const { data: progress } = useProgressMap();
  const category = id ? getCategory(id) : undefined;
  if (!category) {
    return (
      <Screen>
        <EmptyState icon="alert-circle" title="Category not found" actionLabel="Back" onAction={() => router.back()} />
      </Screen>
    );
  }
  if (!progress) return <LoadingView />;
  const words = wordsInCategory(category.id).sort((a, b) => a.english.localeCompare(b.english));
  const counts = countByStatus(words, progress);
  return (
    <Screen>
      <Stack.Screen options={{ title: category.name }} />
      <Card>
        <Row gap={spacing.md}>
          <IconCircle icon={category.icon as IconName} color={category.color} size={48} />
          <View style={{ flex: 1 }}>
            <AppText variant="heading">{category.name}</AppText>
            <ArabicText tone="muted" align="left">
              {category.arabic}
            </ArabicText>
          </View>
        </Row>
        <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
          <ProgressBar value={words.length ? counts.learned / words.length : 0} color={category.color} />
          <AppText variant="caption" tone="muted">
            {counts.learned} learned · {counts.learning} learning · {counts.new} new
          </AppText>
        </View>
        <Button
          title="Practice this category"
          icon="help-circle"
          style={{ marginTop: spacing.md }}
          onPress={() => router.push({ pathname: '/quiz/play', params: { mode: 'mcq', source: `cat:${category.id}`, count: String(Math.min(10, words.length)) } })}
        />
      </Card>
      <Card>
        <WordList words={words} progress={progress} />
      </Card>
    </Screen>
  );
}
