/**
 * Lingua Latīna — Web Application Controller (Vanilla ES Modules).
 * Connects platform-agnostic modules from common/ to browser DOM, audio, storage, and optional Gemini AI.
 */

import {
  formatLatin,
  pronounceLatin,
  tokenizeLatinPassage,
} from "../../../common/phonetics.js";
import {
  analyzeLatinWord,
  getEntryById,
  translateWord,
} from "../../../common/lexicon.js";
import {
  CASE_NOTES,
  CONJUGATION_PARADIGMS,
  DECLENSION_PARADIGMS,
  GRAMMAR_GUIDES,
  TENSE_NOTES,
  generateEndingDrill,
} from "../../../common/paradigms.js";
import {
  ensureWordCard,
  getDeckStats,
  getDueCards,
  previewGrades,
  reviewCard,
  seedLessonCards,
} from "../../../common/srs.js";
import {
  buildLessonSession,
  LESSONS,
} from "../../../common/curriculum.js";
import { STORIES } from "../../../common/stories.js";
import { getChangelogEntries } from "../../../common/changelog.js";

import {
  applyColorScheme,
  clearLearningProgress,
  getGeminiApiKey,
  getStoredColorScheme,
  loadState,
  recordActivityStreak,
  saveState,
  setGeminiApiKey,
} from "./storage.js";
import { listAvailableVoices, speakLatinPhrase, speakLatinWord } from "./audio.js";
import { initVersionChecker, showToast } from "./notifications.js";
import { translateWithGemini } from "./gemini.js";

const APP_VERSION = "__APP_VERSION__";

const state = loadState();
let activeView = "learn";
let activeLessonSession = null;
let lessonPhase = "list"; // "list" | "overview" | "quiz" | "complete"
let lessonQuizIndex = 0;
let lessonCorrectCount = 0;
let lessonAnswered = false;
let lessonChosenOption = null;
let lessonLastOutcome = null;
let lessonSelectedTokens = [];
let activeStoryId = null;
let storyShowAllEnglish = false;
let storyRevealedLines = new Set();
let storyQuizChoice = null;
let reviewQueue = [];
let reviewRevealed = false;
let reviewDoneCount = 0;
let lastTranslateQuery = "";
let lastTranslateResult = null;
let lastAiResult = null;
let grammarTab = "declensions";
let selectedDeclId = DECLENSION_PARADIGMS[0].id;
let selectedConjId = CONJUGATION_PARADIGMS[0].id;
let selectedTense = "present";
let drillMode = "all";
let drillItems = [];
let drillIndex = 0;
let drillScore = 0;
let drillAnswered = false;
let inspectorWordRaw = "";
let inspectorEntry = null;
let inspectorCustomEntry = null;

