import * as Speech from 'expo-speech';

/**
 * Pronunciation uses the device's built-in text-to-speech voices, which work
 * offline. If no English voice is installed the call fails silently and the
 * written pronunciation guide is still shown.
 */
export function speakEnglish(text: string, rate = 0.9): void {
  try {
    Speech.stop();
    Speech.speak(text, { language: 'en-US', rate });
  } catch {
    // No TTS engine available.
  }
}

export function stopSpeaking(): void {
  try {
    Speech.stop();
  } catch {
    // ignore
  }
}
