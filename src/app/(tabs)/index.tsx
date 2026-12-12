import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Button, Card, Divider, ListRow, LoadingView, ProgressBar, Ring, Row, SectionHeader, StatCard, Screen } from '@/components/ui';
import { ArabicText, SpeakButton } from '@/components/words';
import { CATEGORIES, WORDS, getCategory } from '@/features/content';
import { hashString } from '@/features/learning';
import { modeTitle } from '@/features/quiz';
import { formatDate, relativeDay } from '@/lib/date';
import { useLearningOverview } from '@/hooks/useLearning';
import { useDailyGoal } from '@/hooks/useSettings';
import { useToday } from '@/hooks/useToday';
import { formatPercent } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const today = useToday();
  const { colors, spacing } = useTheme();
  const [goal] = useDailyGoal();
  const { data } = useLearningOverview(today);
  if (!data) return <LoadingView />;

  const wordOfDay = WORDS[hashString(`wod-${today}`) % WORDS.length]!;
  const reviewedToday = data.todayActivity.reviewed;
  const goalProgress = Math.min(1, reviewedToday / goal);
  const learnedRatio = data.counts.learned / WORDS.length;

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <AppText variant="title">{greeting()}</AppText>
        <AppText tone="muted">{formatDate(today, 'long')}</AppText>
      </View>

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <Row gap={spacing.lg}>
          <Ring progress={goalProgress} size={72} thickness={8}>
            <AppText variant="label">{Math.round(goalProgress * 100)}%</AppText>
          </Ring>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="heading">{goalProgress >= 1 ? 'Daily goal reached!' : 'Today’s words'}</AppText>
            <AppText tone="muted">
              {Math.min(reviewedToday, goal)} of {goal} words reviewed
              {data.dueCount ? ` · ${data.dueCount} due for review` : ''}
            </AppText>
          </View>
        </Row>
        <Button
          title={goalProgress >= 1 ? 'Keep learning' : reviewedToday ? 'Continue' : 'Start today’s words'}
          icon="play"
          onPress={() => router.navigate('/learn')}
          style={{ marginTop: spacing.md }}
        />
      </Card>

      <Row gap={spacing.sm}>
        <StatCard label="Day streak" value={String(data.streak)} icon="flame" tone="warning" hint={data.bestStreak > data.streak ? `Best ${data.bestStreak}` : data.streak ? 'Keep it going' : 'Study today to start'} />
        <StatCard label="Learned" value={`${data.counts.learned}/${WORDS.length}`} icon="checkmark-circle" tone="success" hint={`${data.counts.learning} in progress`} />
      </Row>
      <Row gap={spacing.sm}>
        <StatCard label="Quiz accuracy" value={data.accuracy === null ? '–' : formatPercent(data.accuracy)} icon="ribbon" tone="primary" hint={data.quizResults.length ? `${data.quizResults.length} quizzes` : 'No quizzes yet'} />
        <StatCard label="Due for review" value={String(data.dueCount)} icon="time" hint={data.dueCount ? 'Included in today’s words' : 'All caught up'} />
      </Row>

      <SectionHeader title="Word of the day" />
      <Card onPress={() => router.push({ pathname: '/word/[id]', params: { id: wordOfDay.id } })} accessibilityLabel={`Word of the day: ${wordOfDay.english}. Open details`}>
        <Row gap={spacing.md}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="title">{wordOfDay.english}</AppText>
            <AppText tone="muted">
              /{wordOfDay.pronunciation}/ · {wordOfDay.partOfSpeech}
            </AppText>
          </View>
          <SpeakButton text={wordOfDay.english} />
        </Row>
        <ArabicText variant="heading" color={colors.primary} style={{ marginTop: spacing.sm }}>
          {wordOfDay.arabic}
        </ArabicText>
        <AppText style={{ marginTop: spacing.xs }}>{wordOfDay.definition}</AppText>
        <AppText tone="muted" style={{ fontStyle: 'italic', marginTop: spacing.xs }}>
          “{wordOfDay.example}”
        </AppText>
      </Card>

      <SectionHeader title="Your progress" actionLabel="Categories" onAction={() => router.push('/categories')} />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <AppText variant="label">All words</AppText>
          <AppText variant="label" tone="muted">
            {formatPercent(learnedRatio)} learned
          </AppText>
        </Row>
        <View style={{ marginTop: spacing.sm }}>
          <ProgressBar value={learnedRatio} color={colors.success} />
        </View>
        <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
          {CATEGORIES.slice(0, 4).map((c) => {
            const words = WORDS.filter((w) => w.categoryId === c.id);
            const learned = words.filter((w) => data.progress.get(w.id)?.status === 'learned').length;
            return (
              <Pressable
                key={c.id}
                onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${c.name}, ${learned} of ${words.length} learned`}
                style={({ pressed }) => ({ gap: 4, opacity: pressed ? 0.6 : 1, paddingVertical: 4 })}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <AppText>{c.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {learned}/{words.length}
                  </AppText>
                </Row>
                <ProgressBar value={words.length ? learned / words.length : 0} color={c.color} height={6} />
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListRow title="Favorites" subtitle={data.favorites ? `${data.favorites} saved words` : 'Star words to save them here'} icon="star" iconColor={colors.warning} chevron onPress={() => router.push('/favorites')} />
          <Divider />
          <ListRow title="All categories" subtitle={`${CATEGORIES.length} topics`} icon="grid" chevron onPress={() => router.push('/categories')} />
        </View>
      </Card>

      {data.quizResults.length ? (
        <>
          <SectionHeader title="Recent quizzes" actionLabel="Quiz" onAction={() => router.navigate('/quiz')} />
          <Card>
            {data.quizResults.slice(0, 3).map((r, i) => (
              <View key={r.id}>
                {i ? <Divider /> : null}
                <ListRow
                  title={modeTitle(r.mode)}
                  subtitle={`${relativeDay(r.date, today)}${r.categoryId ? ` · ${getCategory(r.categoryId)?.name ?? ''}` : ''}`}
                  rightText={`${r.correct}/${r.total}`}
                  rightTone={r.correct / r.total >= 0.8 ? 'success' : r.correct / r.total >= 0.5 ? 'default' : 'danger'}
                />
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