// --- DOM Utilities (strictly safe textContent / createElement DOM building) ---
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "className") {
      node.className = String(v);
    } else if (k === "text") {
      node.textContent = String(v);
    } else if (k === "dataset" && typeof v === "object") {
      for (const [dk, dv] of Object.entries(v)) {
        if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
      }
    } else if (k === "style" && typeof v === "object") {
      for (const [sk, sv] of Object.entries(v)) {
        node.style.setProperty(sk, String(sv));
      }
    } else if (v === true) {
      node.setAttribute(k, "");
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function makeLatinWordButton(rawWord, className = "latin-word") {
  const displayed = formatLatin(rawWord, state.preferences.showMacrons);
  return el("button", {
    type: "button",
    className,
    lang: "la",
    text: displayed,
    dataset: { latinWord: rawWord },
    title: "Click for pronunciation and grammar",
  });
}

function renderClickablePassage(text) {
  const frag = document.createDocumentFragment();
  for (const tok of tokenizeLatinPassage(text)) {
    if (tok.type === "word") {
      frag.appendChild(makeLatinWordButton(tok.value));
    } else {
      frag.appendChild(document.createTextNode(tok.value));
    }
  }
  return frag;
}

function clearAndAppend(container, node) {
  container.replaceChildren(node);
}

// --- Header & Chrome Sync ---
function syncChrome() {
  const tradition = state.preferences.tradition;
  const tradBtn = document.getElementById("tradition-toggle");
  const tradLabel = document.getElementById("tradition-label");
  if (tradLabel) {
    tradLabel.textContent = tradition === "classical" ? "Classical" : "Ecclesiastical";
  }
  if (tradBtn) {
    tradBtn.setAttribute(
      "aria-label",
      `Pronunciation mode: ${tradition === "classical" ? "Classical" : "Ecclesiastical"}. Click to switch.`
    );
  }

  const macBtn = document.getElementById("macron-toggle");
  const macLabel = document.getElementById("macron-label");
  if (macBtn) macBtn.setAttribute("aria-pressed", String(state.preferences.showMacrons));
  if (macLabel) macLabel.textContent = state.preferences.showMacrons ? "Ā Macrons" : "A No Macrons";

  const stats = getDeckStats(state.srsDeck);
  const dueBadge = document.getElementById("nav-due-badge");
  if (dueBadge) {
    dueBadge.textContent = String(stats.due);
    dueBadge.hidden = stats.due === 0;
  }

  document.querySelectorAll(".nav-btn[data-view]").forEach((btn) => {
    if (btn.dataset.view === activeView) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  });

  const versionBtn = document.getElementById("app-version");
  if (versionBtn) {
    versionBtn.textContent = `v${APP_VERSION}`;
    versionBtn.setAttribute("aria-label", `v${APP_VERSION} — View changelog`);
  }
}

// --- Word Inspector Popover ---
const inspectorEl = document.getElementById("word-inspector");
let inspectorDismissTimer = null;

function clearInspectorDismissTimer() {
  if (inspectorDismissTimer !== null) {
    window.clearTimeout(inspectorDismissTimer);
    inspectorDismissTimer = null;
  }
}

function showInspectorPopover() {
  clearInspectorDismissTimer();
  if (!inspectorEl) return;
  if (typeof inspectorEl.showPopover === "function") {
    try {
      if (!inspectorEl.matches(":popover-open")) {
        inspectorEl.showPopover();
      }
      return;
    } catch {
      // Fall through to attribute fallback
    }
  }
  inspectorEl.setAttribute("data-open", "");
}

function hideInspectorPopover() {
  clearInspectorDismissTimer();
  if (!inspectorEl) return;
  if (typeof inspectorEl.hidePopover === "function") {
    try {
      if (inspectorEl.matches(":popover-open")) {
        inspectorEl.hidePopover();
      }
    } catch {}
  }
  inspectorEl.removeAttribute("data-open");
}

function renderInspector(rawWord, customEntry = null, speakRate = 0.92, autoSpeak = true) {
  inspectorWordRaw = rawWord;
  inspectorCustomEntry = customEntry;

  const tradition = state.preferences.tradition;
  const displayWord = formatLatin(rawWord, state.preferences.showMacrons);
  const heading = document.getElementById("inspector-heading");
  if (heading) heading.textContent = displayWord;

  const pron = pronounceLatin(rawWord, tradition);
  const sylWrap = document.getElementById("inspector-syllables");
  if (sylWrap) {
    const frag = document.createDocumentFragment();
    pron.syllableParts.forEach((part, idx) => {
      if (idx > 0) frag.appendChild(document.createTextNode(" · "));
      const txt = formatLatin(part.text, state.preferences.showMacrons);
      frag.appendChild(
        el("span", {
          className: part.stressed && pron.syllableParts.length > 1 ? "syl-stressed" : "",
          text: part.stressed && pron.syllableParts.length > 1 ? txt.toUpperCase() : txt,
        })
      );
    });
    sylWrap.replaceChildren(frag);
  }

  document.getElementById("insp-classical-btn")?.setAttribute("aria-pressed", String(tradition === "classical"));
  document.getElementById("insp-ecclesiastical-btn")?.setAttribute("aria-pressed", String(tradition === "ecclesiastical"));

  const ipaEl = document.getElementById("inspector-ipa");
  const guideEl = document.getElementById("inspector-guide");
  if (ipaEl) ipaEl.textContent = pron.ipa;
  if (guideEl) guideEl.textContent = pron.guide;

  // Lookup dictionary & morphology
  const analysis = analyzeLatinWord(rawWord);
  const entry = customEntry || analysis.entry;
  inspectorEntry = entry;

  const posEl = document.getElementById("inspector-pos");
  const citEl = document.getElementById("inspector-citation");
  const enclEl = document.getElementById("inspector-enclitic");
  const meaningsEl = document.getElementById("inspector-meanings");
  const morphWrap = document.getElementById("inspector-morph-wrap");
  const morphList = document.getElementById("inspector-morph");
  const derivWrap = document.getElementById("inspector-deriv-wrap");
  const derivList = document.getElementById("inspector-derivs");
  const exWrap = document.getElementById("inspector-example-wrap");
  const exBtn = document.getElementById("inspector-example-btn");
  const exEl = document.getElementById("inspector-example");
  const exEnEl = document.getElementById("inspector-example-en");
  const srsBtn = document.getElementById("inspector-srs-btn");

  if (entry) {
    if (posEl) posEl.textContent = entry.pos || "word";
    if (citEl) citEl.textContent = formatLatin(entry.citation || entry.latin, state.preferences.showMacrons);
    if (meaningsEl) meaningsEl.textContent = (entry.meanings || []).join(", ");

    if (enclEl) {
      if (analysis.enclitic) {
        enclEl.textContent = `Includes enclitic ${analysis.enclitic}`;
        enclEl.hidden = false;
      } else {
        enclEl.hidden = true;
      }
    }

    if (morphWrap && morphList) {
      if (!customEntry && analysis.morphology?.length) {
        morphList.replaceChildren(...analysis.morphology.map((m) => el("li", { text: m })));
        morphWrap.hidden = false;
      } else {
        morphWrap.hidden = true;
      }
    }

    if (derivWrap && derivList) {
      if (entry.derivatives?.length) {
        derivList.replaceChildren(...entry.derivatives.map((d) => el("span", { className: "chip", text: d })));
        derivWrap.hidden = false;
      } else {
        derivWrap.hidden = true;
      }
    }

    if (exWrap && exEl) {
      if (entry.example) {
        const formattedEx = formatLatin(entry.example, state.preferences.showMacrons);
        exEl.textContent = formattedEx;
        if (exBtn) {
          exBtn.dataset.latinPhrase = entry.example;
          exBtn.setAttribute("aria-label", `Listen to example phrase: ${formattedEx}`);
        }
        if (exEnEl) {
          exEnEl.textContent = entry.exampleEnglish || "";
          exEnEl.hidden = !entry.exampleEnglish;
        }
        exWrap.hidden = false;
      } else {
        exWrap.hidden = true;
        if (exEnEl) exEnEl.hidden = true;
      }
    }

    if (srsBtn) {
      const inDeck = Boolean(state.srsDeck.cards[entry.id]);
      srsBtn.hidden = false;
      srsBtn.disabled = inDeck;
      srsBtn.textContent = inDeck ? "In Review Deck ✓" : "Add to Review Deck";
    }
  } else {
    if (posEl) posEl.textContent = "unlisted";
    if (citEl) citEl.textContent = displayWord;
    if (enclEl) enclEl.hidden = true;
    if (meaningsEl) meaningsEl.textContent = "No dictionary entry available.";
    if (morphWrap) morphWrap.hidden = true;
    if (derivWrap) derivWrap.hidden = true;
    if (exWrap) exWrap.hidden = true;
    if (exEnEl) exEnEl.hidden = true;
    if (srsBtn) srsBtn.hidden = true;
  }

  const audioNote = document.getElementById("inspector-audio-note");
  if (autoSpeak) {
    speakLatinWord(rawWord, tradition, speakRate, state.preferences.voiceURI);
    if (audioNote) {
      audioNote.textContent = "";
    }
  }

  showInspectorPopover();
}

function renderGrammarTable(tableSpec, labelText) {
  const thead = el("thead", {}, [
    el("tr", {}, tableSpec.headers.map((h) => el("th", { scope: "col", text: h }))),
  ]);
  const tbody = el(
    "tbody",
    {},
    tableSpec.rows.map((row) =>
      el(
        "tr",
        {},
        row.map((cell, colIdx) => {
          const isObj = cell && typeof cell === "object";
          if (colIdx === 0 && !isObj) {
            return el("th", { scope: "row", text: String(cell) });
          }
          if (isObj) {
            return el("td", {}, [
              renderClickablePassage(cell.latin),
              cell.gloss ? el("span", { className: "table-gloss", text: ` — ${cell.gloss}` }) : null,
            ]);
          }
          return el("td", { text: String(cell) });
        })
      )
    )
  );

  return el("div", { className: "lesson-table-wrap", tabindex: "0", role: "region", "aria-label": labelText }, [
    el("table", { className: "lesson-table" }, [thead, tbody]),
  ]);
}

// --- View 1: Learn (8 Progressive Lessons) ---
const VALID_VIEWS = ["learn", "review", "stories", "translate", "grammar"];

function isValidSavedExercise(ex) {
  if (!ex || typeof ex !== "object" || typeof ex.prompt !== "string") return false;
  if (ex.type === "word-bank") {
    return Array.isArray(ex.tokens) && Array.isArray(ex.answer);
  }
  if (ex.type === "multiple-choice" || ex.type === "fill-ending") {
    return Array.isArray(ex.options) && typeof ex.answer === "string";
  }
  return false;
}

function hasActiveQuizProgress(saved) {
  return Boolean(
    saved &&
      (saved.phase === "quiz" ||
        saved.quizIndex > 0 ||
        saved.answered ||
        (Array.isArray(saved.selectedTokens) && saved.selectedTokens.length > 0))
  );
}

function persistSessionState() {
  state.uiSession = {
    activeView,
    activeLessonNumber: activeLessonSession?.lesson?.number ?? null,
    lessonPhase: activeLessonSession ? lessonPhase : "list",
    activeStoryId,
    storyShowAllEnglish,
    storyRevealedLines: [...storyRevealedLines],
    storyQuizChoice,
  };

  if (activeLessonSession && (lessonPhase === "overview" || lessonPhase === "quiz")) {
    const num = activeLessonSession.lesson.number;
    state.lessonProgress[num] = {
      lessonNumber: num,
      phase: lessonPhase,
      exercises: activeLessonSession.exercises,
      quizIndex: lessonQuizIndex,
      correctCount: lessonCorrectCount,
      answered: lessonAnswered,
      chosenOption: lessonChosenOption,
      lastOutcome: lessonLastOutcome,
      selectedTokens: lessonSelectedTokens.map((t) => ({ tok: t.tok, poolIdx: t.poolIdx })),
      updatedAt: Date.now(),
    };
  }

  saveState(state);
}

function openOrResumeLesson(number, forceRestart = false) {
  const lesson = LESSONS.find((l) => l.number === number);
  if (!lesson) return false;

  const saved = !forceRestart ? state.lessonProgress?.[number] : null;
  if (
    saved &&
    Array.isArray(saved.exercises) &&
    saved.exercises.length > 0 &&
    saved.exercises.every(isValidSavedExercise)
  ) {
    activeLessonSession = {
      lesson,
      reviewCount: saved.exercises.filter((x) => x.isReview).length,
      exercises: saved.exercises,
    };
    lessonPhase = saved.phase === "quiz" ? "quiz" : "overview";
    lessonQuizIndex = Math.max(0, Math.min(Number(saved.quizIndex) || 0, saved.exercises.length - 1));
    lessonCorrectCount = Math.max(0, Math.min(Number(saved.correctCount) || 0, saved.exercises.length));
    lessonAnswered = Boolean(saved.answered);
    lessonChosenOption = saved.chosenOption ?? null;
    lessonLastOutcome =
      saved.lastOutcome && typeof saved.lastOutcome === "object" ? saved.lastOutcome : null;
    lessonSelectedTokens = Array.isArray(saved.selectedTokens)
      ? saved.selectedTokens.filter((t) => t && typeof t.tok === "string" && Number.isInteger(t.poolIdx))
      : [];
    return true;
  }

  activeLessonSession = buildLessonSession(number, state.srsDeck);
  if (!activeLessonSession) return false;
  lessonPhase = "overview";
  lessonQuizIndex = 0;
  lessonCorrectCount = 0;
  lessonAnswered = false;
  lessonChosenOption = null;
  lessonLastOutcome = null;
  lessonSelectedTokens = [];
  return true;
}

function restoreSessionOnBoot() {
  const ui = state.uiSession || {};
  if (VALID_VIEWS.includes(ui.activeView)) {
    activeView = ui.activeView;
  }
  if (activeView === "review") {
    reviewQueue = getDueCards(state.srsDeck);
    reviewRevealed = false;
  }

  if (ui.activeStoryId && STORIES.some((s) => s.id === ui.activeStoryId)) {
    activeStoryId = ui.activeStoryId;
    storyShowAllEnglish = Boolean(ui.storyShowAllEnglish);
    storyRevealedLines = new Set(Array.isArray(ui.storyRevealedLines) ? ui.storyRevealedLines : []);
    storyQuizChoice = ui.storyQuizChoice ?? null;
  }

  if (
    ui.activeLessonNumber &&
    (ui.lessonPhase === "overview" || ui.lessonPhase === "quiz") &&
    LESSONS.some((l) => l.number === ui.activeLessonNumber)
  ) {
    if (openOrResumeLesson(ui.activeLessonNumber, false)) {
      lessonPhase = ui.lessonPhase;
    }
  }
}

function renderLearnView(root) {
  if (lessonPhase === "overview" && activeLessonSession) {
    renderLessonOverview(root);
    return;
  }
  if (lessonPhase === "quiz" && activeLessonSession) {
    renderLessonQuiz(root);
    return;
  }
  if (lessonPhase === "complete" && activeLessonSession) {
    renderLessonComplete(root);
    return;
  }

  const stats = getDeckStats(state.srsDeck);
  const completedCount = state.completedLessons.length;

  const wrapper = el("section", {}, [
    el("h1", { text: "Learn Latin from Scratch" }),
    el("p", {
      className: "section-lead",
      text: "Eight progressive lessons from the Latin alphabet and greetings to past-tense storytelling.",
    }),
    el("div", { className: "stats-grid" }, [
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: `${completedCount} / ${LESSONS.length}` }),
        el("div", { className: "stat-label", text: "Lessons completed" }),
      ]),
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: String(stats.due) }),
        el("div", { className: "stat-label", text: "Cards due for review" }),
      ]),
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: String(stats.mastered) }),
        el("div", { className: "stat-label", text: "Words mastered (7d+)" }),
      ]),
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: `${state.streakDays || 0}d` }),
        el("div", { className: "stat-label", text: "Study streak" }),
      ]),
    ]),
    stats.due > 0
      ? el("div", { className: "tip-strip", style: { "--bg-override": "none" } }, [
          el("span", { text: `You have ${stats.due} vocabulary card${stats.due === 1 ? "" : "s"} ready for spaced review.` }),
          el("button", {
            type: "button",
            className: "btn btn-primary btn-sm",
            text: "Start Daily Review",
          }),
        ])
      : null,
    el(
      "div",
      { className: "card-grid" },
      LESSONS.map((lesson) => {
        const done = state.completedLessons.includes(lesson.number);
        const score = state.lessonScores[lesson.number];
        const saved = state.lessonProgress?.[lesson.number];
        const inProgress = hasActiveQuizProgress(saved);
        const cardBtn = el("button", {
          type: "button",
          className: done && !inProgress ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm",
          text: inProgress ? "Resume Lesson" : done ? "Review Lesson" : "Start Lesson",
        });
        cardBtn.addEventListener("click", () => startLesson(lesson.number));

        const totalSaved = saved?.exercises?.length || 1;
        const currentSavedNum = Math.min((Number(saved?.quizIndex) || 0) + 1, totalSaved);

        return el("article", { className: "card" }, [
          el("div", { className: "card-header" }, [
            el("span", { className: "lesson-num", text: `Lesson ${lesson.number}` }),
            inProgress
              ? el("span", {
                  className: "status-pill review",
                  text: `In Progress · ${currentSavedNum}/${totalSaved}`,
                })
              : done
                ? el("span", {
                    className: "status-pill done",
                    text: score !== undefined ? `Done · ${score}%` : "Done",
                  })
                : null,
          ]),
          el("h2", { text: lesson.title }),
          el("p", { className: "card-sub", text: lesson.subtitle }),
          el("div", { className: "card-footer" }, [
            el("span", { className: "muted-small", text: `~${lesson.estimatedMinutes} min · ${lesson.vocabIds.length} words` }),
            cardBtn,
          ]),
        ]);
      })
    ),
  ]);

  const dailyBtn = wrapper.querySelector(".tip-strip .btn-primary");
  if (dailyBtn) {
    dailyBtn.addEventListener("click", () => switchView("review"));
  }

  clearAndAppend(root, wrapper);
}

