# Changelog

All notable changes to **Lingua Latīna** (`latin_lessons`) are documented in this file.

## [0.11.0] - 2026-12-29 — Studio Latin Audio Upgrade (Gemini 3.8 Flash-Lite TTS)

- Replaced the local Kokoro-82M audio clips with high-bitrate studio MP3 clips (~96–112 kbps, silence-trimmed) generated via **Gemini 3.8 Flash-Lite TTS (`gemini-3.8-flash-lite-tts`, single voice `Charon`)** covering 100% of all 914 unique Classical Latin words plus 765 Ecclesiastical words (1,679 studio clips total).
- Added sequential studio word-clip playback for multi-word example phrases in `platforms/web/js/audio.js` (with natural punctuation pauses) so every Classical example phrase also plays in the exact same `Charon` studio voice without misaligned phrase splits.
- Eliminated Kokoro artifacts (muffled compression and phantom leading consonants on vowel-initial words like `ita`) and verified crisp Classical (`/w/`, hard `/k/`/`/ɡ/`, pure vowels) and Vatican Ecclesiastical (`/v/`, `/tʃ/`, `/dʒ/`) pronunciation.
- Added `.env*` to `.gitignore` and updated `scripts/generate_audio.py` for reproducible one-time studio generation with zero runtime API keys required in the deployed app.

## [0.10.0] - 2026-12-28 — Pre-Generated Studio Latin Audio Pack (Kokoro-82M Neural IPA)

- Generated a complete pre-rendered MP3 audio pack (`common/audio/`) for all Latin vocabulary words, paradigm forms, story lines, and example phrases in both Classical Restored and Ecclesiastical traditions using a single consistent Kokoro-82M neural voice (`im_nicola`) driven directly by exact Latin IPA (`[wˈeːniː]`, `[pˈʊɛr]`, `[ʊrps]`, `[pʊˈɛlla]`, `[kˈajsar]`, `[rˈoːma ʊrps ɛst.]`).
- Updated `platforms/web/js/audio.js` to load `common/audio/manifest.json` and play studio MP3 clips natively (including pitch-preserved slow playback at 0.72×), falling back cleanly to the single natural browser TTS voice for unlisted custom Translator inputs or manual voice overrides.
- Added reproducible generator script `scripts/generate_audio.py`, `.mp3`/`.ogg` MIME support in `scripts/serve.mjs`, and studio audio manifest/playback/HTTP tests.

## [0.9.1] - 2026-12-28 — Single Natural Voice Selection (Avoid Robotic Desktop SAPI)

- Added voice-quality ranking in `pickVoice()` so Auto mode prefers smooth natural/neural/cloud voices (such as `Google US English`, `Microsoft Aria Online (Natural)`, and Apple `Enhanced`/`Samantha`) over choppy legacy Windows desktop SAPI voices like `Microsoft David` / `Microsoft Zira` even when legacy voices appear earlier in `speechSynthesis.getVoices()`.
- Unified Auto mode to use **one single consistent voice** across every Latin word, phrase, and tradition (Classical and Ecclesiastical) without switching speakers mid-lesson.
- Added Ecclesiastical English overrides for short words (`sī`, `sē`, `mē`, `tē`, `dē`) and long `ī` rendering (`rejeenah`), verified at 0/861 acronyms across both traditions.

## [0.9.0] - 2026-12-28 — Beginner Explanations in the Grammar Reference

- Added collapsible plain-English guides ("What is a declension?", "What is a conjugation?", and "Why practice ending drills?") at the top of each Grammar tab explaining what each concept is, when and how to use it, and clickable Latin examples.
- Added per-family `keyFeature` notes for all verb conjugations (1st–4th + *sum*) and a live Tense Guide ("Present", "Imperfect", "Future", "Perfect") plus a Quick Guide to the Four Tenses beneath the conjugation table.

## [0.8.3] - 2026-12-28 — Reliable Classical Pronunciation & Accent-Free Romance TTS

