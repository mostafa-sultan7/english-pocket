# English Pocket

English Pocket helps Arabic speakers learn practical English words, phrases and idioms. It has 80 words in 10 categories, each with the Arabic meaning, a definition and an example. A short daily session uses spaced repetition so you review words right before you'd forget them.

<p align="center">
  <img src="docs/screenshots/1-home.png" width="200" alt="Home" />
  <img src="docs/screenshots/2-learn.png" width="200" alt="Learn" />
  <img src="docs/screenshots/3-words.png" width="200" alt="Words" />
  <img src="docs/screenshots/4-quiz.png" width="200" alt="Quiz" />
</p>

## Features

- Daily flashcards: "I know it" or "Still learning"
- Spaced repetition: reviews after 1, 3, 7, 14 and 30 days
- 4 quiz types: meaning, English to Arabic, Arabic to English, fill in the blank
- Search in English or Arabic
- Pronunciation using the phone's built-in voice
- Daily goal, streak and word of the day

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite), local notifications (expo-notifications).

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- Arabic search ignores diacritics and treats letter variants (أ / إ / ا, ة / ه, ى / ي) as the same.
- The word list lives in `src/data/words.json`.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.englishpocket/