function startLesson(number, forceRestart = false) {
  if (!openOrResumeLesson(number, forceRestart)) return;
  renderActiveView();
}

function renderLessonOverview(root) {
  const { lesson, exercises } = activeLessonSession;
  const hasQuizState = lessonQuizIndex > 0 || lessonAnswered || lessonSelectedTokens.length > 0;

  const backBtn = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "← All Lessons" });
  backBtn.addEventListener("click", () => {
    if (
      !hasActiveQuizProgress({
        phase: "overview",
        quizIndex: lessonQuizIndex,
        answered: lessonAnswered,
        selectedTokens: lessonSelectedTokens,
      })
    ) {
      delete state.lessonProgress[lesson.number];
    }
    lessonPhase = "list";
    activeLessonSession = null;
    renderActiveView();
  });

  const beginBtn = el("button", {
    type: "button",
    className: "btn btn-primary",
    text: hasQuizState ? `Continue Exercises (${lessonQuizIndex + 1} / ${exercises.length})` : "Begin Exercises",
  });
  beginBtn.addEventListener("click", () => {
    lessonPhase = "quiz";
    renderActiveView();
  });

  const restartBtn = hasQuizState
    ? el("button", { type: "button", className: "btn btn-secondary", text: "Restart Lesson" })
    : null;
  if (restartBtn) {
    restartBtn.addEventListener("click", () => {
      openOrResumeLesson(lesson.number, true);
      lessonPhase = "quiz";
      renderActiveView();
    });
  }

  const vocabNodes = lesson.vocabIds
    .map((id) => getEntryById(id))
    .filter(Boolean)
    .map((entry) =>
      el("div", { className: "vocab-card" }, [
        makeLatinWordButton(entry.latin),
        el("span", { className: "vocab-gloss", text: entry.meanings[0] }),
        entry.derivatives?.length
          ? el("span", { className: "vocab-deriv", text: `→ ${entry.derivatives.slice(0, 2).join(", ")}` })
          : null,
      ])
    );

  const panel = el("section", { className: "panel" }, [
    el("div", { className: "card-header" }, [
      backBtn,
      el("span", { className: "lesson-num", text: `Lesson ${lesson.number} of ${LESSONS.length}` }),
    ]),
    el("h1", { text: lesson.title, style: { "margin-top": "0.6rem" } }),
    el("p", { className: "section-lead", text: lesson.overview }),
    el("h2", { text: "Key Grammar", style: { "font-size": "1.2rem" } }),
    el(
      "div",
      { className: "highlight-list" },
      lesson.grammarHighlights.map((h) =>
        el("div", { className: "highlight-item" }, [
          el("h3", { text: h.heading }),
          h.body ? el("p", { text: h.body }) : null,
          h.table ? renderGrammarTable(h.table, h.heading) : null,
        ])
      )
    ),
    el("h2", { text: "Lesson Vocabulary", style: { "font-size": "1.2rem" } }),
    el("div", { className: "vocab-chips" }, vocabNodes),
    el("div", { className: "inline-actions" }, [beginBtn, restartBtn]),
  ]);

  clearAndAppend(root, panel);
}

function renderLessonQuiz(root) {
  const { lesson, exercises } = activeLessonSession;
  const current = exercises[lessonQuizIndex];
  const pct = Math.round(((lessonQuizIndex + (lessonAnswered ? 1 : 0)) / exercises.length) * 100);

  const exitBtn = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "← Lesson Intro" });
  exitBtn.addEventListener("click", () => {
    lessonPhase = "overview";
    renderActiveView();
  });

  const panel = el("section", { className: "panel" }, [
    el("div", { className: "card-header" }, [
      exitBtn,
      el("span", {
        className: "status-pill",
        text: `Question ${lessonQuizIndex + 1} / ${exercises.length}`,
      }),
    ]),
    el("div", { className: "progress-track" }, [
      el("div", { className: "progress-fill", style: { "--progress": `${pct}%` } }),
    ]),
    el("h1", { text: lesson.title, style: { "font-size": "1.35rem" } }),
    el("p", { text: current.prompt, style: { "font-weight": "600", "font-size": "1.05rem" } }),
    current.displayLatin
      ? el("div", { className: "exercise-latin" }, [renderClickablePassage(current.displayLatin)])
      : null,
  ]);

  const feedbackContainer = el("div");
  const nextBtn = el("button", {
    type: "button",
    className: "btn btn-primary",
    text: lessonQuizIndex + 1 === exercises.length ? "Finish Lesson" : "Next →",
    hidden: true,
  });
  nextBtn.addEventListener("click", () => {
    if (lessonQuizIndex + 1 < exercises.length) {
      lessonQuizIndex += 1;
      lessonAnswered = false;
      lessonChosenOption = null;
      lessonLastOutcome = null;
      lessonSelectedTokens = [];
      renderActiveView();
    } else {
      completeCurrentLesson();
    }
  });

  function renderFeedbackBanner(isCorrect, explanation) {
    const box = el("div", { className: `feedback-box ${isCorrect ? "ok" : "bad"}`, role: "status" }, [
      el("strong", { text: isCorrect ? "Optime! Correct. " : "Not quite. " }),
      explanation,
    ]);
    feedbackContainer.replaceChildren(box);
    nextBtn.hidden = false;
  }

  function showFeedback(isCorrect, explanation) {
    lessonAnswered = true;
    lessonLastOutcome = { isCorrect, explanation };
    if (isCorrect) lessonCorrectCount += 1;
    // Update SRS card live when a review item is answered
    if (current.isReview && current.reviewCardId && state.srsDeck.cards[current.reviewCardId]) {
      const updated = reviewCard(state.srsDeck.cards[current.reviewCardId], isCorrect ? "good" : "again");
      state.srsDeck.cards[current.reviewCardId] = updated;
    }
    persistSessionState();
    renderFeedbackBanner(isCorrect, explanation);
    nextBtn.focus();
  }

  if (current.type === "multiple-choice" || current.type === "fill-ending") {
    const grid = el("div", { className: "option-grid" });
    const btns = current.options.map((opt) => {
      const b = el("button", {
        type: "button",
        className: "option-btn",
        text: formatLatin(opt, state.preferences.showMacrons),
        disabled: lessonAnswered,
      });
      b.dataset.raw = opt;
      if (lessonAnswered) {
        if (opt === current.answer) b.classList.add("correct");
        else if (lessonChosenOption === opt) b.classList.add("incorrect");
      }
      b.addEventListener("click", () => {
        if (lessonAnswered) return;
        lessonChosenOption = opt;
        const ok = opt === current.answer;
        b.classList.add(ok ? "correct" : "incorrect");
        btns.forEach((x) => {
          x.disabled = true;
          if (x !== b && x.dataset.raw === current.answer) x.classList.add("correct");
        });
        showFeedback(ok, current.explanation);
      });
      return b;
    });
    grid.append(...btns);
    panel.appendChild(grid);
  } else if (current.type === "word-bank") {
    const zone = el("div", { className: "word-bank-zone", "aria-label": "Selected words" });
    const pool = el("div", { className: "word-bank-pool", "aria-label": "Available words" });
    const checkBtn = el("button", { type: "button", className: "btn btn-primary", text: "Check Answer", disabled: lessonAnswered });
    const resetBtn = el("button", { type: "button", className: "btn btn-secondary", text: "Clear", disabled: lessonAnswered });

    function drawTiles() {
      zone.replaceChildren(
        ...lessonSelectedTokens.map((entry, idx) => {
          const tb = el("button", {
            type: "button",
            className: "tile-btn",
            lang: "la",
            text: formatLatin(entry.tok, state.preferences.showMacrons),
            disabled: lessonAnswered,
          });
          tb.addEventListener("click", () => {
            if (lessonAnswered) return;
            lessonSelectedTokens.splice(idx, 1);
            persistSessionState();
            drawTiles();
          });
          return tb;
        })
      );

      const used = new Set(lessonSelectedTokens.map((x) => x.poolIdx));
      pool.replaceChildren(
        ...current.tokens.map((tok, poolIdx) => {
          const tb = el("button", {
            type: "button",
            className: "tile-btn",
            lang: "la",
            text: formatLatin(tok, state.preferences.showMacrons),
            disabled: used.has(poolIdx) || lessonAnswered,
          });
          tb.addEventListener("click", () => {
            if (lessonAnswered) return;
            lessonSelectedTokens.push({ tok, poolIdx });
            persistSessionState();
            drawTiles();
          });
          return tb;
        })
      );
    }

    drawTiles();
    resetBtn.addEventListener("click", () => {
      if (lessonAnswered) return;
      lessonSelectedTokens = [];
      persistSessionState();
      drawTiles();
    });
    checkBtn.addEventListener("click", () => {
      if (lessonAnswered) return;
      const attempt = lessonSelectedTokens.map((x) => x.tok).join(" ");
      const target = current.answer.join(" ");
      const ok = attempt === target;
      checkBtn.disabled = true;
      resetBtn.disabled = true;
      showFeedback(
        ok,
        ok ? current.explanation : `Target answer: ${formatLatin(target, state.preferences.showMacrons)}. ${current.explanation}`
      );
      drawTiles();
    });

    panel.append(zone, pool, el("div", { className: "inline-actions" }, [checkBtn, resetBtn]));
  }

  if (lessonAnswered && lessonLastOutcome) {
    renderFeedbackBanner(Boolean(lessonLastOutcome.isCorrect), lessonLastOutcome.explanation || current.explanation);
  }

  panel.append(feedbackContainer, el("div", { style: { "margin-top": "0.75rem" } }, [nextBtn]));
  clearAndAppend(root, panel);
}

