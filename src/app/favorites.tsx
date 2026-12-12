import { router } from 'expo-router';
import React from 'react';

import { Button, Card, EmptyState, LoadingView, Screen } from '@/components/ui';
import { WordList } from '@/components/words';
import { getWord } from '@/features/content';
import { useProgressMap } from '@/hooks/useLearning';
import type { Word } from '@/types';

export default function Favorites() {
  const { data: progress } = useProgressMap();
  if (!progress) return <LoadingView />;
  const favorites = [...progress.values()]
    .filter((p) => p.isFavorite)
    .sort((a, b) => (b.favoritedAt ?? '').localeCompare(a.favoritedAt ?? ''))
    .map((p) => getWord(p.wordId))
    .filter((w): w is Word => !!w);

  if (!favorites.length) {
    return (
      <Screen>
        <EmptyState
          icon="star-outline"
          title="No favorites yet"
          message="Tap the star on any word to keep it here for quick review."
          actionLabel="Browse vocabulary"
          onAction={() => router.navigate('/words')}
        />
      </Screen>
    );
  }
  return (
    <Screen>
      <Button
        title={`Quiz my favorites (${favorites.length})`}
        icon="help-circle"
        onPress={() => router.push({ pathname: '/quiz/play', params: { mode: 'en-ar', source: 'favorites', count: String(Math.min(10, favorites.length)) } })}
      />
      <Card>
        <WordList words={favorites} progress={progress} />
      </Card>
    </Screen>
  );
}
