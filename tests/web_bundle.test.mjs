import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAppServer } from "../scripts/serve.mjs";
import { parseChangelog } from "../common/changelog.js";
import {
  lookupStudioClip,
  pickVoice,
  resetStudioAudioForTest,
  speakLatinPhrase,
  speakLatinWord,
  warmUpSpeechVoices,
} from "../platforms/web/js/audio.js";
import { clearLearningProgress, createDefaultState, loadState, saveState } from "../platforms/web/js/storage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_WEB = path.join(ROOT, "dist", "web");

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

test("version metadata stays synchronized across VERSION, package.json, and dist/web/version.json", () => {
  const rootVer = fs.readFileSync(path.join(ROOT, "VERSION"), "utf8").trim();
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const distVer = JSON.parse(fs.readFileSync(path.join(DIST_WEB, "version.json"), "utf8"));

  assert.equal(rootVer, "0.11.0");
  assert.equal(pkg.version, rootVer);
  assert.equal(distVer.version, rootVer);
  assert.equal(fs.existsSync(path.join(DIST_WEB, ".nojekyll")), true, "Missing dist/web/.nojekyll for GitHub Pages");
});

test("all JavaScript modules in common/, platforms/web/, scripts/, and dist/web/ pass node --check syntax validation", () => {
  const dirs = [
    path.join(ROOT, "common"),
    path.join(ROOT, "platforms", "web"),
    path.join(ROOT, "scripts"),
    DIST_WEB,
  ];
  const jsFiles = dirs
    .flatMap((d) => walkFiles(d))
    .filter((f) => f.endsWith(".js") || f.endsWith(".mjs"));

  assert.ok(jsFiles.length > 0, "Expected JS/MJS files to syntax-check");
  for (const file of jsFiles) {
    assert.doesNotThrow(
      () => execFileSync(process.execPath, ["--check", file], { stdio: "pipe" }),
      `Syntax error detected in ${file}`
    );
  }
});