function completeCurrentLesson() {
  const { lesson, exercises } = activeLessonSession;
  const scorePct = Math.round((lessonCorrectCount / exercises.length) * 100);
  if (!state.completedLessons.includes(lesson.number)) {
    state.completedLessons.push(lesson.number);
  }
  state.lessonScores[lesson.number] = Math.max(state.lessonScores[lesson.number] ?? 0, scorePct);
  delete state.lessonProgress[lesson.number];
  seedLessonCards(state.srsDeck, lesson, getEntryById);
  recordActivityStreak(state);
  syncChrome();
  lessonPhase = "complete";
  renderActiveView();
  showToast({
    message: `Lesson ${lesson.number} complete (${scorePct}%)! Vocabulary added to your review deck.`,
    type: "success",
  });
}

function renderLessonComplete(root) {
  const { lesson, exercises } = activeLessonSession;
  const scorePct = Math.round((lessonCorrectCount / exercises.length) * 100);
  const nextNum = lesson.number + 1;

  const listBtn = el("button", { type: "button", className: "btn btn-secondary", text: "Back to Lessons" });
  listBtn.addEventListener("click", () => {
    lessonPhase = "list";
    activeLessonSession = null;
    renderActiveView();
  });

  const nextBtn =
    nextNum <= LESSONS.length
      ? el("button", { type: "button", className: "btn btn-primary", text: `Start Lesson ${nextNum} →` })
      : el("button", { type: "button", className: "btn btn-primary", text: "Read Graded Stories →" });

  nextBtn.addEventListener("click", () => {
    if (nextNum <= LESSONS.length) {
      startLesson(nextNum);
    } else {
      switchView("stories");
    }
  });

  const panel = el("section", { className: "panel", style: { "text-align": "center" } }, [
    el("span", { className: "status-pill done", text: "Euge! Lesson Complete" }),
    el("h1", { text: `Lesson ${lesson.number}: ${lesson.title}`, style: { "margin-top": "0.65rem" } }),
    el("div", { className: "stat-value", text: `${scorePct}%`, style: { "font-size": "2.6rem", margin: "0.75rem 0" } }),
    el("p", {
      className: "section-lead",
      text: `You answered ${lessonCorrectCount} of ${exercises.length} questions accurately.`,
    }),
    el("div", { className: "inline-actions", style: { "justify-content": "center" } }, [listBtn, nextBtn]),
  ]);

  clearAndAppend(root, panel);
}

// --- View 2: Spaced Repetition Review Queue ---
function renderReviewView(root) {
  const stats = getDeckStats(state.srsDeck);
  if (reviewQueue.length === 0) {
    reviewQueue = getDueCards(state.srsDeck);
  }

  const head = el("div", {}, [
    el("h1", { text: "Spaced-Repetition Review" }),
    el("p", {
      className: "section-lead",
      text: "Grade your recall honestly to optimize review intervals. Words you miss return quickly; mastered words stretch days or weeks ahead.",
    }),
    el("div", { className: "stats-grid" }, [
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: String(stats.due) }),
        el("div", { className: "stat-label", text: "Due now" }),
      ]),
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: String(stats.learning) }),
        el("div", { className: "stat-label", text: "Learning (< 7d)" }),
      ]),
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: String(stats.mastered) }),
        el("div", { className: "stat-label", text: "Mastered (7d+)" }),
      ]),
      el("div", { className: "stat-card" }, [
        el("div", { className: "stat-value", text: String(stats.total) }),
        el("div", { className: "stat-label", text: "Total deck cards" }),
      ]),
    ]),
  ]);

  if (stats.total === 0) {
    const startBtn = el("button", { type: "button", className: "btn btn-primary", text: "Go to Lesson 1" });
    startBtn.addEventListener("click", () => {
      switchView("learn");
      startLesson(1);
    });
    clearAndAppend(
      root,
      el("section", {}, [
        head,
        el("div", { className: "panel flashcard" }, [
          el("h2", { text: "Your review deck is empty" }),
          el("p", {
            className: "section-lead",
            text: "Complete Lesson 1 (or click 'Add to Review Deck' on any word inspector) to start building your personalized review queue.",
          }),
          startBtn,
        ]),
      ])
    );
    return;
  }

  if (reviewQueue.length === 0) {
    const practiceBtn = el("button", { type: "button", className: "btn btn-secondary", text: "Practice All Cards Anyway" });
    practiceBtn.addEventListener("click", () => {
      reviewQueue = Object.values(state.srsDeck.cards).slice(0, 12);
      reviewRevealed = false;
      renderActiveView();
    });
    clearAndAppend(
      root,
      el("section", {}, [
        head,
        el("div", { className: "panel flashcard" }, [
          el("h2", { text: "Omnia facta! You're all caught up." }),
          el("p", {
            className: "section-lead",
            text: reviewDoneCount > 0
              ? `Great session—you reviewed ${reviewDoneCount} card${reviewDoneCount === 1 ? "" : "s"} today.`
              : "No cards are due right now. Continue to the next lesson or read a mini-story!",
          }),
          practiceBtn,
        ]),
      ])
    );
    return;
  }

  const card = reviewQueue[0];
  const entry = getEntryById(card.id);
  const pron = pronounceLatin(card.latin, state.preferences.tradition);
  const previews = previewGrades(card);

  const flashcard = el("div", { className: "panel flashcard" }, [
    el("span", {
      className: "status-pill review",
      text: `${reviewQueue.length} remaining · Lesson ${card.lessonNumber || "custom"}`,
    }),
    el("div", { className: "flashcard-word" }, [makeLatinWordButton(card.latin)]),
    el("p", { className: "muted-small", text: `${pron.stressDisplay} · ${pron.ipa}` }),
  ]);

  const listenBtn = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "🔊 Pronounce" });
  listenBtn.addEventListener("click", () => speakLatinWord(card.latin, state.preferences.tradition, 0.92, state.preferences.voiceURI));
  flashcard.appendChild(el("div", { style: { "margin-top": "0.5rem" } }, [listenBtn]));

  if (!reviewRevealed) {
    const showBtn = el("button", {
      type: "button",
      className: "btn btn-primary",
      text: "Show Answer",
      style: { "margin-top": "1.25rem" },
    });
    showBtn.addEventListener("click", () => {
      reviewRevealed = true;
      renderActiveView();
    });
    flashcard.appendChild(showBtn);
  } else {
    const answerBlock = el("div", { className: "flashcard-answer" }, [
      el("h2", { text: entry ? entry.meanings.join(", ") : card.english, style: { "font-size": "1.4rem" } }),
      entry
        ? el("p", { className: "citation", lang: "la", text: formatLatin(entry.citation, state.preferences.showMacrons) })
        : null,
      entry?.derivatives?.length
        ? el("p", { className: "muted-small", text: `Derivatives: ${entry.derivatives.join(", ")}` })
        : null,
      entry?.example
        ? el("p", { className: "inspector-example", lang: "la", style: { "margin-top": "0.5rem" } }, [
            renderClickablePassage(entry.example),
          ])
        : null,
    ]);

    const gradeRow = el("div", { className: "grade-row" }, [
      ["again", "Again", previews.again],
      ["hard", "Hard", previews.hard],
      ["good", "Good", previews.good],
      ["easy", "Easy", previews.easy],
    ].map(([grade, label, intervalLabel]) => {
      const gb = el("button", { type: "button", className: `grade-btn ${grade}` }, [
        el("strong", { text: label }),
        el("span", { text: intervalLabel }),
      ]);
      gb.addEventListener("click", () => {
        const updated = reviewCard(card, grade);
        state.srsDeck.cards[card.id] = updated;
        reviewQueue.shift();
        if (grade === "again") {
          // Re-insert missed card shortly later in the same session
          reviewQueue.splice(Math.min(2, reviewQueue.length), 0, updated);
        }
        reviewDoneCount += 1;
        reviewRevealed = false;
        recordActivityStreak(state);
        saveState(state);
        syncChrome();
        renderActiveView();
      });
      return gb;
    }));

    answerBlock.appendChild(gradeRow);
    flashcard.appendChild(answerBlock);
  }

  clearAndAppend(root, el("section", {}, [head, flashcard]));
}

