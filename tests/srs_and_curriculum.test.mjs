import test from "node:test";
import assert from "node:assert/strict";
import { buildLessonSession, LESSONS } from "../common/curriculum.js";
import { getEntryById } from "../common/lexicon.js";
import {
  CONJUGATION_PARADIGMS,
  DECLENSION_PARADIGMS,
  GRAMMAR_GUIDES,
  TENSE_NOTES,
  generateEndingDrill,
} from "../common/paradigms.js";
import {
  createInitialSrsDeck,
  getDeckStats,
  getDueCards,
  reviewCard,
  seedLessonCards,
} from "../common/srs.js";
import { STORIES } from "../common/stories.js";

test("all 8 lessons and 6 stories are complete with valid vocabulary references", () => {
  assert.equal(LESSONS.length, 8);
  assert.equal(STORIES.length, 6);

  const sumHighlight = LESSONS[1].grammarHighlights[0];
  assert.ok(sumHighlight.table, "Lesson 2 sum conjugation should be formatted as a structured table");
  const sumCells = sumHighlight.table.rows.flat().map((c) => (typeof c === "object" ? c.latin : c));
  for (const form of ["sum", "es", "est", "sumus", "estis", "sunt"]) {
    assert.ok(sumCells.includes(form), `Missing '${form}' in Lesson 2 sum table`);
  }

  for (const lesson of LESSONS) {
    assert.ok(lesson.exercises.length >= 5, `Lesson ${lesson.number} needs >= 5 exercises`);
    for (const vocabId of lesson.vocabIds) {
      assert.ok(getEntryById(vocabId), `Missing lexicon entry '${vocabId}' in Lesson ${lesson.number}`);
    }
  }

  for (const story of STORIES) {
    assert.ok(story.lines.length >= 4);
    assert.ok(story.question.options.includes(story.question.answer));
  }
});

test("SRS scheduling progresses correctly across again, hard, good, and easy grades", () => {
  const now = 1_700_000_000_000;
  const deck = createInitialSrsDeck();
  seedLessonCards(deck, LESSONS[0], getEntryById, now);

  const initialStats = getDeckStats(deck, now);
  assert.equal(initialStats.total, LESSONS[0].vocabIds.length);
  assert.equal(initialStats.due, LESSONS[0].vocabIds.length);

  const firstCard = getDueCards(deck, now)[0];

  const againCard = reviewCard(firstCard, "again", now);
  assert.equal(againCard.repetitions, 0);
  assert.equal(againCard.lapses, 1);
  assert.equal(againCard.nextLabel, "1 min");
  assert.ok(againCard.ease < firstCard.ease);

  const hardCard = reviewCard(firstCard, "hard", now);
  assert.equal(hardCard.nextLabel, "10 min");
  assert.ok(hardCard.ease < firstCard.ease);

  const good1 = reviewCard(firstCard, "good", now);
  assert.equal(good1.intervalDays, 1);
  const good2 = reviewCard(good1, "good", now);
  assert.equal(good2.intervalDays, 3);
  const good3 = reviewCard(good2, "good", now);
  assert.ok(good3.intervalDays > 3);

  const easyCard = reviewCard(firstCard, "easy", now);
  assert.equal(easyCard.intervalDays, 4);
  assert.ok(easyCard.ease > firstCard.ease);
});

test("buildLessonSession weaves Spiral Review into Lessons 2 through 8", () => {
  const now = 1_700_000_000_000;
  const deck = createInitialSrsDeck();
  seedLessonCards(deck, LESSONS[0], getEntryById, now);

  const s1 = buildLessonSession(1, deck, now);
  assert.equal(s1.reviewCount, 0);

  for (let n = 2; n <= 8; n += 1) {
    const session = buildLessonSession(n, deck, now);
    assert.ok(session.reviewCount >= 1, `Lesson ${n} should weave in Spiral Review`);
    assert.ok(session.exercises.some((e) => e.isReview));
  }
});

test("declension/conjugation paradigms, grammar guides, and ending drills produce valid choices", () => {
  assert.equal(DECLENSION_PARADIGMS.length, 7);
  assert.equal(CONJUGATION_PARADIGMS.length, 5);

  for (const key of ["declensions", "conjugations", "drills"]) {
    assert.ok(GRAMMAR_GUIDES[key]?.heading?.length > 0, `Missing heading in GRAMMAR_GUIDES.${key}`);
    assert.ok(GRAMMAR_GUIDES[key]?.summary?.length > 20, `Missing summary in GRAMMAR_GUIDES.${key}`);
    assert.ok(GRAMMAR_GUIDES[key]?.whenToUse?.length > 20, `Missing whenToUse in GRAMMAR_GUIDES.${key}`);
  }

  for (const tense of ["present", "imperfect", "future", "perfect"]) {
    assert.ok(TENSE_NOTES[tense]?.when?.length > 15, `Missing tense note for ${tense}`);
  }

  for (const conj of CONJUGATION_PARADIGMS) {
    assert.ok(conj.keyFeature?.length > 15, `Missing keyFeature for ${conj.id}`);
  }

  const drill = generateEndingDrill({ mode: "all", count: 6, rng: () => 0.42 });
  assert.equal(drill.length, 6);
  for (const q of drill) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.includes(q.answer));
  }
});
