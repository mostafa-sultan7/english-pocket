import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { Platform, View } from 'react-native';

import { AppText, Button, Card, Screen, SectionHeader, SegmentedControl, SwitchRow, ThemeModePicker, TimeField } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { clearQuizHistory, deleteAllData, resetAllProgress } from '@/db/repositories';
import { CATEGORIES, WORDS } from '@/features/content';
import { REVIEW_INTERVALS } from '@/features/learning';
import { DAILY_GOALS, useDailyGoal, useReminder, useRevealArabic, type ReminderSetting } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { applyDailyReminder } from '@/services/reminders';
import { clearPlan } from '@/services/session';

export default function Settings() {
  const db = useSQLiteContext();
  const [goal, setGoal] = useDailyGoal();
  const [reveal, setReveal] = useRevealArabic();
  const [reminder, setReminder] = useReminder();

  const updateReminder = async (next: ReminderSetting) => {
    const { setting, denied } = await applyDailyReminder(next);
    setReminder(setting);
    if (denied) notify('Notifications are off', 'Allow notifications for English Pocket in your device settings to get a daily reminder.');
  };

  return (
    <Screen>
      <SectionHeader title="Appearance" />
      <Card>
        <ThemeModePicker />
      </Card>

      <SectionHeader title="Learning" />
      <Card>
        <View style={{ gap: 16 }}>
          <SegmentedControl
            label="Words per day"
            value={String(goal)}
            onChange={async (v) => {
              setGoal(Number(v));
            }}
            options={DAILY_GOALS.map((g) => ({ value: String(g), label: String(g) }))}
          />
          <SwitchRow label="Show Arabic immediately" description="Reveal the translation on flashcards without tapping." value={reveal} onValueChange={setReveal} />
          <AppText variant="caption" tone="muted">
            Reviews follow a spaced schedule: {REVIEW_INTERVALS.join(', ')} days. A word counts as learned after three successful reviews in a row, or when you mark it learned.
          </AppText>
        </View>
      </Card>

      <SectionHeader title="Daily reminder" />
      <Card>
        <View style={{ gap: 12 }}>
          <SwitchRow
            label="Remind me to study"
            description={Platform.OS === 'web' ? 'Reminders are available in the iOS and Android app.' : 'A local notification once a day. Nothing is sent online.'}
            value={reminder.enabled}
            disabled={Platform.OS === 'web'}
            onValueChange={(enabled) => updateReminder({ ...reminder, enabled })}
          />
          {reminder.enabled ? <TimeField label="Time" value={reminder.time} onChange={(time) => updateReminder({ ...reminder, time })} /> : null}
        </View>
      </Card>

      <SectionHeader title="Data" />
      <Card>
        <View style={{ gap: 10 }}>
          <Button
            title="Reset learning progress"
            variant="secondary"
            icon="refresh"
            onPress={async () => {
              if (await confirmDestructive('Reset progress?', 'All words become new again and your streak restarts. Favorites and quiz scores are kept.', 'Reset')) {
                await resetAllProgress(db);
                await clearPlan();
                notify('Progress reset');
              }
            }}
          />
          <Button
            title="Clear quiz history"
            variant="secondary"
            icon="trash-outline"
            onPress={async () => {
              if (await confirmDestructive('Clear quiz history?', 'All quiz scores and the mistakes list are deleted.', 'Clear')) {
                await clearQuizHistory(db);
                notify('Quiz history cleared');
              }
            }}
          />
          <Button
            title="Delete all data"
            variant="danger"
            icon="trash"
            onPress={async () => {
              if (await confirmDestructive('Delete everything?', 'Progress, favorites, quiz scores and your daily plan are removed from this device.', 'Delete everything')) {
                await deleteAllData(db);
                await clearPlan();
                await updateReminder({ ...reminder, enabled: false });
                notify('All data deleted');
              }
            }}
          />
        </View>
      </Card>

      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} · {WORDS.length} words in {CATEGORIES.length} categories. Works fully offline; pronunciation uses your device’s built-in voices.
      </AppText>
      <AboutSection />
    </Screen>
  );
}