// --- View 3: Graded Latin Mini-Stories ---
function renderStoriesView(root) {
  if (activeStoryId) {
    const story = STORIES.find((s) => s.id === activeStoryId);
    if (story) {
      renderStoryReader(root, story);
      return;
    }
  }

  const wrapper = el("section", {}, [
    el("h1", { text: "Graded Mini-Stories & Dialogues" }),
    el("p", {
      className: "section-lead",
      text: "Short Roman scenes and dialogues graded by lesson.",
    }),
    el(
      "div",
      { className: "card-grid" },
      STORIES.map((story) => {
        const done = state.completedStories.includes(story.id);
        const openBtn = el("button", {
          type: "button",
          className: done ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm",
          text: done ? "Re-read Story" : "Read Story",
        });
        openBtn.addEventListener("click", () => {
          activeStoryId = story.id;
          storyShowAllEnglish = false;
          storyRevealedLines = new Set();
          storyQuizChoice = null;
          renderActiveView();
        });

        return el("article", { className: "card" }, [
          el("div", { className: "card-header" }, [
            el("span", { className: "lesson-num", text: `${story.level} · After Lesson ${story.recommendedLesson}` }),
            done ? el("span", { className: "status-pill done", text: "Read ✓" }) : null,
          ]),
          el("h2", { lang: "la", text: formatLatin(story.title, state.preferences.showMacrons) }),
          el("p", { className: "card-sub", text: story.subtitle }),
          el("div", { className: "card-footer" }, [
            el("span", { className: "muted-small", text: `${story.lines.length} lines` }),
            openBtn,
          ]),
        ]);
      })
    ),
  ]);

  clearAndAppend(root, wrapper);
}

function renderStoryReader(root, story) {
  const backBtn = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "← All Stories" });
  backBtn.addEventListener("click", () => {
    activeStoryId = null;
    renderActiveView();
  });

  const toggleAllBtn = el("button", {
    type: "button",
    className: "btn btn-secondary btn-sm",
    text: storyShowAllEnglish ? "Hide All English" : "Show All English",
  });
  toggleAllBtn.addEventListener("click", () => {
    storyShowAllEnglish = !storyShowAllEnglish;
    renderActiveView();
  });

  const linesWrap = el(
    "div",
    { className: "story-lines" },
    story.lines.map((line, idx) => {
      const revealed = storyShowAllEnglish || storyRevealedLines.has(idx);
      const revealBtn = el("button", {
        type: "button",
        className: "link-btn muted-small",
        text: revealed ? "Hide translation" : "Show translation",
      });
      revealBtn.addEventListener("click", () => {
        if (storyRevealedLines.has(idx)) {
          storyRevealedLines.delete(idx);
        } else {
          storyRevealedLines.add(idx);
        }
        renderActiveView();
      });

      return el("div", { className: "story-line" }, [
        el("p", { className: "story-latin" }, [
          line.speaker ? el("span", { className: "story-speaker", text: `${formatLatin(line.speaker, state.preferences.showMacrons)}:` }) : null,
          renderClickablePassage(line.latin),
        ]),
        revealed ? el("p", { className: "story-english", text: line.english }) : null,
        el("div", {}, [revealBtn]),
      ]);
    })
  );

  // Comprehension question
  const qOpts = el(
    "div",
    { className: "option-grid" },
    story.question.options.map((opt) => {
      const isChosen = storyQuizChoice === opt;
      const isRight = opt === story.question.answer;
      let cls = "option-btn";
      if (storyQuizChoice !== null) {
        if (isRight) cls += " correct";
        else if (isChosen && !isRight) cls += " incorrect";
      }
      const b = el("button", {
        type: "button",
        className: cls,
        text: formatLatin(opt, state.preferences.showMacrons),
        disabled: storyQuizChoice !== null,
      });
      b.addEventListener("click", () => {
        storyQuizChoice = opt;
        if (opt === story.question.answer && !state.completedStories.includes(story.id)) {
          state.completedStories.push(story.id);
          recordActivityStreak(state);
          saveState(state);
          showToast({ message: "Story comprehension complete!", type: "success" });
        }
        renderActiveView();
      });
      return b;
    })
  );

  const panel = el("section", { className: "panel" }, [
    el("div", { className: "card-header" }, [backBtn, toggleAllBtn]),
    el("h1", { lang: "la", text: formatLatin(story.title, state.preferences.showMacrons), style: { "margin-top": "0.65rem" } }),
    el("p", { className: "section-lead", text: story.subtitle }),
    linesWrap,
    el("div", { className: "cultural-note" }, [
      el("strong", { text: "Cultural & Grammar Note: " }),
      story.culturalNote,
    ]),
    el("h2", { text: "Comprehension Check", style: { "font-size": "1.15rem" } }),
    el("p", { text: story.question.prompt }),
    qOpts,
    storyQuizChoice !== null
      ? el("div", { className: `feedback-box ${storyQuizChoice === story.question.answer ? "ok" : "bad"}` }, [
          el("strong", { text: storyQuizChoice === story.question.answer ? "Optime! " : "Look closer: " }),
          story.question.explanation,
        ])
      : null,
  ]);

  clearAndAppend(root, panel);
}

// --- View 4: Translator (Offline Lexicon + Optional Gemini AI Fallback) ---
function renderTranslateView(root) {
  const apiKey = getGeminiApiKey();

  const input = el("input", {
    type: "search",
    id: "translate-input",
    placeholder: "Enter an English or Latin word (e.g., water, love, friend, puella, Caesar)...",
    value: lastTranslateQuery,
    "aria-label": "Word or phrase to translate",
  });

  const submitBtn = el("button", { type: "submit", className: "btn btn-primary", text: "Translate" });
  const form = el("form", { className: "search-form" }, [input, submitBtn]);

  const searchLandmark = el("search", {}, [form]);

  const runLocalLookup = (rawQ) => {
    const q = rawQ.trim();
    if (!q) return;
    lastTranslateQuery = q;
    lastAiResult = null;
    lastTranslateResult = translateWord(q);
    renderActiveView();
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runLocalLookup(input.value);
  });

  const quickWords = ["water", "love", "friend", "book", "king", "night", "walk", "hello", "goodbye", "puellam", "amāmus"];
  const quickRow = el("div", { className: "quick-words" }, [
    el("span", { className: "muted-small", text: "Try:" }),
    ...quickWords.map((w) => {
      const qb = el("button", { type: "button", className: "pill-btn", text: w });
      qb.addEventListener("click", () => runLocalLookup(w));
      return qb;
    }),
  ]);

  const resultsBox = el("div", { className: "result-list" });

  async function runGeminiFallback(q) {
    const key = getGeminiApiKey();
    if (!key) {
      openSettingsDialog();
      return;
    }
    try {
      showToast({ message: `Asking Gemini AI to translate “${q}”…`, type: "info", timeoutMs: 2500 });
      lastAiResult = await translateWithGemini(q, key);
      renderActiveView();
    } catch (err) {
      showToast({ message: err.message || "AI translation failed.", type: "error", critical: true });
    }
  }

  if (lastTranslateResult) {
    if (lastTranslateResult.results.length > 0) {
      const headingText =
        lastTranslateResult.direction === "en-to-la"
          ? `English → Latin matches for “${lastTranslateResult.query}”`
          : `Latin → English analysis for “${lastTranslateResult.query}”`;
      resultsBox.appendChild(el("p", { className: "muted-small", text: headingText }));

      for (const item of lastTranslateResult.results) {
        const entry = item.entry;
        const addBtn = el("button", {
          type: "button",
          className: "btn btn-secondary btn-sm",
          text: state.srsDeck.cards[entry.id] ? "In Review Deck ✓" : "Add to Review Deck",
          disabled: Boolean(state.srsDeck.cards[entry.id]),
        });
        addBtn.addEventListener("click", () => {
          ensureWordCard(state.srsDeck, entry, 0);
          saveState(state);
          syncChrome();
          renderActiveView();
          showToast({ message: `Added “${entry.latin}” to your review deck.`, type: "success" });
        });

        const pron = pronounceLatin(entry.latin, state.preferences.tradition);
        resultsBox.appendChild(
          el("article", { className: "result-card" }, [
            el("div", { className: "result-head" }, [
              el("div", { className: "result-latin" }, [makeLatinWordButton(entry.latin)]),
              el("span", { className: "tag", text: entry.pos }),
            ]),
            el("p", { className: "citation", lang: "la", text: formatLatin(entry.citation, state.preferences.showMacrons) }),
            el("p", { className: "muted-small", text: `${pron.stressDisplay} · ${pron.ipa} · “${pron.guide}”` }),
            item.note ? el("p", { className: "enclitic-note", text: item.note }) : null,
            el("p", { text: entry.meanings.join(", "), style: { "font-weight": "600", margin: "0.4rem 0" } }),
            entry.derivatives?.length
              ? el("div", { className: "chip-row", style: { "margin-bottom": "0.5rem" } },
                  entry.derivatives.map((d) => el("span", { className: "chip", text: d }))
                )
              : null,
            entry.example
              ? el("p", { className: "inspector-example", lang: "la", style: { "margin-bottom": "0.5rem" } }, [
                  renderClickablePassage(entry.example),
                ])
              : null,
            addBtn,
          ])
        );
      }
    } else if (!lastAiResult) {
      resultsBox.appendChild(
        el("div", { className: "panel" }, [
          el("h2", { text: `No dictionary match for “${lastTranslateResult.query}”` }),
          el("p", {
            className: "muted-small",
            text: apiKey
              ? "Translate this word or phrase with Gemini."
              : "Add a Gemini API key in Settings to translate words outside the built-in dictionary.",
          }),
          el("div", { className: "inline-actions", style: { "margin-top": "0.75rem" } }, [
            apiKey
              ? (() => {
                  const aiBtn = el("button", { type: "button", className: "btn btn-primary btn-sm", text: "Translate with Gemini AI" });
                  aiBtn.addEventListener("click", () => runGeminiFallback(lastTranslateResult.query));
                  return aiBtn;
                })()
              : (() => {
                  const cfgBtn = el("button", { type: "button", className: "btn btn-primary btn-sm", text: "Configure Gemini API Key" });
                  cfgBtn.addEventListener("click", () => openSettingsDialog());
                  return cfgBtn;
                })(),
          ]),
        ])
      );
    }

    if (lastTranslateResult.results.length > 0 && apiKey && !lastAiResult) {
      const moreAi = el("button", {
        type: "button",
        className: "btn btn-secondary btn-sm",
        text: `Also ask Gemini AI about “${lastTranslateResult.query}”`,
      });
      moreAi.addEventListener("click", () => runGeminiFallback(lastTranslateResult.query));
      resultsBox.appendChild(el("div", {}, [moreAi]));
    }
  }

  if (lastAiResult) {
    const aiPron = pronounceLatin(lastAiResult.latin, state.preferences.tradition);
    const aiCard = el("article", { className: "result-card" }, [
      el("div", { className: "result-head" }, [
        el("div", { className: "result-latin" }, [renderClickablePassage(lastAiResult.latin)]),
        el("span", { className: "tag", text: `AI · ${lastAiResult.pos}` }),
      ]),
      el("p", { className: "citation", lang: "la", text: formatLatin(lastAiResult.citation, state.preferences.showMacrons) }),
      el("p", { className: "muted-small", text: `${aiPron.stressDisplay} · ${aiPron.ipa} · “${aiPron.guide}”` }),
      el("p", { text: lastAiResult.meanings.join(", "), style: { "font-weight": "600", margin: "0.4rem 0" } }),
      lastAiResult.usageNote ? el("p", { className: "cultural-note", text: lastAiResult.usageNote }) : null,
      lastAiResult.example
        ? el("p", { className: "inspector-example", lang: "la" }, [renderClickablePassage(lastAiResult.example)])
        : null,
    ]);
    resultsBox.appendChild(aiCard);
  }

  clearAndAppend(
    root,
    el("section", {}, [
      el("h1", { text: "Translate to Latin" }),
      el("p", {
        className: "section-lead",
        text: "Look up English or Latin words, forms, and derivatives.",
      }),
      searchLandmark,
      quickRow,
      resultsBox,
    ])
  );
}

