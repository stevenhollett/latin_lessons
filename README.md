# Latin Lessons (Lingua Latīna)

[![Version](https://img.shields.io/badge/version-0.11.0-blue.svg)](./VERSION)

**Live App**: <https://stevenhollett.github.io/latin_lessons/>

An offline-first web application for learning Classical and Ecclesiastical Latin from scratch.

## Features

- **Click-to-Pronounce Word Inspector**: Click **any** Latin word across lessons, stories, flashcards, translator results, or grammar tables to hear it pronounced (normal or slow) and inspect its syllable stress, IPA, plain-English sound guide, dictionary citation, morphological parse, and English derivatives.
- **Classical & Ecclesiastical Toggle**: Starts in **Classical Restored** (1st-century Rome) and switches instantly to **Ecclesiastical** (Italianate) anywhere in the app.
- **Bidirectional Word Translator (Local-First + Optional Gemini AI)**: Includes a bundled 230+ lemma Classical Latin lexicon with English inflection/synonym handling and Latin morphological/enclitic (`-que`, `-ne`, `-ve`) analysis. Optionally add your own Gemini API key in Settings (stored only in browser `localStorage`) for open-ended AI translation via `gemini-helium` on the Gemini Interactions API.
- **8 Progressive Lessons with Integrated Spiral Review**: From pronunciation & macrons through *sum*, case endings, present tense verbs, prepositions, dative & 3rd declension, and past tenses. Every lesson from Lesson 2 onward automatically weaves in spaced-repetition review items from earlier lessons.
- **Daily Spaced-Repetition Review Queue**: SM-2 style flashcard scheduling (`Again` / `Hard` / `Good` / `Easy`) saved in browser `localStorage`.
- **6 Graded Mini-Stories & Dialogues**: Line-by-line interactive reader with toggleable English translations, cultural notes, and comprehension checks.
- **Interactive Declension & Conjugation Tables + Ending Drills**: Responsive paradigm tables (1st–5th declensions; 1st–4th conjugations + *sum*) with clickable forms and customizable case/tense drills.
- **Macron Toggle & Light/Dark Appearance**: Show or hide long-vowel macrons (`ā, ē, ī, ō, ū`) anytime, with full System/Light/Dark theme support.

## Getting Started

Requires **Node.js** (no external npm packages needed).

```bash
# Build the self-contained web bundle into dist/web/
npm run build

# Build and start the local server at http://127.0.0.1:4173
npm start

# Build and run the automated test suite
npm test
```

## Optional Gemini AI Setup

1. Open the app and click **Settings**.
2. Paste your Gemini API key into **Optional AI Translation (Gemini API)**.
3. Click **Save Settings**. The key stays exclusively in your browser's `localStorage` and calls `https://generativelanguage.googleapis.com/v1/interactions` directly when you request AI translation.

## Project Structure

This repository uses the multi-platform project layout (`$MULTI_PLATFORM_LAYOUT`):

- `common/` — Shared platform-agnostic domain logic and data (`phonetics.js`, `lexicon.js`, `paradigms.js`, `srs.js`, `curriculum.js`, `stories.js`).
- `platforms/web/` — Web entrypoint, CSS, DOM controller, Web Speech/Web Audio, `localStorage`, and optional Gemini REST adapter.
- `scripts/` — `build.mjs` (assembles `dist/web/` + `version.json`) and `serve.mjs` (local static server).
- `tests/` — Automated Node test suite (`node:test`).
- `dist/web/` — Assembled build and packaging output (gitignored).
- `AGENTS.md` — Active project rules and guidelines (synced from `.agents-rules`, `v1.15.0`).
- `VERSION` — Canonical semantic version (`0.4.0`).

## Bug Reporting

Report bugs and issues at: <https://github.com/stevenhollett/latin_lessons/issues>
