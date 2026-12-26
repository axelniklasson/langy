# Langy

Learn a language that the big apps don't cover. Build your own glossary with recordings, then
practise it with lessons, quizzes and a daily streak.

It works for any pair of languages. Swedish, English, German, Dutch, Spanish, Mandarin, Cantonese
and Hainanese are built in, more can be added in Settings, and the default course is Swedish →
Hainanese.

## Features

- **Glossary**: each word has one or more meanings, an optional pronunciation and an audio sample you
  record or upload. Search, tags, bulk add.
- **Exercises**: daily lesson, typing, listening, multiple choice, matching pairs, flashcards,
  speaking (record yourself and compare) and a 60-second speed round.
- **Spaced repetition**: words move through review boxes, and lessons start with what is due.
- **Streak**: daily XP goal, streak count, streak freezes and an activity calendar.
- **Local-first**: everything is stored in the browser (IndexedDB). Export a backup file to move
  or share your data.

## Development

```bash
npm install
npm run dev
```

`npm test` runs the unit tests and `npm run build` creates a static site in `dist/`. Pushing to
`main` deploys it to GitHub Pages.

## Data credits

The Haikou and Wenchang character hints shown in the starter-word seeder
(`src/starterHints.ts`) are derived from English Wiktionary's Chinese
dialect-synonym tables
([Module:dialect synonyms/zh](https://en.wiktionary.org/wiki/Module:dialect_synonyms/zh))
and are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