// --- View 5: Grammar Reference Tabs & Ending Drills ---
function renderGrammarView(root) {
  const tabs = [
    ["declensions", "Noun Declensions"],
    ["conjugations", "Verb Conjugations"],
    ["drills", "Ending Drills"],
  ];

  const tablist = el(
    "div",
    { className: "tablist", role: "tablist", "aria-label": "Grammar reference sections" },
    tabs.map(([id, label]) => {
      const tb = el("button", {
        type: "button",
        className: "tab-btn",
        role: "tab",
        id: `gtab-${id}`,
        "aria-selected": String(grammarTab === id),
        text: label,
      });
      tb.addEventListener("click", () => {
        grammarTab = id;
        renderActiveView();
      });
      return tb;
    })
  );

  // Declensions panel
  const decl = DECLENSION_PARADIGMS.find((d) => d.id === selectedDeclId) ?? DECLENSION_PARADIGMS[0];
  const declSelect = el(
    "select",
    { id: "decl-select", "aria-label": "Choose declension" },
    DECLENSION_PARADIGMS.map((d) => el("option", { value: d.id, text: d.title, selected: d.id === decl.id }))
  );
  declSelect.addEventListener("change", () => {
    selectedDeclId = declSelect.value;
    renderActiveView();
  });

  const declTable = el(
    "div",
    {
      tabindex: "0",
      role: "region",
      "aria-labelledby": "decl-table-caption",
      className: "table-wrapper",
      style: { "--col-2": '"Singular"', "--col-3": '"Plural"' },
    },
    [
      el("table", { className: "paradigm-table" }, [
        el("caption", { id: "decl-table-caption", text: `${decl.title} — ${formatLatin(decl.pattern, state.preferences.showMacrons)}` }),
        el("thead", {}, [
          el("tr", {}, [el("th", { text: "Case" }), el("th", { text: "Singular" }), el("th", { text: "Plural" })]),
        ]),
        el(
          "tbody",
          {},
          decl.rows.map((r) =>
            el("tr", {}, [
              el("th", { text: r.caseName }),
              el("td", {}, [makeLatinWordButton(r.singular), el("span", { className: "muted-small", text: ` (${r.endingSg})` })]),
              el("td", {}, [makeLatinWordButton(r.plural), el("span", { className: "muted-small", text: ` (${r.endingPl})` })]),
            ])
          )
        ),
      ]),
    ]
  );

  function renderGrammarGuideBox(guideSpec) {
    if (!guideSpec) return null;
    return el("details", { className: "grammar-guide", open: true }, [
      el("summary", { text: guideSpec.heading }),
      el("div", { className: "grammar-guide-body" }, [
        el("p", { text: guideSpec.summary }),
        el("p", {}, [
          el("strong", { text: "When & how to use it: " }),
          guideSpec.whenToUse,
        ]),
        guideSpec.exampleLatin
          ? el("p", { className: "grammar-guide-example" }, [
              el("strong", { text: "Example: " }),
              renderClickablePassage(guideSpec.exampleLatin),
              guideSpec.exampleEnglish ? document.createTextNode(` — ${guideSpec.exampleEnglish}`) : null,
            ])
          : null,
      ]),
    ]);
  }

  const declPanel = el(
    "div",
    { role: "tabpanel", "aria-labelledby": "gtab-declensions", hidden: grammarTab !== "declensions" },
    [
      el("div", { className: "tabpanel-inner" }, [
        renderGrammarGuideBox(GRAMMAR_GUIDES.declensions),
        el("div", { className: "select-row" }, [
          el("label", { for: "decl-select", text: "Declension:" }),
          declSelect,
        ]),
        el("p", { className: "cultural-note", text: decl.keyFeature }),
        declTable,
        el("h2", { text: "Quick Guide to the Six Cases", style: { "font-size": "1.15rem", "margin-top": "0.5rem" } }),
        el(
          "div",
          { className: "highlight-list" },
          CASE_NOTES.map((c) =>
            el("div", { className: "highlight-item" }, [
              el("h3", { text: `${c.name} (${c.short})` }),
              el("p", { text: `${c.role} — ` }, [
                renderClickablePassage(c.exampleLatin || c.example),
                c.exampleEnglish ? document.createTextNode(` (${c.exampleEnglish})`) : null,
              ]),
            ])
          )
        ),
      ]),
    ]
  );

  // Conjugations panel
  const conj = CONJUGATION_PARADIGMS.find((c) => c.id === selectedConjId) ?? CONJUGATION_PARADIGMS[0];
  const conjSelect = el(
    "select",
    { id: "conj-select", "aria-label": "Choose conjugation" },
    CONJUGATION_PARADIGMS.map((c) => el("option", { value: c.id, text: c.title, selected: c.id === conj.id }))
  );
  conjSelect.addEventListener("change", () => {
    selectedConjId = conjSelect.value;
    renderActiveView();
  });

  const tenseSelect = el(
    "select",
    { id: "tense-select", "aria-label": "Choose tense" },
    ["present", "imperfect", "future", "perfect"].map((t) =>
      el("option", { value: t, text: t[0].toUpperCase() + t.slice(1), selected: t === selectedTense })
    )
  );
  tenseSelect.addEventListener("change", () => {
    selectedTense = tenseSelect.value;
    renderActiveView();
  });

  const conjRows = conj.tenses[selectedTense] ?? conj.tenses.present;
  const conjTable = el(
    "div",
    {
      tabindex: "0",
      role: "region",
      "aria-labelledby": "conj-table-caption",
      className: "table-wrapper",
      style: { "--col-2": '"Latin Form"', "--col-3": '"Meaning"' },
    },
    [
      el("table", { className: "paradigm-table" }, [
        el("caption", {
          id: "conj-table-caption",
          text: `${conj.title} · ${selectedTense[0].toUpperCase() + selectedTense.slice(1)} Tense`,
        }),
        el("thead", {}, [
          el("tr", {}, [el("th", { text: "Person" }), el("th", { text: "Latin Form" }), el("th", { text: "Meaning" })]),
        ]),
        el(
          "tbody",
          {},
          conjRows.map((r) =>
            el("tr", {}, [
              el("th", { text: r.person }),
              el("td", {}, [makeLatinWordButton(r.form)]),
              el("td", { text: r.gloss }),
            ])
          )
        ),
      ]),
    ]
  );

  const activeTenseNote = TENSE_NOTES[selectedTense] ?? TENSE_NOTES.present;
  const conjPanel = el(
    "div",
    { role: "tabpanel", "aria-labelledby": "gtab-conjugations", hidden: grammarTab !== "conjugations" },
    [
      el("div", { className: "tabpanel-inner" }, [
        renderGrammarGuideBox(GRAMMAR_GUIDES.conjugations),
        el("div", { className: "select-row" }, [
          el("label", { for: "conj-select", text: "Verb Family:" }),
          conjSelect,
          el("label", { for: "tense-select", text: "Tense:" }),
          tenseSelect,
        ]),
        el("p", { className: "muted-small", lang: "la", text: formatLatin(conj.pattern, state.preferences.showMacrons) }),
        conj.keyFeature ? el("p", { className: "cultural-note", text: conj.keyFeature }) : null,
        activeTenseNote
          ? el("p", { className: "tense-note" }, [
              el("strong", { text: `${activeTenseNote.label} tense — when to use it: ` }),
              activeTenseNote.when,
            ])
          : null,
        conjTable,
        el("h2", { text: "Quick Guide to the Four Tenses", style: { "font-size": "1.15rem", "margin-top": "0.5rem" } }),
        el(
          "div",
          { className: "highlight-list" },
          Object.values(TENSE_NOTES).map((t) =>
            el("div", { className: "highlight-item" }, [
              el("h3", { text: `${t.label} Tense` }),
              el("p", { text: t.when }),
            ])
          )
        ),
      ]),
    ]
  );

  // Ending Drills panel
  if (drillItems.length === 0) {
    drillItems = generateEndingDrill({ mode: drillMode, count: 6 });
  }
  const drillPanelInner = el("div", { className: "tabpanel-inner" });
  const modeSel = el(
    "select",
    { id: "drill-mode", "aria-label": "Drill focus" },
    [
      ["all", "Mixed (Nouns & Verbs)"],
      ["nouns", "Noun Cases Only"],
      ["verbs", "Verb Tenses Only"],
    ].map(([val, label]) => el("option", { value: val, text: label, selected: val === drillMode }))
  );
  const newDrillBtn = el("button", { type: "button", className: "btn btn-primary btn-sm", text: "New Drill Set" });
  const startNewDrill = () => {
    drillMode = modeSel.value;
    drillItems = generateEndingDrill({ mode: drillMode, count: 6 });
    drillIndex = 0;
    drillScore = 0;
    drillAnswered = false;
    renderActiveView();
  };
  modeSel.addEventListener("change", startNewDrill);
  newDrillBtn.addEventListener("click", startNewDrill);

  drillPanelInner.appendChild(renderGrammarGuideBox(GRAMMAR_GUIDES.drills));
  drillPanelInner.appendChild(
    el("div", { className: "select-row" }, [el("label", { for: "drill-mode", text: "Focus:" }), modeSel, newDrillBtn])
  );

  if (drillIndex >= drillItems.length) {
    drillPanelInner.appendChild(
      el("div", { className: "panel", style: { "text-align": "center" } }, [
        el("h2", { text: `Drill Complete: ${drillScore} / ${drillItems.length}` }),
        el("p", { className: "muted-small", text: "Keep drilling until endings feel automatic!" }),
        (() => {
          const again = el("button", { type: "button", className: "btn btn-primary", text: "Run Another Set" });
          again.addEventListener("click", startNewDrill);
          return again;
        })(),
      ])
    );
  } else {
    const q = drillItems[drillIndex];
    const card = el("div", { className: "panel" }, [
      el("span", { className: "status-pill", text: `Drill ${drillIndex + 1} / ${drillItems.length}` }),
      el("h2", { text: q.prompt, style: { "margin-top": "0.5rem" } }),
      el("p", { className: "muted-small", text: q.clue }),
    ]);
    const fb = el("div");
    const nxt = el("button", { type: "button", className: "btn btn-primary btn-sm", text: "Next →", hidden: true });
    nxt.addEventListener("click", () => {
      drillIndex += 1;
      drillAnswered = false;
      renderActiveView();
    });

    const opts = el("div", { className: "option-grid" });
    const btns = q.options.map((o) => {
      const b = el("button", {
        type: "button",
        className: "option-btn",
        lang: "la",
        text: formatLatin(o, state.preferences.showMacrons),
      });
      b.dataset.raw = o;
      b.addEventListener("click", () => {
        if (drillAnswered) return;
        drillAnswered = true;
        const ok = o === q.answer;
        if (ok) drillScore += 1;
        b.classList.add(ok ? "correct" : "incorrect");
        btns.forEach((x) => {
          x.disabled = true;
          if (x !== b && x.dataset.raw === q.answer) x.classList.add("correct");
        });
        fb.replaceChildren(
          el("div", { className: `feedback-box ${ok ? "ok" : "bad"}` }, [
            el("strong", { text: ok ? "Correct! " : "Not quite. " }),
            q.explanation,
          ])
        );
        nxt.hidden = false;
      });
      return b;
    });
    opts.append(...btns);
    card.append(opts, fb, nxt);
    drillPanelInner.appendChild(card);
  }

  const drillsPanel = el(
    "div",
    { role: "tabpanel", "aria-labelledby": "gtab-drills", hidden: grammarTab !== "drills" },
    [drillPanelInner]
  );

  clearAndAppend(
    root,
    el("section", {}, [
      el("h1", { text: "Grammar Reference & Ending Drills" }),
      el("p", {
        className: "section-lead",
        text: "Declension paradigms, verb conjugations, and ending practice.",
      }),
      tablist,
      declPanel,
      conjPanel,
      drillsPanel,
    ])
  );
}