test("project obeys $NO_BROWSER_ALERTS, $BUG_REPORTING, Modern Web Guidance, and Gemini current-model rules", () => {
  const sourceFiles = [
    ...walkFiles(path.join(ROOT, "common")),
    ...walkFiles(path.join(ROOT, "platforms", "web")),
  ].filter((f) => f.endsWith(".js") || f.endsWith(".html"));

  for (const file of sourceFiles) {
    const content = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(content, /\bwindow\.alert\s*\(/, `Found window.alert in ${file}`);
    assert.doesNotMatch(content, /(?<!\.)\balert\s*\(/, `Found alert() in ${file}`);
    assert.doesNotMatch(content, /\bwindow\.confirm\s*\(/, `Found window.confirm in ${file}`);
    assert.doesNotMatch(content, /(?<!\.)\bconfirm\s*\(/, `Found confirm() in ${file}`);
    assert.doesNotMatch(content, /\binnerHTML\b/, `Found innerHTML in ${file}`);
    assert.doesNotMatch(content, /gemini-(?:1\.5|2\.0|2\.5)/i, `Found deprecated Gemini model in ${file}`);
  }

  const indexHtml = fs.readFileSync(path.join(DIST_WEB, "index.html"), "utf8");
  assert.match(indexHtml, /https:\/\/github\.com\/stevenhollett\/latin_lessons\/issues/);
  assert.match(indexHtml, /target="_blank"/);
  assert.match(indexHtml, /rel="noopener noreferrer"/);
  assert.match(indexHtml, /<meta name="color-scheme" content="light dark">/);
  assert.match(indexHtml, /<dialog[^>]+closedby="any"/);
  assert.match(indexHtml, /v0\.11\.0/);
  assert.match(indexHtml, /id="inspector-example-btn"/);
  assert.match(indexHtml, /id="inspector-example-en"/);
  assert.match(indexHtml, /id="clear-progress-btn"/);
  assert.match(indexHtml, /<dialog[^>]+id="confirm-reset-dialog"[^>]+closedby="any"/);
  assert.match(indexHtml, /<button[^>]+id="app-version"[^>]+aria-haspopup="dialog"/);
  assert.match(indexHtml, /<dialog[^>]+id="changelog-dialog"[^>]+closedby="any"/);
  assert.doesNotMatch(indexHtml, /Click\s*(?:<strong>)?any Latin word/i);

  const builtApp = fs.readFileSync(path.join(DIST_WEB, "js", "app.js"), "utf8");
  const builtCurriculum = fs.readFileSync(path.join(DIST_WEB, "common", "curriculum.js"), "utf8");
  assert.doesNotMatch(builtApp, /Spiral Review|Includes Review/i);
  assert.doesNotMatch(builtCurriculum, /Spiral Review:/i);
  assert.doesNotMatch(builtCurriculum, /prompt:\s*`Spiral Review/i);

  const geminiJs = fs.readFileSync(path.join(DIST_WEB, "js", "gemini.js"), "utf8");
  assert.match(geminiJs, /\/v1\/interactions/);
  assert.match(geminiJs, /gemini-helium/);
});

test("CHANGELOG.md stays synced, parsed, and injected without duplicating source files", () => {
  const rootChangelog = fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
  const distChangelog = fs.readFileSync(path.join(DIST_WEB, "CHANGELOG.md"), "utf8");
  assert.equal(distChangelog, rootChangelog);

  const entries = parseChangelog(rootChangelog);
  assert.ok(entries.length >= 21, `Expected at least 21 changelog entries, got ${entries.length}`);
  assert.equal(entries[0].version, "0.11.0");
  for (const entry of entries) {
    assert.ok(entry.items.length > 0, `Changelog entry v${entry.version} has no items`);
  }

  const builtChangelogModule = fs.readFileSync(path.join(DIST_WEB, "common", "changelog.js"), "utf8");
  assert.doesNotMatch(builtChangelogModule, /const RAW_CHANGELOG = "__CHANGELOG_MD__"/);
  assert.match(builtChangelogModule, /0\.11\.0/);
});

test("storage upgrades legacy v0.6 payloads and round-trips mid-lesson progress across reloads", () => {
  const prevWindow = globalThis.window;
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };

  try {
    // 1. Legacy v0.6 payload without lessonProgress or uiSession
    store.set(
      "latin_lessons_state_v1",
      JSON.stringify({
        completedLessons: [1],
        lessonScores: { 1: 90 },
        completedStories: ["story-1-salve-roma"],
        srsDeck: { cards: { salve: { id: "salve", latin: "salvē" } } },
        streakDays: 3,
        lastActiveDate: "2026-12-27",
        preferences: { tradition: "ecclesiastical", showMacrons: false, voiceURI: "auto" },
      })
    );

    const upgraded = loadState();
    assert.deepEqual(upgraded.completedLessons, [1]);
    assert.deepEqual(upgraded.lessonScores, { 1: 90 });
    assert.deepEqual(upgraded.completedStories, ["story-1-salve-roma"]);
    assert.equal(upgraded.srsDeck.cards.salve.latin, "salvē");
    assert.equal(upgraded.preferences.tradition, "ecclesiastical");
    assert.equal(upgraded.preferences.showMacrons, false);
    assert.deepEqual(upgraded.lessonProgress, {});
    assert.equal(upgraded.uiSession.activeView, "learn");
    assert.equal(upgraded.uiSession.activeLessonNumber, null);

    // 2. Save mid-lesson progress and active UI session, then reload
    const fresh = createDefaultState();
    fresh.completedLessons = [1];
    fresh.lessonProgress[2] = {
      lessonNumber: 2,
      phase: "quiz",
      exercises: [
        {
          type: "word-bank",
          prompt: "Build 'I am a student'",
          tokens: ["sum", "ego", "discipulus"],
          answer: ["ego", "discipulus", "sum"],
          explanation: "Subject + complement + sum.",
        },
      ],
      quizIndex: 0,
      correctCount: 0,
      answered: true,
      chosenOption: null,
      lastOutcome: { isCorrect: true, explanation: "Optime!" },
      selectedTokens: [{ tok: "ego", poolIdx: 1 }],
      updatedAt: 1700000000000,
    };
    fresh.uiSession = {
      activeView: "learn",
      activeLessonNumber: 2,
      lessonPhase: "quiz",
      activeStoryId: "story-1-salve-roma",
      storyShowAllEnglish: true,
      storyRevealedLines: [0, 2],
      storyQuizChoice: "In the house (in vīllā)",
    };

    assert.equal(saveState(fresh), true);
    const reloaded = loadState();
    assert.equal(reloaded.lessonProgress[2].quizIndex, 0);
    assert.equal(reloaded.lessonProgress[2].answered, true);
    assert.equal(reloaded.lessonProgress[2].lastOutcome.isCorrect, true);
    assert.deepEqual(reloaded.lessonProgress[2].selectedTokens, [{ tok: "ego", poolIdx: 1 }]);
    assert.equal(reloaded.uiSession.activeLessonNumber, 2);
    assert.equal(reloaded.uiSession.lessonPhase, "quiz");
    assert.deepEqual(reloaded.uiSession.storyRevealedLines, [0, 2]);

    // 3. Clearing all progress resets learning data while preserving preferences
    reloaded.preferences = { tradition: "ecclesiastical", showMacrons: false, voiceURI: "it-test" };
    reloaded.completedStories = ["story-1-salve-roma"];
    reloaded.streakDays = 5;
    reloaded.lastActiveDate = "2026-12-27";
    reloaded.srsDeck.cards.salve = { id: "salve", latin: "salvē" };

    const cleared = clearLearningProgress(reloaded);
    const afterClear = loadState();
    for (const target of [cleared, afterClear]) {
      assert.deepEqual(target.completedLessons, []);
      assert.deepEqual(target.lessonScores, {});
      assert.deepEqual(target.lessonProgress, {});
      assert.deepEqual(target.completedStories, []);
      assert.deepEqual(target.srsDeck.cards, {});
      assert.equal(target.streakDays, 0);
      assert.equal(target.lastActiveDate, null);
      assert.equal(target.uiSession.activeView, "learn");
      assert.equal(target.uiSession.activeLessonNumber, null);
      assert.deepEqual(target.preferences, {
        tradition: "ecclesiastical",
        showMacrons: false,
        voiceURI: "it-test",
      });
    }
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test("audio module warms up voices and waits for cold-start loading instead of playing oscillator beeps", async () => {
  const prevWindow = globalThis.window;
  const prevUtterance = globalThis.SpeechSynthesisUtterance;
  let getVoicesCalls = 0;
  let audioCtxCreated = 0;
  const spoken = [];
  const listeners = new Map();
  let voices = [];

  class FakeUtterance {
    constructor(text) {
      this.text = text;
      this.lang = "";
      this.rate = 1;
      this.voice = null;
    }
  }

  globalThis.SpeechSynthesisUtterance = FakeUtterance;
  globalThis.window = {
    AudioContext: class {
      constructor() {
        audioCtxCreated += 1;
      }
    },
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    speechSynthesis: {
      getVoices() {
        getVoicesCalls += 1;
        return voices;
      },
      cancel() {},
      speak(utter) {
        spoken.push(utter);
      },
      addEventListener(type, fn) {
        const set = listeners.get(type) || new Set();
        set.add(fn);
        listeners.set(type, set);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
    },
  };

  try {
    resetStudioAudioForTest(null);
    warmUpSpeechVoices();
    assert.equal(getVoicesCalls, 1, "Expected warmUpSpeechVoices() to call getVoices() immediately");

    // Cold-start click while voices are still loading
    const first = speakLatinWord("salvē", "classical");
    assert.equal(audioCtxCreated, 0, "Cold-start click must not fall back to oscillator beeps");
    assert.equal(first.method, "speech");
    assert.ok(first.ready instanceof Promise);

    // Rapid second click should supersede the first pending cold-start request
    const second = speakLatinWord("aqua", "classical");
    assert.equal(audioCtxCreated, 0);
    assert.ok(second.ready instanceof Promise);

    setTimeout(() => {
      voices = [
        { name: "Microsoft David - English (United States)", lang: "en-US", voiceURI: "ms-david", localService: true },
        { name: "Microsoft Zira - English (United States)", lang: "en-US", voiceURI: "ms-zira", localService: true },
        { name: "Google US English", lang: "en-US", voiceURI: "google-us", localService: false },
        { name: "Google italiano", lang: "it-IT", voiceURI: "google-it", localService: false },
        { name: "Google español de Estados Unidos", lang: "es-US", voiceURI: "google-es-us", localService: false },
      ];
      for (const fn of listeners.get("voiceschanged") || []) fn();
    }, 25);

    const [firstRes, secondRes] = await Promise.all([first.ready, second.ready]);
    assert.equal(firstRes.method, "cancelled");
    assert.equal(secondRes.method, "speech");
    // Must prefer natural Google US English over earlier robotic Microsoft David
    assert.equal(secondRes.voiceName, "Google US English");
    assert.equal(spoken.length, 1);
    assert.equal(spoken[0].voice.name, "Google US English");
    assert.equal(audioCtxCreated, 0);

    // Every word, phrase, and tradition uses that exact same single natural voice
    const veniClRes = speakLatinWord("vēnī", "classical");
    assert.equal(veniClRes.voiceName, "Google US English");
    assert.equal(veniClRes.spokenText, "waynee");

    const puerClRes = speakLatinWord("puer", "classical");
    assert.equal(puerClRes.voiceName, "Google US English");
    assert.equal(puerClRes.spokenText, "poower");

    const puellaClRes = speakLatinWord("puella", "classical");
    assert.equal(puellaClRes.voiceName, "Google US English");
    assert.equal(puellaClRes.spokenText, "poowellah");

    const urbsClRes = speakLatinWord("urbs", "classical");
    assert.equal(urbsClRes.voiceName, "Google US English");
    assert.equal(urbsClRes.spokenText, "oorps");

    const veniEcRes = speakLatinWord("vēnī", "ecclesiastical");
    assert.equal(veniEcRes.voiceName, "Google US English");
    assert.equal(veniEcRes.spokenText, "vehnee");

    const urbsPhraseRes = speakLatinPhrase("Rōma urbs est.", "classical");
    assert.equal(urbsPhraseRes.voiceName, "Google US English");
    assert.equal(urbsPhraseRes.spokenText, "romah oorps est.");

    const phraseRes = speakLatinPhrase("Salvē, amīce!", "classical");
    assert.equal(phraseRes.method, "speech");
    assert.equal(spoken.length, 8);
    assert.equal(spoken[7].text, "sahlway, ahmeekeh!");
    assert.equal(spoken[7].voice.name, "Google US English");

    // Edge Natural voices also outrank legacy Microsoft David
    const edgeChoice = pickVoice([
      { name: "Microsoft David - English (United States)", lang: "en-US", localService: true },
      { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US", localService: false },
    ]);
    assert.equal(edgeChoice.name, "Microsoft Aria Online (Natural) - English (United States)");

    // Studio MP3 audio pack takes priority in Auto mode and supports slow playback & macron-stripped lookup
    const playedClips = [];
    globalThis.window.Audio = class FakeAudio {
      constructor(url) {
        this.src = url;
        this.playbackRate = 1;
        this.preservesPitch = true;
        this.currentTime = 0;
        this.paused = false;
      }
      play() {
        playedClips.push(this);
        return Promise.resolve();
      }
      pause() {
        this.paused = true;
      }
    };
    resetStudioAudioForTest({
      voice: "im_nicola",
      voiceLabel: "Nicola (Kokoro-82M Neural IPA)",
      classical: { "vēnī": "cl-veni.mp3", "urbs": "cl-urbs.mp3", "rōma urbs est.": "cl-roma.mp3" },
      ecclesiastical: { "vēnī": "ec-veni.mp3", "urbs": "ec-urbs.mp3" },
      fallbackClassical: { veni: "cl-veni.mp3" },
      fallbackEcclesiastical: { veni: "ec-veni.mp3" },
    });

    const studioVeni = speakLatinWord("vēnī", "classical", 0.92, "auto");
    assert.equal(studioVeni.method, "studio");
    assert.equal(studioVeni.voiceName, "Nicola (Kokoro-82M Neural IPA)");
    assert.match(studioVeni.clipUrl, /cl-veni\.mp3$/);
    assert.equal(playedClips.length, 1);
    assert.equal(playedClips[0].playbackRate, 1);

    // Slow button uses 0.72x pitch-preserved playback on studio clip
    const studioSlow = speakLatinWord("veni", "classical", 0.62, "auto");
    assert.equal(studioSlow.method, "studio");
    assert.match(studioSlow.clipUrl, /cl-veni\.mp3$/);
    assert.equal(playedClips[1].playbackRate, 0.72);

    // Ecclesiastical switches to ecclesiastical clip under the same single voice
    const studioEc = speakLatinWord("vēnī", "ecclesiastical", 0.92, "auto");
    assert.equal(studioEc.method, "studio");
    assert.match(studioEc.clipUrl, /ec-veni\.mp3$/);

    // Full phrase clip playback (and sequential studio word playback when phrase clip is absent)
    const studioPhrase = speakLatinPhrase("Rōma urbs est.", "classical", 0.9, "auto");
    assert.equal(studioPhrase.method, "studio");
    assert.match(studioPhrase.clipUrl, /cl-roma\.mp3$/);

    const studioSeqPhrase = speakLatinPhrase("vēnī, urbs!", "classical", 0.9, "auto");
    assert.equal(studioSeqPhrase.method, "studio");
    assert.equal(studioSeqPhrase.clipUrls.length, 2);
    assert.match(studioSeqPhrase.clipUrls[0], /cl-veni\.mp3$/);
    assert.match(studioSeqPhrase.clipUrls[1], /cl-urbs\.mp3$/);
    await studioSeqPhrase.ready;

    // Unlisted custom word falls back cleanly to single natural browser voice
    const customFallback = speakLatinWord("quadraginta", "classical", 0.92, "auto");
    assert.equal(customFallback.method, "speech");
    assert.equal(customFallback.voiceName, "Google US English");

    // Manual voice selection overrides studio audio
    const manualChoice = speakLatinWord("vēnī", "classical", 0.92, "google-it");
    assert.equal(manualChoice.method, "speech");
    assert.equal(manualChoice.voiceName, "Google italiano");
  } finally {
    resetStudioAudioForTest(null);
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevUtterance === undefined) delete globalThis.SpeechSynthesisUtterance;
    else globalThis.SpeechSynthesisUtterance = prevUtterance;
  }
});

test("built assets and ES module imports are cache-busted and update reload bypasses HTTP cache", () => {
  const indexHtml = fs.readFileSync(path.join(DIST_WEB, "index.html"), "utf8");
  assert.match(indexHtml, /href="\.\/styles\/main\.css\?v=0\.11\.0"/);
  assert.match(indexHtml, /src="\.\/js\/app\.js\?v=0\.11\.0"/);
  assert.doesNotMatch(indexHtml, /href="\.\/styles\/main\.css"/);
  assert.doesNotMatch(indexHtml, /src="\.\/js\/app\.js"/);

  const builtJsFiles = [
    ...walkFiles(path.join(DIST_WEB, "js")),
    ...walkFiles(path.join(DIST_WEB, "common")),
  ].filter((f) => f.endsWith(".js"));

  for (const file of builtJsFiles) {
    const content = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(
      content,
      /\bfrom\s+["']\.\.?\/[^"'?#]+\.js["']/,
      `Found unversioned relative ES module import in ${file}`
    );
  }

  const builtApp = fs.readFileSync(path.join(DIST_WEB, "js", "app.js"), "utf8");
  assert.match(builtApp, /from "\.\.\/common\/phonetics\.js\?v=0\.11\.0"/);
  assert.match(builtApp, /from "\.\/notifications\.js\?v=0\.11\.0"/);
  assert.match(builtApp, /renderGrammarGuideBox/);
  assert.match(builtApp, /GRAMMAR_GUIDES/);
  assert.match(builtApp, /TENSE_NOTES/);
  assert.match(builtApp, /hasInspectorTextSelection/);
  assert.match(builtApp, /clearInspectorDismissTimer/);
  assert.match(builtApp, /restoreSessionOnBoot/);
  assert.match(builtApp, /persistSessionState/);

  const builtCss = fs.readFileSync(path.join(DIST_WEB, "styles", "main.css"), "utf8");
  assert.match(builtCss, /cursor:\s*text/);
  assert.match(builtCss, /\.grammar-guide/);
  assert.match(builtCss, /\.tense-note/);

  const builtCurriculum = fs.readFileSync(path.join(DIST_WEB, "common", "curriculum.js"), "utf8");
  assert.match(builtCurriculum, /from "\.\/lexicon\.js\?v=0\.11\.0"/);

  const builtNotifications = fs.readFileSync(path.join(DIST_WEB, "js", "notifications.js"), "utf8");
  assert.match(builtNotifications, /cache:\s*"reload"/);
  assert.match(builtNotifications, /window\.location\.replace/);
  assert.doesNotMatch(builtNotifications, /window\.location\.reload\s*\(/);
});

test("studio Latin audio manifest and MP3 clips are bundled and served cleanly over HTTP", async () => {
  const manifestPath = path.join(DIST_WEB, "common", "audio", "manifest.json");
  assert.equal(fs.existsSync(manifestPath), true, "Missing dist/web/common/audio/manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.voice, "Charon");
  assert.equal(manifest.model, "gemini-3.8-flash-lite-tts");
  assert.ok(manifest.clipCount >= 1000, `Expected >= 1000 studio audio clips, got ${manifest.clipCount}`);

  for (const word of ["ita", "vēnī", "urbs", "puer", "puella", "caesar", "salvē", "valē", "amīcus", "rēgīna"]) {
    for (const mode of ["classical", "ecclesiastical"]) {
      const clip = lookupStudioClip(manifest, word, mode);
      assert.ok(clip, `Missing ${mode} studio clip for '${word}'`);
      const diskPath = path.join(DIST_WEB, "common", "audio", "clips", clip.filename);
      assert.equal(fs.existsSync(diskPath), true, `Missing MP3 file ${clip.filename} for '${word}' (${mode})`);
      assert.ok(fs.statSync(diskPath).size > 500, `MP3 file ${clip.filename} looks empty`);
    }
  }

  const server = createAppServer(DIST_WEB);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const veniFile = manifest.classical["vēnī"];

  try {
    for (const urlPath of [
      "/",
      "/?v=0.11.0&t=12345",
      "/version.json",
      "/version.json?t=12345",
      "/CHANGELOG.md",
      "/js/app.js?v=0.11.0",
      "/js/storage.js?v=0.11.0",
      "/common/phonetics.js?v=0.11.0",
      "/common/changelog.js?v=0.11.0",
      "/common/audio/manifest.json?v=0.11.0",
      `/common/audio/clips/${veniFile}`,
      "/styles/main.css?v=0.11.0",
    ]) {
      const res = await fetch(`${baseUrl}${urlPath}`);
      assert.equal(res.status, 200, `Expected 200 for ${urlPath}, got ${res.status}`);
      if (urlPath.endsWith(".mp3")) {
        assert.equal(res.headers.get("content-type"), "audio/mpeg");
        const buf = await res.arrayBuffer();
        assert.ok(buf.byteLength > 500, `Empty MP3 response for ${urlPath}`);
        continue;
      }
      const body = await res.text();
      assert.ok(body.length > 0, `Empty response for ${urlPath}`);
      if (urlPath.startsWith("/version.json")) {
        assert.equal(JSON.parse(body).version, "0.11.0");
      }
      if (urlPath.startsWith("/js/app.js")) {
        assert.doesNotMatch(body, /__APP_VERSION__/, "Unreplaced __APP_VERSION__ token in dist/web/js/app.js");
        assert.doesNotMatch(body, /\.\.\/\.\.\/\.\.\/common\//, "Unrewritten common import in dist/web/js/app.js");
      }
    }
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
