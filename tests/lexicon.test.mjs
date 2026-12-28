import test from "node:test";
import assert from "node:assert/strict";
import { analyzeLatinWord, LEXICON, translateWord } from "../common/lexicon.js";

test("lexicon includes over 220 curated Classical Latin entries", () => {
  assert.ok(LEXICON.length >= 220, `Expected >= 220 entries, got ${LEXICON.length}`);
});

test("every lexicon entry has a non-empty Latin example and English translation", () => {
  for (const entry of LEXICON) {
    assert.ok(entry.example && entry.example.trim().length > 0, `Missing example for ${entry.id}`);
    assert.ok(
      entry.exampleEnglish && entry.exampleEnglish.trim().length > 0,
      `Missing exampleEnglish for ${entry.id} (${entry.example})`
    );
  }
});

test("translateWord handles English -> Latin exact words, plurals, verbs, and synonyms", () => {
  const water = translateWord("water");
  assert.equal(water.direction, "en-to-la");
  assert.equal(water.results[0].entry.latin, "aqua");

  const girls = translateWord("girls");
  assert.equal(girls.direction, "en-to-la");
  assert.equal(girls.results[0].entry.latin, "puella");

  const toLove = translateWord("to love");
  assert.equal(toLove.direction, "en-to-la");
  assert.equal(toLove.results[0].entry.latin, "amō");

  const mom = translateWord("mom");
  assert.equal(mom.direction, "en-to-la");
  assert.equal(mom.results[0].entry.latin, "māter");
});

test("translateWord falls back cleanly to Latin -> English for inflected forms", () => {
  const res = translateWord("puellam");
  assert.equal(res.direction, "la-to-en");
  assert.equal(res.results[0].entry.latin, "puella");
  assert.match(res.results[0].note, /acc\. sg\./i);
});

test("analyzeLatinWord parses inflected nouns, verbs, irregulars, and enclitics", () => {
  const puellae = analyzeLatinWord("puellae");
  assert.equal(puellae.found, true);
  assert.equal(puellae.entry.id, "puella");

  const amamus = analyzeLatinWord("amāmus");
  assert.equal(amamus.found, true);
  assert.equal(amamus.entry.id, "amo");
  assert.ok(amamus.morphology.some((m) => m.includes("1st pl.")));

  const portant = analyzeLatinWord("portant");
  assert.equal(portant.found, true);
  assert.equal(portant.entry.id, "porto");

  const regis = analyzeLatinWord("rēgis");
  assert.equal(regis.found, true);
  assert.equal(regis.entry.id, "rex");

  const est = analyzeLatinWord("est");
  assert.equal(est.found, true);
  assert.equal(est.entry.id, "sum");

  const erant = analyzeLatinWord("erant");
  assert.equal(erant.found, true);
  assert.equal(erant.entry.id, "sum");

  const puellaque = analyzeLatinWord("puellaque");
  assert.equal(puellaque.found, true);
  assert.equal(puellaque.entry.id, "puella");
  assert.match(puellaque.enclitic, /-que/);

  const estne = analyzeLatinWord("Estne");
  assert.equal(estne.found, true);
  assert.equal(estne.entry.id, "sum");
  assert.match(estne.enclitic, /-ne/);
});