// --- Navigation ---
function switchView(view) {
  activeView = view;
  if (view === "review") {
    reviewQueue = getDueCards(state.srsDeck);
    reviewRevealed = false;
  }
  syncChrome();
  renderActiveView();
}

function renderActiveView() {
  const root = document.getElementById("view-root");
  if (!root) return;
  syncChrome();
  switch (activeView) {
    case "review":
      renderReviewView(root);
      break;
    case "stories":
      renderStoriesView(root);
      break;
    case "translate":
      renderTranslateView(root);
      break;
    case "grammar":
      renderGrammarView(root);
      break;
    default:
      renderLearnView(root);
      break;
  }
  persistSessionState();
}

// --- Settings, Changelog & Reset Confirmation Dialogs (Modern Web Guidance: native <dialog> + closedby fallback) ---
const settingsDialog = document.getElementById("settings-dialog");
const changelogDialog = document.getElementById("changelog-dialog");
const confirmResetDialog = document.getElementById("confirm-reset-dialog");

function openConfirmResetDialog() {
  if (!confirmResetDialog) return;
  confirmResetDialog.returnValue = "";
  if (typeof confirmResetDialog.showModal === "function") {
    confirmResetDialog.showModal();
  } else {
    confirmResetDialog.setAttribute("open", "");
  }
}

function performClearAllProgress() {
  const reset = clearLearningProgress(state);
  Object.assign(state, reset);

  activeView = "learn";
  activeLessonSession = null;
  lessonPhase = "list";
  lessonQuizIndex = 0;
  lessonCorrectCount = 0;
  lessonAnswered = false;
  lessonChosenOption = null;
  lessonLastOutcome = null;
  lessonSelectedTokens = [];
  activeStoryId = null;
  storyShowAllEnglish = false;
  storyRevealedLines = new Set();
  storyQuizChoice = null;
  reviewQueue = [];
  reviewRevealed = false;
  reviewDoneCount = 0;

  hideInspectorPopover();
  if (settingsDialog?.open) {
    settingsDialog.close("reset");
  }
  syncChrome();
  renderActiveView();
  showToast({
    message: "All learning progress has been cleared.",
    type: "info",
    timeoutMs: 3600,
  });
}

function attachDialogBackdropFallback(dialogEl) {
  if (!dialogEl || "closedBy" in HTMLDialogElement.prototype) return;
  let pressedOutside = false;
  const isOutside = (ev) => {
    const r = dialogEl.getBoundingClientRect();
    return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
  };
  dialogEl.addEventListener("pointerdown", (ev) => {
    pressedOutside = isOutside(ev);
  });
  dialogEl.addEventListener("pointerup", (ev) => {
    if (pressedOutside && isOutside(ev)) dialogEl.close();
  });
}

function openChangelogDialog() {
  if (!changelogDialog) return;
  const listEl = document.getElementById("changelog-list");
  if (listEl) {
    const entries = getChangelogEntries();
    if (entries.length === 0) {
      listEl.replaceChildren(el("p", { className: "muted-small", text: "No changelog entries available." }));
    } else {
      listEl.replaceChildren(
        ...entries.map((entry) =>
          el("article", { className: "changelog-entry" }, [
            el("div", { className: "changelog-entry-head" }, [
              el("span", { className: "changelog-ver", text: `v${entry.version}` }),
              entry.version === APP_VERSION ? el("span", { className: "tag", text: "Current" }) : null,
              entry.title ? el("span", { className: "changelog-title-text", text: entry.title }) : null,
              entry.date ? el("span", { className: "changelog-date", text: entry.date }) : null,
            ]),
            entry.items.length
              ? el("ul", { className: "changelog-items" }, entry.items.map((item) => el("li", { text: item })))
              : null,
          ])
        )
      );
    }
  }
  if (typeof changelogDialog.showModal === "function") {
    changelogDialog.showModal();
  } else {
    changelogDialog.setAttribute("open", "");
  }
}

function updateSystemSchemeLabel() {
  const lbl = document.getElementById("system-scheme-label");
  if (!lbl) return;
  const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  lbl.textContent = `System default (currently ${dark ? "dark" : "light"})`;
}

function populateVoiceSelect() {
  const voiceSelect = document.getElementById("setting-voice");
  if (!voiceSelect) return;
  const voices = listAvailableVoices();
  const autoOpt = el("option", {
    value: "auto",
    text: "Auto (Studio Latin Audio — Charon + Natural Fallback)",
  });
  voiceSelect.replaceChildren(
    autoOpt,
    ...voices.map((v) =>
      el("option", {
        value: v.voiceURI || v.name,
        text: `${v.name} (${v.lang})`,
      })
    )
  );
  voiceSelect.value = state.preferences.voiceURI || "auto";
  if (!voiceSelect.value) voiceSelect.value = "auto";
}

function openSettingsDialog() {
  if (!settingsDialog) return;
  const form = document.getElementById("settings-form");
  if (form) {
    const tradInput = form.querySelector(`input[name="tradition"][value="${state.preferences.tradition}"]`);
    if (tradInput) tradInput.checked = true;
    const macInput = document.getElementById("setting-macrons");
    if (macInput) macInput.checked = Boolean(state.preferences.showMacrons);
    populateVoiceSelect();
    const scheme = getStoredColorScheme();
    const schemeInput = form.querySelector(`input[name="color-scheme"][value="${scheme}"]`);
    if (schemeInput) schemeInput.checked = true;
    const keyInput = document.getElementById("gemini-key-input");
    if (keyInput) keyInput.value = getGeminiApiKey();
  }
  updateSystemSchemeLabel();
  if (typeof settingsDialog.showModal === "function") {
    settingsDialog.showModal();
  } else {
    settingsDialog.setAttribute("open", "");
  }
}