- Switched Classical Restored auto-voice selection to prefer English TTS voices (native `/w/`, `/h/`, `/j/`, and heavy codas like `oorps`, matching the on-screen Sound Guide without Romance acronym spelling or diacritic-naming errors) while keeping Italian first for Ecclesiastical Latin.
- Removed all synthetic diacritic marks (`á é í ó ú à è ì ò ù`) from `tts.it` and `tts.es` so neither Italian nor Spanish voices ever fall back to reading out accent names (such as `"u con acento"` on `puer` / `púer`).
- Audited all 861 unique corpus words against Windows SAPI phonemes and added clean English TTS overrides eliminating acronym spellings and vowel traps (`ad`, `ab`, `id`, `is`, `nōs`, `vōs`, `vōx`, `ibi`, `ubi`, `mihi`, `tibi`, `pater`, `liber`, `iter`, `vir`, `tuus`, `suus`, `ea`, `eum`, `eam`, `duo`, `videō`, `habeō`, `saepe`, `laetus`, etc.).

## [0.8.2] - 2026-12-28 — Fix "urbs" Acronym-Spelling Pronunciation

- Applied authentic Latin regressive assimilation (`bs` → `/ps/`, `bt` → `/pt/`) so `urbs` renders as `[ʊrps]` / `oorps` (instead of `[ʊrbs]` / `oorbs`).
- Detected heavy 3-consonant and monosyllabic `-bs`/`-ps` codas (such as `urbs`, `plēbs`, `stirps`) that Spanish and Italian TTS engines spell out letter-by-letter as acronyms (`"U-R-B-S"`), automatically routing them to an English voice (`"oorps"`) in Auto mode and adding explicit stress marks on Romance fallbacks.

## [0.8.1] - 2026-12-28 — Natural Classical Latin V (/w/) Pronunciation Fix

- Fixed Classical Latin `v` (`/w/`) speech synthesis (such as `vēnī`, `valē`, `salvē`, `vīdī`, `vīcī`), which previously sent foreign `"wéni"` with an unnatural non-final acute accent to Romance TTS voices.
- Transduced Classical `v` before `a, e, i, o` to native Spanish `hu` (`hueni`, `huale`, `salhue`, `huidi`, `huiqui`) and native Italian `u` (`ueni`, `uale`, `sàlue`, `uidi`, `uichi`), removed non-final Italian acute accents (`é`/`ó`), and aligned Romance stress marks with standard Spanish and Italian orthography.
- Updated automatic voice selection so Classical Restored prefers Spanish voices (with native `/w/` via `hu`+vowel and `/j/` via `y`) while Ecclesiastical keeps Italian voices first.

## [0.8.0] - 2026-12-27 — Clear All Progress in Settings

- Added a "Learning Progress" section inside Settings with a "Clear All Progress…" action and accessible confirmation modal.
- Resets completed lessons, scores, in-progress lesson state, review deck cards, completed stories, and study streak while keeping audio/display preferences and any stored Gemini API key.

## [0.7.0] - 2026-12-27 — Persistent In-Lesson Progress Across Updates

- Saved in-progress lesson sessions (current question, score so far, selected word-bank tiles, answered feedback state, and overview/quiz phase) as well as active tab and story reader state to `localStorage` so version updates ("Refresh to update") and page reloads resume right where you left off.
- Added "Resume Lesson" and "Continue Exercises" / "Restart Lesson" controls when returning to an in-progress lesson from All Lessons or Lesson Intro.

## [0.6.0] - 2026-12-27 — Spoken Example Phrases & English Translations

- Clicking the example at the bottom of the pronunciation pop-up now reads the entire Latin phrase aloud instead of switching to a single word.
- Added English translations (`exampleEnglish`) for all 308 lexicon example phrases (and optional Gemini AI lookups) and displayed them beneath the Latin example in the pronunciation pop-up.
- Added `pronounceLatinPhrase()` and `speakLatinPhrase()` to transduce full multi-word phrases with natural punctuation pauses across Latin, Italian, Spanish, and English TTS voices.

## [0.5.1] - 2026-12-27 — First-Click Pronunciation Audio & Pop-Up Text Selection Fix

- Eagerly warm up `speechSynthesis.getVoices()` on startup and wait for asynchronous `voiceschanged` voice loading on cold-start clicks instead of playing the Web Audio oscillator cadence beep.
- Refresh the Settings voice selector automatically if OS voices finish loading while Settings is open.
- Restored natural text selection and copy/paste inside the click-to-dismiss pronunciation pop-up across drag-select, desktop double/triple-click, and mobile long-press, with I-beam `cursor: text` over definitions and phonetic text.

