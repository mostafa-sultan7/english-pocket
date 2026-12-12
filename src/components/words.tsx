import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Badge, Divider, type AppTextProps } from '@/components/ui';
import { DIFFICULTY_LABEL } from '@/features/content';
import { speakEnglish } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import type { Word, WordProgress, WordStatus } from '@/types';

/** Arabic text, always laid out right-to-left regardless of the app's direction. */
export function ArabicText({ style, align = 'right', ...rest }: AppTextProps) {
  return <AppText align={align} style={[{ writingDirection: 'rtl' }, style]} {...rest} />;
}

const STATUS_LABEL: Record<WordStatus, string> = { new: 'New', learning: 'Learning', learned: 'Learned' };
const STATUS_TONE = { new: 'muted', learning: 'warning', learned: 'success' } as const;

export function StatusBadge({ status }: { status: WordStatus }) {
  return <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />;
}

export function DifficultyBadge({ word }: { word: Word }) {
  return <Badge label={DIFFICULTY_LABEL[word.difficulty]} tone="primary" />;
}

export function StatusDot({ status }: { status: WordStatus }) {
  const { colors } = useTheme();
  const color = status === 'learned' ? colors.success : status === 'learning' ? colors.warning : colors.border;
  return <View accessibilityElementsHidden style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />;
}

export function SpeakButton({ text, size = 20 }: { text: string; size?: number }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => speakEnglish(text)}
      accessibilityRole="button"
      accessibilityLabel={`Listen to ${text}`}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primarySoft,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Ionicons name="volume-high" size={size} color={colors.primary} />
    </Pressable>
  );
}

export function WordRow({ word, progress }: { word: Word; progress?: WordProgress }) {
  const { colors, spacing } = useTheme();
  const status = progress?.status ?? 'new';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/word/[id]', params: { id: word.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${word.english}, ${word.partOfSpeech}, ${STATUS_LABEL[status]}${progress?.isFavorite ? ', favourite' : ''}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingVertical: spacing.sm, opacity: pressed ? 0.6 : 1 })}
    >
      <StatusDot status={status} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="subheading" numberOfLines={1}>
          {word.english}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {word.partOfSpeech} · {DIFFICULTY_LABEL[word.difficulty]}
        </AppText>
      </View>
      <ArabicText tone="muted" numberOfLines={1} style={{ flexShrink: 1, maxWidth: '45%' }}>
        {word.arabic}
      </ArabicText>
      {progress?.isFavorite ? <Ionicons name="star" size={16} color={colors.warning} accessibilityElementsHidden /> : null}
    </Pressable>
  );
}

export function WordList({ words, progress }: { words: readonly Word[]; progress: ReadonlyMap<string, WordProgress> | undefined }) {
  return (
    <View>
      {words.map((w, i) => (
        <View key={w.id}>
          {i ? <Divider /> : null}
          <WordRow word={w} progress={progress?.get(w.id)} />
        </View>
      ))}
    </View>
  );
}