function setupEventListeners() {
  // Delegated click handler for ANY Latin word across the entire app
  document.addEventListener("click", (e) => {
    const wordBtn = e.target.closest?.("[data-latin-word]");
    if (!wordBtn) {
      if (inspectorEl?.hasAttribute("data-open") && !inspectorEl.contains(e.target)) {
        hideInspectorPopover();
      }
      return;
    }
    const rawWord = wordBtn.dataset.latinWord;
    if (!rawWord) return;
    wordBtn.classList.add("speaking");
    window.setTimeout(() => wordBtn.classList.remove("speaking"), 700);
    renderInspector(rawWord, null, 0.92, true);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && inspectorEl?.hasAttribute("data-open")) {
      hideInspectorPopover();
    }
  });

  // Primary navigation
  document.querySelectorAll(".nav-btn[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // Header toggles
  document.getElementById("tradition-toggle")?.addEventListener("click", () => {
    state.preferences.tradition = state.preferences.tradition === "classical" ? "ecclesiastical" : "classical";
    saveState(state);
    syncChrome();
    if (inspectorWordRaw && (inspectorEl?.matches?.(":popover-open") || inspectorEl?.hasAttribute("data-open"))) {
      renderInspector(inspectorWordRaw, inspectorCustomEntry, 0.92, false);
    }
    showToast({
      message: `Pronunciation set to ${state.preferences.tradition === "classical" ? "Classical Restored" : "Ecclesiastical"}.`,
      type: "info",
      timeoutMs: 2600,
    });
  });

  document.getElementById("macron-toggle")?.addEventListener("click", () => {
    state.preferences.showMacrons = !state.preferences.showMacrons;
    saveState(state);
    renderActiveView();
    if (inspectorWordRaw && (inspectorEl?.matches?.(":popover-open") || inspectorEl?.hasAttribute("data-open"))) {
      renderInspector(inspectorWordRaw, inspectorCustomEntry, 0.92, false);
    }
  });

  // Inspector controls
  function hasInspectorTextSelection() {
    const sel = window.getSelection?.();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) return false;
    return Boolean(
      (sel.anchorNode && inspectorEl?.contains(sel.anchorNode)) ||
      (sel.focusNode && inspectorEl?.contains(sel.focusNode))
    );
  }

  let inspectorPress = null;

  inspectorEl?.addEventListener("pointerdown", (e) => {
    clearInspectorDismissTimer();
    inspectorPress = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
      pointerType: e.pointerType || "mouse",
      hadSelection: hasInspectorTextSelection(),
    };
  });

  inspectorEl?.addEventListener("dblclick", clearInspectorDismissTimer);
  document.addEventListener("selectionchange", () => {
    if (hasInspectorTextSelection()) {
      clearInspectorDismissTimer();
    }
  });

  document.getElementById("inspector-close")?.addEventListener("click", () => {
    clearInspectorDismissTimer();
    hideInspectorPopover();
  });

  inspectorEl?.addEventListener("click", (e) => {
    if (e.target.closest?.("#inspector-close")) {
      clearInspectorDismissTimer();
      hideInspectorPopover();
      return;
    }
    if (e.target.closest?.("button:not(:disabled), a, input, select, textarea")) {
      return;
    }
    if (e.detail > 1 || hasInspectorTextSelection()) {
      clearInspectorDismissTimer();
      return;
    }

    if (inspectorPress) {
      const moved = Math.hypot(e.clientX - inspectorPress.x, e.clientY - inspectorPress.y);
      const heldMs = Date.now() - inspectorPress.time;
      const hadSelection = inspectorPress.hadSelection;
      const pointerType = inspectorPress.pointerType;
      inspectorPress = null;

      // Drag-select, mobile long-press (>= 260ms), or click clearing a selection: keep open
      if (moved > 6 || heldMs >= 260 || hadSelection) {
        return;
      }

      // Touch single-taps don't use double-click for word selection, so close immediately
      if (pointerType === "touch") {
        hideInspectorPopover();
        return;
      }
    }

    // Mouse/pen single-click: short 210ms window so double-clicking a word to copy works natively
    clearInspectorDismissTimer();
    inspectorDismissTimer = window.setTimeout(() => {
      inspectorDismissTimer = null;
      if (!hasInspectorTextSelection()) {
        hideInspectorPopover();
      }
    }, 210);
  });
  document.getElementById("inspector-listen")?.addEventListener("click", () => {
    if (inspectorWordRaw) speakLatinWord(inspectorWordRaw, state.preferences.tradition, 0.95, state.preferences.voiceURI);
  });
  document.getElementById("inspector-slow")?.addEventListener("click", () => {
    if (inspectorWordRaw) speakLatinWord(inspectorWordRaw, state.preferences.tradition, 0.62, state.preferences.voiceURI);
  });
  document.getElementById("inspector-example-btn")?.addEventListener("click", (ev) => {
    const btn = ev.currentTarget;
    const phrase = btn?.dataset?.latinPhrase;
    if (!phrase) return;
    btn.classList.add("speaking");
    window.setTimeout(() => btn.classList.remove("speaking"), 900);
    speakLatinPhrase(phrase, state.preferences.tradition, 0.9, state.preferences.voiceURI);
  });
  document.getElementById("insp-classical-btn")?.addEventListener("click", () => {
    state.preferences.tradition = "classical";
    saveState(state);
    syncChrome();
    if (inspectorWordRaw) renderInspector(inspectorWordRaw, inspectorCustomEntry, 0.92, true);
  });
  document.getElementById("insp-ecclesiastical-btn")?.addEventListener("click", () => {
    state.preferences.tradition = "ecclesiastical";
    saveState(state);
    syncChrome();
    if (inspectorWordRaw) renderInspector(inspectorWordRaw, inspectorCustomEntry, 0.92, true);
  });
  document.getElementById("inspector-srs-btn")?.addEventListener("click", () => {
    if (!inspectorEntry) return;
    ensureWordCard(state.srsDeck, inspectorEntry, 0);
    saveState(state);
    syncChrome();
    const srsBtn = document.getElementById("inspector-srs-btn");
    if (srsBtn) {
      srsBtn.disabled = true;
      srsBtn.textContent = "In Review Deck ✓";
    }
    showToast({ message: `Added “${inspectorEntry.latin}” to your review deck.`, type: "success" });
  });

  // Settings & changelog modal triggers & handlers
  document.getElementById("settings-btn")?.addEventListener("click", openSettingsDialog);
  document.getElementById("footer-settings-btn")?.addEventListener("click", openSettingsDialog);
  document.getElementById("app-version")?.addEventListener("click", openChangelogDialog);

  document.getElementById("test-audio-btn")?.addEventListener("click", async () => {
    const voiceChoice = document.getElementById("setting-voice")?.value || state.preferences.voiceURI;
    const res = speakLatinWord("salvē", state.preferences.tradition, 0.9, voiceChoice);
    const status = document.getElementById("test-audio-status");
    if (status && res.ready) {
      status.textContent = "Loading speech voice…";
    }
    const finalRes = res.ready ? await res.ready : res;
    if (status) {
      status.textContent =
        finalRes.method === "studio"
          ? `Played studio Latin (“${finalRes.spokenText}”) via ${finalRes.voiceName}`
          : finalRes.method === "speech"
            ? `Spoke “${finalRes.spokenText}” via ${finalRes.voiceName}`
            : finalRes.method === "cadence"
              ? "Played stress-cadence tone (no TTS voice detected)"
              : finalRes.method === "cancelled"
                ? ""
                : "Visual guide only";
    }
  });

  document.getElementById("clear-gemini-key-btn")?.addEventListener("click", () => {
    const input = document.getElementById("gemini-key-input");
    if (input) input.value = "";
    setGeminiApiKey("");
    showToast({ message: "Gemini API key cleared from browser storage.", type: "info" });
  });

  document.getElementById("clear-progress-btn")?.addEventListener("click", openConfirmResetDialog);

  document.getElementById("save-settings-btn")?.addEventListener("click", () => {
    const form = document.getElementById("settings-form");
    if (form) {
      const trad = form.querySelector('input[name="tradition"]:checked')?.value || "classical";
      const mac = Boolean(document.getElementById("setting-macrons")?.checked);
      const voiceURI = document.getElementById("setting-voice")?.value || "auto";
      const scheme = form.querySelector('input[name="color-scheme"]:checked')?.value || "system";
      const key = document.getElementById("gemini-key-input")?.value ?? "";

      state.preferences.tradition = trad;
      state.preferences.showMacrons = mac;
      state.preferences.voiceURI = voiceURI;
      saveState(state);
      applyColorScheme(scheme);
      setGeminiApiKey(key);
    }
    settingsDialog?.close("save");
    renderActiveView();
    showToast({ message: "Settings saved.", type: "success", timeoutMs: 2600 });
  });

  // Clear stale returnValue on dialog close
  settingsDialog?.addEventListener("close", () => {
    settingsDialog.returnValue = "";
  });
  changelogDialog?.addEventListener("close", () => {
    changelogDialog.returnValue = "";
  });
  confirmResetDialog?.addEventListener("close", () => {
    const choice = confirmResetDialog.returnValue;
    confirmResetDialog.returnValue = "";
    if (choice === "confirm") {
      performClearAllProgress();
    }
  });

  // Mandatory fallback for browsers without <dialog closedby="any">
  attachDialogBackdropFallback(settingsDialog);
  attachDialogBackdropFallback(changelogDialog);
  attachDialogBackdropFallback(confirmResetDialog);

  // Keep OS theme, speech voices, & cross-tab color scheme changes live
  window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", updateSystemSchemeLabel);
  window.speechSynthesis?.addEventListener?.("voiceschanged", () => {
    if (settingsDialog?.open) populateVoiceSelect();
  });
  window.addEventListener("storage", (ev) => {
    if (ev.key === "latin_color_scheme") {
      applyColorScheme(ev.newValue || "system");
    }
  });
  window.addEventListener("pagehide", persistSessionState);
}

// --- Boot ---
try {
  const cleanUrl = new URL(window.location.href);
  if (cleanUrl.searchParams.has("v") || cleanUrl.searchParams.has("t")) {
    cleanUrl.searchParams.delete("v");
    cleanUrl.searchParams.delete("t");
    window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
  }
} catch {
  // Ignore URL cleanup errors in constrained environments
}
restoreSessionOnBoot();
setupEventListeners();
syncChrome();
renderActiveView();
initVersionChecker(APP_VERSION);
