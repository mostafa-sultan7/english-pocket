import { usePreference } from '@/hooks/usePreference';

export function useOnboardingDone() {
  return usePreference<boolean>('onboardingDone', false);
}

export const DAILY_GOALS = [5, 10, 15, 20] as const;

/** Words per daily learning session. */
export function useDailyGoal() {
  return usePreference<number>('dailyGoal', 10);
}

export interface ReminderSetting {
  enabled: boolean;
  /** HH:mm local time */
  time: string;
  notificationId: string | null;
}

export function useReminder() {
  return usePreference<ReminderSetting>('dailyReminder', { enabled: false, time: '19:00', notificationId: null });
}

/** Show the Arabic meaning straight away on flashcards instead of on tap. */
export function useRevealArabic() {
  return usePreference<boolean>('revealArabic', false);
}
