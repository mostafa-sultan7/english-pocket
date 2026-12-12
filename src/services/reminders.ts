import { parseTime } from '@/lib/date';
import type { ReminderSetting } from '@/hooks/useSettings';
import { cancelNotification, ensureNotificationPermission, scheduleDaily } from '@/services/notifications';

const MESSAGES = [
  'Your daily words are ready. Five minutes is all it takes.',
  'Keep your streak going: review today’s words.',
  'A few new words a day adds up fast. Ready?',
];

/**
 * Replaces any existing daily reminder with one matching `setting`.
 * Returns the setting to store (with the new notification id) and whether
 * permission was refused.
 */
export async function applyDailyReminder(setting: ReminderSetting): Promise<{ setting: ReminderSetting; denied: boolean }> {
  await cancelNotification(setting.notificationId);
  const t = parseTime(setting.time);
  if (!setting.enabled || !t) return { setting: { ...setting, notificationId: null }, denied: false };
  if ((await ensureNotificationPermission()) !== 'granted') {
    return { setting: { ...setting, enabled: false, notificationId: null }, denied: true };
  }
  const body = MESSAGES[new Date().getDate() % MESSAGES.length]!;
  const id = await scheduleDaily(t.hours, t.minutes, 'English Pocket', body);
  return { setting: { ...setting, notificationId: id }, denied: false };
}
