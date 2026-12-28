/**
 * Safe browser localStorage adapter for learning progress, preferences, and optional Gemini API key.
 */

import { createInitialSrsDeck } from "../../../common/srs.js";

const STATE_KEY = "latin_lessons_state_v1";
const GEMINI_KEY = "latin_lessons_gemini_key";
export const COLOR_SCHEME_KEY = "latin_color_scheme";

export function createDefaultState() {
  return {
    completedLessons: [],
    lessonScores: {},
    lessonProgress: {},
    completedStories: [],
    srsDeck: createInitialSrsDeck(),
    streakDays: 0,
    lastActiveDate: null,
    preferences: {
      tradition: "classical",
      showMacrons: true,
      voiceURI: "auto",
    },
    uiSession: {
      activeView: "learn",
      activeLessonNumber: null,
      lessonPhase: "list",
      activeStoryId: null,
      storyShowAllEnglish: false,
      storyRevealedLines: [],
      storyQuizChoice: null,
    },
  };
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const defaults = createDefaultState();
    const rawUi = parsed.uiSession && typeof parsed.uiSession === "object" ? parsed.uiSession : {};
    return {
      ...defaults,
      ...parsed,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      lessonScores: parsed.lessonScores && typeof parsed.lessonScores === "object" ? parsed.lessonScores : {},
      lessonProgress: parsed.lessonProgress && typeof parsed.lessonProgress === "object" ? parsed.lessonProgress : {},
      completedStories: Array.isArray(parsed.completedStories) ? parsed.completedStories : [],
      srsDeck: parsed.srsDeck?.cards ? parsed.srsDeck : createInitialSrsDeck(),
      preferences: {
        ...defaults.preferences,
        ...(parsed.preferences ?? {}),
      },
      uiSession: {
        ...defaults.uiSession,
        ...rawUi,
        storyRevealedLines: Array.isArray(rawUi.storyRevealedLines) ? rawUi.storyRevealedLines : [],
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearLearningProgress(currentState) {
  const defaults = createDefaultState();
  const reset = {
    ...defaults,
    preferences: {
      ...defaults.preferences,
      ...(currentState?.preferences ?? {}),
    },
  };
  saveState(reset);
  return reset;
}

export function recordActivityStreak(state) {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastActiveDate === today) return state;

  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  state.streakDays = state.lastActiveDate === yesterday ? (state.streakDays || 0) + 1 : 1;
  state.lastActiveDate = today;
  return state;
}

export function getGeminiApiKey() {
  try {
    return (window.localStorage.getItem(GEMINI_KEY) ?? "").trim();
  } catch {
    return "";
  }
}

export function setGeminiApiKey(key) {
  try {
    const trimmed = String(key ?? "").trim();
    if (trimmed) {
      window.localStorage.setItem(GEMINI_KEY, trimmed);
    } else {
      window.localStorage.removeItem(GEMINI_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

export function getStoredColorScheme() {
  try {
    const val = window.localStorage.getItem(COLOR_SCHEME_KEY);
    return val === "light" || val === "dark" ? val : "system";
  } catch {
    return "system";
  }
}

export function applyColorScheme(choice) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (choice === "light" || choice === "dark") {
    try {
      window.localStorage.setItem(COLOR_SCHEME_KEY, choice);
    } catch {}
    if (meta) meta.setAttribute("content", choice);
  } else {
    try {
      window.localStorage.removeItem(COLOR_SCHEME_KEY);
    } catch {}
    if (meta) meta.setAttribute("content", "light dark");
  }
}
