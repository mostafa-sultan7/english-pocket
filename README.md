<div align="center">

<img src="docs/icon.png" alt="English Pocket icon" width="120" height="120" />

# 📚 English Pocket

**Learn English words and idioms with Arabic meanings, flashcards and quizzes.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

English Pocket helps Arabic speakers build a practical English vocabulary, a few minutes a day. It includes 80 carefully chosen words, phrases and idioms in 10 categories, each with an Arabic translation, an English definition, an example sentence, its part of speech, a difficulty level and a pronunciation guide. A short daily session uses spaced repetition, so you review each word just before you would forget it.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-home.png" alt="Home" width="220"/><br/><sub><b>Home</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-learn.png" alt="Learn" width="220"/><br/><sub><b>Learn</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-words.png" alt="Words" width="220"/><br/><sub><b>Words</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-quiz.png" alt="Quiz" width="220"/><br/><sub><b>Quiz</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- 10 categories: Daily English, Business English, Interview English, Travel English, Technology English, Common Expressions, Phrasal Verbs, Idioms, Grammar and Frequently Confused Words
- Daily flashcards: recall the word, reveal the meaning, then answer "I know it" or "Still learning"
- Spaced repetition with reviews after 1, 3, 7, 14 and 30 days
- Choose 5, 10, 15 or 20 words per day, with due reviews first and new words added every day
- Four quiz types: meaning, English to Arabic, Arabic to English and fill in the blank
- Quiz from all words, studied words, today's words, favorites, past mistakes or a single category, in 5, 10 or 20 questions, with an explanation after every answer
- Search in English or Arabic, ignoring diacritics and letter variants, and filter by category, status or level
- Word details with a written pronunciation guide and spoken audio from your phone's built-in voice

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.englishpocket/>

## Screens

1. **Onboarding:** three short slides.
2. **Home:** daily goal ring, streak, learned words, quiz accuracy, reviews due, word of the day (with audio), category progress, favorites and recent quizzes.
3. **Daily Learning (Learn tab):** flashcards. Recall the word, tap **Show meaning** to see the Arabic, definition and example, then answer **I know it** or **Still learning**. When the goal is done you can quiz yourself on today's words or learn 5 more.
4. **Vocabulary (Words tab):** search in English **or Arabic** (diacritics and letter variants such as أ/ا and ة/ه are ignored), and filter by category, status (new, learning, learned) or difficulty.
5. **Word details:** status, level, part of speech, pronunciation (written and spoken), the Arabic translation laid out right to left, the definition, the example with the word highlighted, review history and next review date. You can **mark as learned**, reset the word, add it to favorites, and see related words.
6. **Categories:** Daily English, Business English, Interview English, Travel English, Technology English, Common Expressions, Phrasal Verbs, Idioms, Grammar and Frequently Confused Words, each with learned progress and a "Practice this category" quiz.
7. **Favorites:** starred words, with a one-tap quiz.
8. **Quiz:** pick a question type and a word source, then 5, 10 or 20 questions. Every answer shows the correct option and an explanation. Results show a score and a list of missed words.
   - **Question types:** Meaning (definition to word), English to Arabic, Arabic to English, Fill in the blank.
   - **Word sources:** all words, studied words, today's words, favorites, past mistakes, or one category.
9. **Settings:** theme, words per day (5, 10, 15 or 20), show Arabic immediately, a daily reminder (local notification), reset progress, clear quiz history, delete all data.

## How learning works

- **Spaced repetition** (`src/features/learning.ts`):
  - Answering **I know it** moves a word up one level. The next review comes after **1, 3, 7, 14 and then 30 days**.
  - **Still learning** sends it back to level 1, so it returns tomorrow.
  - A word is **learned** at level 3, or immediately if you mark it learned.
- **The daily plan** puts due reviews first and fills the rest with new words, easier ones first and shuffled with a per-day seed. At least two new words are always included, so a review backlog never blocks progress. The plan is saved for the day, so it stays the same if you leave and come back. Changing the daily goal resizes it and keeps the words you've already done.
- **Quizzes** don't promote words. A wrong answer on a word you've studied sends it back to tomorrow's review.
- **Fill in the blank** matches inflected forms in the example: *turn down* matches "She **turned down** the job offer" and *grocery* matches "**groceries**". The options are shown in base form, and the explanation names the inflection. Grammar terms aren't in their examples, so this mode skips them automatically.
- **Your streak** counts consecutive days with any activity (a review, a learned word or a quiz). If you haven't studied yet today, it still counts back from yesterday.

## Content

`src/data/words.json` and `src/data/categories.json` are static and bundled with the app. Translations use Modern Standard Arabic. Where an English entry has two senses, the Arabic gives both, for example *turn down*: يرفض / يخفض (الصوت). Unit tests enforce the content rules:

- Ids are unique and every category is valid.
- Every field is filled, and every Arabic field contains Arabic script.
- Each of the 10 categories has at least 8 words.
- Every non-grammar entry appears in its own example sentence.

**Pronunciation** has two parts:

- A written respelling, for example /uh-POINT-muhnt/.
- Audio from **the device's built-in text-to-speech voices** via `expo-speech`. These work offline, and no online pronunciation service is used. If a device has no English voice installed, the speaker button does nothing and the written guide is still there.

## Storage

| Data | Where |
| --- | --- |
| Vocabulary and categories | Static JSON |
| Learning progress per word: status, level, reviewCount, correct/wrong counts, lastReviewedAt, nextReview, favorite | SQLite `word_progress` |
| Quiz results and individual answers (for the mistakes list) | SQLite `quiz_results`, `quiz_answers` |
| Daily activity (reviews, learned words, quiz answers per day) for streaks | SQLite `daily_activity` |
| Theme, daily goal, reveal setting, reminder, today's plan, onboarding flag | AsyncStorage |

## App-specific dependencies

| Package | Why |
| --- | --- |
| `expo-sqlite` | Learning progress, quiz history, daily activity |
| `expo-notifications` | Optional daily study reminder (local only) |
| `expo-speech` | Offline pronunciation through the device's text-to-speech engine |

## Tests

These suites live in `src/features/__tests__/`. The shared date tests in `src/lib/__tests__/` also run.

- `content.test.ts` covers dataset integrity, Arabic normalisation, and search ranking and filters (including Arabic search).
- `learning.test.ts` covers the interval ladder and its cap, forgetting, mark learned and reset, due dates, daily plan selection and its determinism, review-first ordering with guaranteed new words, plan resizing and extension, streaks (current and best, across month ends), accuracy and status counts.
- `quiz.test.ts` covers fill-in-the-blank matching (inflections, apostrophes, hyphens, whole-word only) and distractor quality and uniqueness. It also checks that every mode puts the correct answer at `answerIndex` with unique options, that the RTL flags are set, and that quizzes are reproducible and skip words a mode can't ask.

## Native permissions

- **Notifications:** requested only when you turn on the daily reminder. If permission is refused, the switch turns off and the app explains how to enable it.
- No other permissions. Text-to-speech needs no permission.

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**English Pocket** v1.0.0 · `com.mostafasultan.englishpocket` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