## [0.5.0] - 2026-12-27 — Clickable Version Changelog & Rules Sync

- Made the footer version indicator clickable to open an accessible in-app Changelog modal displaying all release notes.
- Added shared `common/changelog.js` parser with build-time injection of canonical root `CHANGELOG.md` and `CHANGELOG.md` publishing to `dist/web/`.
- Added build validation ensuring `CHANGELOG.md` contains an entry matching `VERSION`.
- Added `$VERSION_CHANGELOG` to upstream `agents` (`v1.16.0`), updated `.agents-rules`, and synced root `AGENTS.md`.

## [0.4.2] - 2026-12-27 — Tap Anywhere on Pronunciation Pop-Up to Close

- Enabled closing the pronunciation pop-up by tapping or clicking anywhere on the card, while keeping action buttons and text selection usable.
- Added fallback outside-click and `Escape` dismissal for browsers without native Popover API support.
- Added pointer cursor and disabled full-card mobile tap highlight on `.word-inspector`.

## [0.4.1] - 2026-12-27 — Cache-Bypassing Version Update Reload

- Added build-time `?v=<version>` cache-busting query parameters on built HTML stylesheet/script URLs and relative ES module imports in `dist/web/`.
- Updated "Refresh to update" to pre-revalidate `index.html` with `cache: "reload"` and navigate with cache-busting params that clean themselves up on boot.
- Added regression tests covering asset cache-busting and reload handling.

## [0.4.0] - 2026-12-27 — Structured Lesson Grammar Tables & Cleaner UI Copy

- Converted inline grammar and paradigm lists across Lessons 1–8 (including the present tense of *sum*) into structured tables with clickable Latin cells.
- Removed the global "Click any Latin word..." banner and internal review/debug labels while keeping background spaced-repetition review active.

## [0.3.0] - 2026-12-26 — Live GitHub Pages Deployment

- Added GitHub Actions workflow `.github/workflows/pages.yml` and emitted `dist/web/.nojekyll` to deploy automatically to GitHub Pages.
- Published the live app at `https://stevenhollett.github.io/latin_lessons/` and documented the URL in `README.md`.

## [0.2.3] - 2026-12-26 — Voice-Matched Classical & Ecclesiastical TTS Phonetics

- Replaced English-only TTS respellings with voice-language-matched transduction (`la`, `it`, `es`, `en`) so Romance voices never spell out English clusters.
- Added a Speech Voice selector in Settings and separated `exampleLatin` / `exampleEnglish` fields in grammar paradigms.

## [0.2.2] - 2026-12-26 — Single-Syllable & Zero-Vowel Pronunciation Fix

- Fixed `syllabifyLatin` early returns missing `syllableUnitSlices` for short words like `et`, `nōn`, `tū`, `sum`, `est`, and `rēx`.
- Added full-corpus pronunciation tests across all lesson, story, and lexicon tokens.

## [0.2.1] - 2026-12-26 — Interactive Startup Fix & Automated Syntax Checks

- Quoted `"aria-label"` object keys in `platforms/web/js/app.js` that caused a parse-time `SyntaxError`.
- Added a `file://` local-server notice in `index.html` and automated `node --check` validation across all JS/MJS files.

## [0.2.0] - 2026-12-26 — Initial Lingua Latīna Learning Application

- Built offline-first Classical and Ecclesiastical Latin web app with click-to-pronounce inspector, 230+ lemma lexicon and translator (with optional Gemini API fallback), 8 progressive lessons, SM-2 spaced-repetition review deck, 6 graded mini-stories, and interactive declension/conjugation tables with ending drills.
- Added non-blocking toast notifications, version update checker, dark/light theme support, and automated test suite.

## [0.1.0] - 2026-12-26 — Multi-Platform Repository Scaffold

- Initialized repository with `.agents-rules` submodule, multi-platform directory layout (`common/`, `platforms/web/`, gitignored `dist/`), canonical `VERSION`, and bug-reporting documentation.
