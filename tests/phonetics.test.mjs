import test from "node:test";
import assert from "node:assert/strict";
import {
  formatLatin,
  pronounceLatin,
  stripMacrons,
  syllabifyLatin,
  tokenizeLatinPassage,
} from "../common/phonetics.js";

test("stripMacrons and formatLatin toggle vowel marks cleanly", () => {
  assert.equal(stripMacrons("Vēnī, vīdī, vīcī!"), "Veni, vidi, vici!");
  assert.equal(formatLatin("puellārum", true), "puellārum");
  assert.equal(formatLatin("puellārum", false), "puellarum");
});

test("syllabifyLatin applies the penult stress rule accurately", () => {
  const puella = syllabifyLatin("puella");
  assert.deepEqual(puella.syllables, ["pu", "el", "la"]);
  assert.equal(puella.stressedIndex, 1); // heavy closed penult -el-

  const regina = syllabifyLatin("rēgīna");
  assert.deepEqual(regina.syllables, ["rē", "gī", "na"]);
  assert.equal(regina.stressedIndex, 1); // long penult -gī-

  const femina = syllabifyLatin("fēmina");
  assert.deepEqual(femina.syllables, ["fē", "mi", "na"]);
  assert.equal(femina.stressedIndex, 0); // light penult -mi- -> antepenult
});

test("Classical vs. Ecclesiastical pronunciation rules differ accurately", () => {
  const caesarCl = pronounceLatin("Caesar", "classical");
  const caesarEc = pronounceLatin("Caesar", "ecclesiastical");
  assert.match(caesarCl.ipa, /ˈkaj/);
  assert.match(caesarEc.ipa, /ˈtʃɛ/);

  const veniCl = pronounceLatin("vēnī", "classical");
  const veniEc = pronounceLatin("vēnī", "ecclesiastical");
  assert.match(veniCl.ipa, /ˈweː/);
  assert.match(veniEc.ipa, /ˈvɛ/);

  const viciCl = pronounceLatin("vīcī", "classical");
  const viciEc = pronounceLatin("vīcī", "ecclesiastical");
  assert.match(viciCl.ipa, /k/);
  assert.match(viciEc.ipa, /tʃ/);

  const philoCl = pronounceLatin("philosophia", "classical");
  const philoEc = pronounceLatin("philosophia", "ecclesiastical");
  assert.match(philoCl.ipa, /pʰ/);
  assert.match(philoEc.ipa, /f/);

  const centumCl = pronounceLatin("centum", "classical");
  const centumEc = pronounceLatin("centum", "ecclesiastical");
  assert.match(centumCl.ipa, /^\[ˈk/);
  assert.match(centumEc.ipa, /^\[ˈtʃ/);

  const caelumCl = pronounceLatin("caelum", "classical");
  const caelumEc = pronounceLatin("caelum", "ecclesiastical");
  assert.match(caelumCl.ipa, /kaj/);
  assert.match(caelumEc.ipa, /tʃɛ/);
});

test("tokenizeLatinPassage preserves punctuation and isolates clickable Latin words", () => {
  const tokens = tokenizeLatinPassage("Salvē, Mārce! Estne aquā?");
  const words = tokens.filter((t) => t.type === "word").map((t) => t.value);
  assert.deepEqual(words, ["Salvē", "Mārce", "Estne", "aquā"]);
  assert.equal(tokens.map((t) => t.value).join(""), "Salvē, Mārce! Estne aquā?");
});
