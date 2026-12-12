import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Chip, ChipRow, EmptyState, LoadingView, Row, Screen, SelectField, TextField } from '@/components/ui';
import { WordList } from '@/components/words';
import { CATEGORIES, DIFFICULTY_LABEL, WORDS, searchWords } from '@/features/content';
import { useProgressMap } from '@/hooks/useLearning';
import { plural } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import type { Difficulty, WordStatus } from '@/types';

type StatusFilter = 'all' | WordStatus;
const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'learning', label: 'Learning' },
  { value: 'learned', label: 'Learned' },
];

export default function Vocabulary() {
  const { spacing } = useTheme();
  const { data: progress } = useProgressMap();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [status, setStatus] = useState<StatusFilter>('all');

  const results = useMemo(() => {
    const found = searchWords(WORDS, { query, categoryId: categoryId === 'all' ? null : categoryId, difficulty });
    return status === 'all' ? found : found.filter((w) => (progress?.get(w.id)?.status ?? 'new') === status);
  }, [query, categoryId, difficulty, status, progress]);

  if (!progress) return <LoadingView />;
  const filtered = query.trim() || categoryId !== 'all' || difficulty || status !== 'all';

  return (
    <Screen>
      <Row gap={spacing.sm}>
        <View style={{ flex: 1 }}>
          <Button title="Categories" variant="secondary" icon="grid-outline" onPress={() => router.push('/categories')} fullWidth />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Favorites" variant="secondary" icon="star-outline" onPress={() => router.push('/favorites')} fullWidth />
        </View>
      </Row>
      <TextField
        placeholder="Search English or Arabic…"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search words"
        clearButtonMode="while-editing"
      />
      <SelectField
        label="Category"
        value={categoryId}
        onChange={setCategoryId}
        options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c.id, label: c.name, description: c.arabic }))]}
      />
      <ChipRow>
        {STATUS_FILTERS.map((s) => (
          <Chip key={s.value} label={s.label} selected={status === s.value} onPress={() => setStatus(s.value)} />
        ))}
      </ChipRow>
      <ChipRow>
        {(Object.keys(DIFFICULTY_LABEL) as Difficulty[]).map((d) => (
          <Chip key={d} label={DIFFICULTY_LABEL[d]} selected={difficulty === d} onPress={() => setDifficulty(difficulty === d ? null : d)} />
        ))}
      </ChipRow>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="label" tone="muted">
          {plural(results.length, 'word')}
        </AppText>
        {filtered ? (
          <Button
            title="Clear filters"
            variant="ghost"
            size="sm"
            onPress={() => {
              setQuery('');
              setCategoryId('all');
              setDifficulty(null);
              setStatus('all');
            }}
          />
        ) : null}
      </Row>
      {results.length ? (
        <Card>
          <WordList words={results} progress={progress} />
        </Card>
      ) : (
        <EmptyState icon="search" title="No matching words" message="Try another spelling, search in Arabic, or clear the filters." />
      )}
    </Screen>
  );
}
