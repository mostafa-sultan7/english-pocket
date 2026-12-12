import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, FadeIn, LoadingView, ProgressBar, Row, Screen } from '@/components/ui';
import { ArabicText, SpeakButton, StatusBadge } from '@/components/words';
import { WORDS, getCategory, getWord } from '@/features/content';
import { extendPlan, markPlanDone, nextPlanWord } from '@/features/learning';
import { useFocusData } from '@/hooks/useAsync';
import { useDailyGoal, useRevealArabic } from '@/hooks/useSettings';
import { useToday } from '@/hooks/useToday';
import { plural } from '@/lib/format';
import { loadPlan, recordReview, savePlan } from '@/services/session';
import { useTheme } from '@/theme/ThemeProvider';

export default function Learn() {
  const db = useSQLiteContext();
  const today = useToday();
  const { colors, spacing } = useTheme();
  const [goal, , goalReady] = useDailyGoal();
  const [revealSetting] = useRevealArabic();
  const { data, reload } = useFocusData(async () => (goalReady ? loadPlan(db, today, goal) : null), [db, today, goal, goalReady]);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState({ known: 0, again: 0 });

  const currentId = data ? nextPlanWord(data.plan) : null;
  useEffect(() => setRevealed(revealSetting), [currentId, revealSetting]);

  if (!data) return <LoadingView />;
  const { plan, progress } = data;
  const word = currentId ? getWord(currentId) : undefined;
  const done = plan.doneIds.length;
  const total = plan.wordIds.length;

  if (!total) {
    return (
      <Screen>
        <EmptyState
          icon="trophy"
          title="Nothing to study right now"
          message="You’ve started every word and none are due for review today. Come back tomorrow, or test yourself with a quiz."
          actionLabel="Take a quiz"
          onAction={() => router.navigate('/quiz')}
        />
      </Screen>
    );
  }

  const answer = async (knew: boolean) => {
    if (!word || busy) return;
    setBusy(true);
    try {
      await recordReview(db, word.id, knew, today);
      await savePlan(markPlanDone(plan, word.id));
      setSession((s) => (knew ? { ...s, known: s.known + 1 } : { ...s, again: s.again + 1 }));
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const learnMore = async () => {
    const more = extendPlan(plan, Math.min(goal, 5), WORDS, progress);
    if (more.wordIds.length === plan.wordIds.length) return;
    await savePlan(more);
    await reload();
  };

  if (!word) {
    const canExtend = WORDS.some((w) => !plan.wordIds.includes(w.id) && (progress.get(w.id)?.status ?? 'new') === 'new');
    return (
      <Screen>
        <FadeIn>
          <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
            <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg }}>
              <AppText variant="display" accessibilityElementsHidden>
                🎉
              </AppText>
              <AppText variant="title" align="center">
                Daily goal complete
              </AppText>
              <AppText tone="muted" align="center">
                You reviewed {plural(total, 'word')} today.
                {session.known + session.again ? ` ${session.known} known, ${session.again} to practise again.` : ''}
              </AppText>
            </View>
          </Card>
        </FadeIn>
        <Button title="Quiz me on today’s words" icon="help-circle" onPress={() => router.push({ pathname: '/quiz/play', params: { mode: 'mcq', source: 'today', count: String(Math.min(10, total)) } })} />
        {canExtend ? <Button title="Learn 5 more words" variant="secondary" icon="add" onPress={learnMore} /> : null}
        <AppText variant="caption" tone="subtle" align="center">
          Words you mark “Still learning” come back tomorrow. Words you know return after 3, 7, 14 and 30 days.
        </AppText>
      </Screen>
    );
  }

  const category = getCategory(word.categoryId);
  const status = progress.get(word.id)?.status ?? 'new';
  return (
    <Screen
      footer={
        revealed ? (
          <Row gap={spacing.sm}>
            <View style={{ flex: 1 }}>
              <Button title="Still learning" variant="secondary" icon="refresh" onPress={() => answer(false)} disabled={busy} fullWidth />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="I know it" icon="checkmark" onPress={() => answer(true)} disabled={busy} fullWidth />
            </View>
          </Row>
        ) : (
          <Button title="Show meaning" icon="eye" onPress={() => setRevealed(true)} fullWidth />
        )
      }
    >
      <View style={{ gap: spacing.xs }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <AppText variant="label" tone="muted">
            Word {done + 1} of {total}
          </AppText>
          <AppText variant="label" tone="muted">
            {plan.wordIds.filter((id) => progress.get(id) && progress.get(id)!.status !== 'new').length ? 'Reviews + new words' : 'New words'}
          </AppText>
        </Row>
        <ProgressBar value={done / total} />
      </View>

      <FadeIn key={word.id}>
        <Card>
          <Row gap={spacing.sm} wrap>
            {category ? <Badge label={category.name} tone="primary" /> : null}
            <StatusBadge status={status} />
          </Row>
          <View style={{ alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xl }}>
            <AppText variant="display" align="center" accessibilityRole="header">
              {word.english}
            </AppText>
            <AppText tone="muted" align="center">
              /{word.pronunciation}/ · {word.partOfSpeech}
            </AppText>
            <View style={{ marginTop: spacing.sm }}>
              <SpeakButton text={word.english} />
            </View>
          </View>
          {revealed ? (
            <FadeIn>
              <View style={{ gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.lg }}>
                <ArabicText variant="title" align="center" color={colors.primary}>
                  {word.arabic}
                </ArabicText>
                <AppText align="center">{word.definition}</AppText>
                <AppText tone="muted" align="center" style={{ fontStyle: 'italic' }}>
                  “{word.example}”
                </AppText>
              </View>
            </FadeIn>
          ) : (
            <AppText tone="subtle" align="center">
              Try to recall the meaning, then tap “Show meaning”.
            </AppText>
          )}
        </Card>
      </FadeIn>
      <Button title="Open full details" variant="ghost" size="sm" icon="information-circle-outline" onPress={() => router.push({ pathname: '/word/[id]', params: { id: word.id } })} />
    </Screen>
  );
}
