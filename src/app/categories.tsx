import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Card, IconCircle, LoadingView, ProgressBar, Row, Screen, type IconName } from '@/components/ui';
import { ArabicText } from '@/components/words';
import { CATEGORIES, wordsInCategory } from '@/features/content';
import { useProgressMap } from '@/hooks/useLearning';
import { useTheme } from '@/theme/ThemeProvider';

export default function Categories() {
  const { spacing } = useTheme();
  const { data: progress } = useProgressMap();
  if (!progress) return <LoadingView />;
  return (
    <Screen>
      {CATEGORIES.map((c) => {
        const words = wordsInCategory(c.id);
        const learned = words.filter((w) => progress.get(w.id)?.status === 'learned').length;
        return (
          <Card key={c.id} padded={false}>
            <Pressable
              onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${c.name}, ${words.length} words, ${learned} learned`}
              style={({ pressed }) => ({ padding: spacing.lg, gap: spacing.sm, opacity: pressed ? 0.6 : 1 })}
            >
              <Row gap={spacing.md}>
                <IconCircle icon={c.icon as IconName} color={c.color} />
                <View style={{ flex: 1 }}>
                  <AppText variant="subheading">{c.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {learned} of {words.length} learned
                  </AppText>
                </View>
                <ArabicText tone="muted" variant="label">
                  {c.arabic}
                </ArabicText>
              </Row>
              <ProgressBar value={words.length ? learned / words.length : 0} color={c.color} height={6} />
            </Pressable>
          </Card>
        );
      })}
    </Screen>
  );
}
