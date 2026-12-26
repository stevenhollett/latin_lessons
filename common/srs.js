/**
 * Platform-agnostic Spaced Repetition System (SM-2 style) for Latin vocabulary & forms.
 */

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialSrsDeck() {
  return {
    cards: {},
  };
}

function createCardRecord(wordId, latin, english, pos, lessonNumber, now) {
  return {
    id: wordId,
    latin,
    english,
    pos: pos || "word",
    lessonNumber: lessonNumber || 0,
    repetitions: 0,
    intervalDays: 0,
    ease: 2.5,
    lapses: 0,
    dueAt: now,
    lastReviewedAt: null,
  };
}

/**
 * Ensure a word exists in the SRS deck (used when clicking "Add to Review Deck").
 */
export function ensureWordCard(deck, entry, lessonNumber = 0, now = Date.now()) {
  const target = deck ?? createInitialSrsDeck();
  if (!entry || !entry.id) return target;
  if (!target.cards[entry.id]) {
    target.cards[entry.id] = createCardRecord(
      entry.id,
      entry.latin,
      Array.isArray(entry.meanings) ? entry.meanings[0] : String(entry.english ?? ""),
      entry.pos,
      lessonNumber,
      now
    );
  }
  return target;
}

/**
 * Seed all vocabulary IDs from a lesson into the SRS deck.
 */
export function seedLessonCards(deck, lesson, lookupEntry, now = Date.now()) {
  const target = deck ?? createInitialSrsDeck();
  if (!lesson || !Array.isArray(lesson.vocabIds)) return target;
  for (const vocabId of lesson.vocabIds) {
    const entry = lookupEntry(vocabId);
    if (entry && !target.cards[vocabId]) {
      target.cards[vocabId] = createCardRecord(
        entry.id,
        entry.latin,
        entry.meanings[0],
        entry.pos,
        lesson.number,
        now
      );
    }
  }
  return target;
}

/**
 * Grade a card using SM-2 inspired scheduling ("again" | "hard" | "good" | "easy").
 * Returns a brand-new updated card object without mutating the original.
 */
export function reviewCard(card, grade, now = Date.now()) {
  const next = { ...card, lastReviewedAt: now };
  const currentEase = Number.isFinite(card.ease) ? card.ease : 2.5;
  const currentInterval = Number.isFinite(card.intervalDays) ? card.intervalDays : 0;
  const reps = Number.isFinite(card.repetitions) ? card.repetitions : 0;

  if (grade === "again") {
    next.repetitions = 0;
    next.lapses = (card.lapses ?? 0) + 1;
    next.ease = Math.max(1.3, +(currentEase - 0.2).toFixed(2));
    next.intervalDays = 0;
    next.dueAt = now + MINUTE_MS;
    next.nextLabel = "1 min";
    return next;
  }

  if (grade === "hard") {
    next.ease = Math.max(1.3, +(currentEase - 0.15).toFixed(2));
    if (reps === 0) {
      next.repetitions = 0;
      next.intervalDays = 0;
      next.dueAt = now + 10 * MINUTE_MS;
      next.nextLabel = "10 min";
    } else {
      const interval = Math.max(1, Math.round(currentInterval * 1.2));
      next.repetitions = reps;
      next.intervalDays = interval;
      next.dueAt = now + interval * DAY_MS;
      next.nextLabel = `${interval} d`;
    }
    return next;
  }

  if (grade === "easy") {
    next.ease = Math.min(3.0, +(currentEase + 0.15).toFixed(2));
    let interval;
    if (reps === 0) {
      interval = 4;
    } else if (reps === 1) {
      interval = 6;
    } else {
      interval = Math.max(currentInterval + 2, Math.round(currentInterval * next.ease * 1.3));
    }
    next.repetitions = reps + 1;
    next.intervalDays = interval;
    next.dueAt = now + interval * DAY_MS;
    next.nextLabel = `${interval} d`;
    return next;
  }

  // Default: "good"
  let interval;
  if (reps === 0) {
    interval = 1;
  } else if (reps === 1) {
    interval = 3;
  } else {
    interval = Math.max(currentInterval + 1, Math.round(currentInterval * currentEase));
  }
  next.repetitions = reps + 1;
  next.intervalDays = interval;
  next.dueAt = now + interval * DAY_MS;
  next.nextLabel = `${interval} d`;
  return next;
}

/**
 * Preview next interval label for each button without mutating state.
 */
export function previewGrades(card, now = Date.now()) {
  return {
    again: reviewCard(card, "again", now).nextLabel,
    hard: reviewCard(card, "hard", now).nextLabel,
    good: reviewCard(card, "good", now).nextLabel,
    easy: reviewCard(card, "easy", now).nextLabel,
  };
}

/**
 * Return all cards due on or before `now`, ordered by earliest due date then lowest ease.
 */
export function getDueCards(deck, now = Date.now()) {
  if (!deck || !deck.cards) return [];
  return Object.values(deck.cards)
    .filter((card) => (card.dueAt ?? 0) <= now)
    .sort((a, b) => (a.dueAt - b.dueAt) || (a.ease - b.ease));
}

/**
 * Pull prior-lesson cards for Spiral Review woven directly into lessons >= 2.
 * Prioritizes due cards, then lowest ease / highest lapses, then least recently reviewed.
 */
export function getSpiralReviewCards(deck, currentLessonNumber, limit = 3, now = Date.now()) {
  if (!deck || !deck.cards || currentLessonNumber < 2) return [];
  const candidates = Object.values(deck.cards).filter(
    (card) => card.lessonNumber > 0 && card.lessonNumber < currentLessonNumber
  );

  candidates.sort((a, b) => {
    const aDue = (a.dueAt ?? 0) <= now ? 0 : 1;
    const bDue = (b.dueAt ?? 0) <= now ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    if ((b.lapses ?? 0) !== (a.lapses ?? 0)) return (b.lapses ?? 0) - (a.lapses ?? 0);
    if ((a.ease ?? 2.5) !== (b.ease ?? 2.5)) return (a.ease ?? 2.5) - (b.ease ?? 2.5);
    return (a.lastReviewedAt ?? 0) - (b.lastReviewedAt ?? 0);
  });

  return candidates.slice(0, limit);
}

/**
 * Summarize deck health and progress statistics.
 */
export function getDeckStats(deck, now = Date.now()) {
  const all = deck && deck.cards ? Object.values(deck.cards) : [];
  const due = all.filter((c) => (c.dueAt ?? 0) <= now).length;
  const mastered = all.filter((c) => (c.intervalDays ?? 0) >= 7).length;
  const learning = all.filter((c) => (c.intervalDays ?? 0) > 0 && (c.intervalDays ?? 0) < 7).length;
  const fresh = all.filter((c) => (c.repetitions ?? 0) === 0).length;

  return {
    total: all.length,
    due,
    mastered,
    learning,
    fresh,
  };
}
