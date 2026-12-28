import test from "node:test";
import assert from "node:assert/strict";
import { LESSONS } from "../common/curriculum.js";
import { LEXICON } from "../common/lexicon.js";
import { CONJUGATION_PARADIGMS, DECLENSION_PARADIGMS } from "../common/paradigms.js";
import {
  formatLatin,
  pronounceLatin,
  pronounceLatinPhrase,
  stripMacrons,
  syllabifyLatin,
  tokenizeLatinPassage,
} from "../common/phonetics.js";
import { STORIES } from "../common/stories.js";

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

test("single-syllable and zero-vowel inputs produce valid pronunciation without throwing", () => {
  const monosyllables = ["et", "nōn", "tū", "sum", "est", "rēx", "nox", "cui", "spqr"];
  for (const word of monosyllables) {
    for (const mode of ["classical", "ecclesiastical"]) {
      const p = pronounceLatin(word, mode);
      assert.equal(p.word, word);
      assert.ok(p.syllableParts.length === 1);
      assert.ok(p.ipa.startsWith("[") && p.ipa.endsWith("]") && p.ipa.length > 2);
      assert.ok(p.guide.length > 0);
    }
  }

  assert.equal(pronounceLatin("et", "classical").ipa, "[ɛt]");
  assert.equal(pronounceLatin("nōn", "classical").ipa, "[noːn]");
  assert.equal(pronounceLatin("tū", "classical").ipa, "[tuː]");
  assert.equal(pronounceLatin("", "classical").ipa, "[]");
});

test("pronounceLatin emits clean voice-language-matched TTS strings with no h-spelling clusters", () => {
  const ita = pronounceLatin("ita", "classical");
  assert.deepEqual(ita.syllables, ["i", "ta"]);
  assert.equal(ita.guide, "IH-tah");
  assert.equal(ita.tts.it, "ita");
  assert.equal(ita.tts.es, "ita");
  assert.equal(ita.tts.en, "it tah");

  const et = pronounceLatin("et", "classical");
  assert.deepEqual(et.syllables, ["et"]);
  assert.equal(et.guide, "et");
  assert.equal(et.tts.it, "et");
  assert.equal(et.tts.es, "et");
  assert.equal(et.tts.en, "ette");

  const caesar = pronounceLatin("Caesar", "classical");
  assert.equal(caesar.guide, "KAI-sar");
  assert.equal(caesar.tts.it, "caisar");
  assert.equal(caesar.tts.es, "caisar");
  assert.equal(caesar.tts.en, "kaisar");

  const veniCl = pronounceLatin("vēnī", "classical");
  assert.equal(veniCl.guide, "WAY-nee");
  assert.equal(veniCl.tts.es, "hueni");
  assert.equal(veniCl.tts.it, "ueni");
  assert.equal(veniCl.tts.en, "waynee");

  const veniEc = pronounceLatin("vēnī", "ecclesiastical");
  assert.equal(veniEc.tts.it, "veni");

  const puer = pronounceLatin("puer", "classical");
  assert.equal(puer.guide, "POO-er");
  assert.equal(puer.tts.en, "poower");
  assert.equal(puer.tts.es, "puer");
  assert.equal(puer.tts.it, "puer");

  const urbs = pronounceLatin("urbs", "classical");
  assert.equal(urbs.ipa, "[ʊrps]");
  assert.equal(urbs.guide, "oorps");
  assert.equal(urbs.tts.en, "oorps");
  assert.equal(urbs.tts.es, "urps");
  assert.equal(urbs.tts.it, "urps");
  assert.equal(urbs.preferEnglishTts, true);

  const urbsPhrase = pronounceLatinPhrase("Rōma urbs est.", "classical");
  assert.equal(urbsPhrase.preferEnglishTts, true);
  assert.equal(urbsPhrase.tts.en, "romah oorps est.");

  const puellaEs = pronounceLatin("puella", "classical");
  assert.equal(puellaEs.tts.es, "puela");
  assert.equal(puellaEs.tts.it, "puella");

  const allWords = new Set();
  for (const e of LEXICON) {
    allWords.add(e.latin);
    for (const t of tokenizeLatinPassage(e.citation || "")) if (t.type === "word") allWords.add(t.value);
    for (const t of tokenizeLatinPassage(e.example || "")) if (t.type === "word") allWords.add(t.value);
  }
  for (const l of LESSONS) {
    for (const ex of l.exercises) {
      for (const t of tokenizeLatinPassage(ex.displayLatin || "")) if (t.type === "word") allWords.add(t.value);
      for (const opt of ex.options || []) for (const t of tokenizeLatinPassage(opt)) if (t.type === "word") allWords.add(t.value);
      for (const tok of ex.tokens || []) allWords.add(tok);
    }
  }
  for (const s of STORIES) {
    for (const t of tokenizeLatinPassage(s.title)) if (t.type === "word") allWords.add(t.value);
    for (const line of s.lines) for (const t of tokenizeLatinPassage(line.latin)) if (t.type === "word") allWords.add(t.value);
  }
  for (const d of DECLENSION_PARADIGMS) for (const r of d.rows) { allWords.add(r.singular); allWords.add(r.plural); }
  for (const c of CONJUGATION_PARADIGMS) for (const rows of Object.values(c.tenses)) for (const r of rows) allWords.add(r.form);

  assert.ok(allWords.size >= 1000, `Expected broad corpus, got ${allWords.size}`);
  for (const word of allWords) {
    for (const mode of ["classical", "ecclesiastical"]) {
      const p = pronounceLatin(word, mode);
      assert.ok(p.ipa.startsWith("[") && p.ipa.endsWith("]"), `Invalid IPA for ${word} (${mode})`);
      assert.doesNotMatch(
        p.tts.it,
        /[aeiouàèéìòóùáíú]h[bcdfghjklmnpqrstvwxz]/i,
        `Illegal vowel+h+consonant in tts.it for ${word} (${mode}): ${p.tts.it}`
      );
      assert.doesNotMatch(
        p.tts.it,
        /[áéíóúàèìòù]/,
        `Avoid synthetic diacritics in tts.it that trigger accent-naming fallback for ${word} (${mode}): ${p.tts.it}`
      );
      assert.doesNotMatch(
        p.tts.es,
        /[áéíóúàèìòù]/,
        `Avoid synthetic diacritics in tts.es that trigger accent-naming fallback for ${word} (${mode}): ${p.tts.es}`
      );
      assert.doesNotMatch(
        p.tts.en,
        /[áéíóúàèìòù]/,
        `Avoid diacritics in tts.en for ${word} (${mode}): ${p.tts.en}`
      );
      assert.doesNotMatch(
        p.tts.es,
        /[aeiouàèéìòóùáíú]h[bcdfghjklmnpqrstvwxz]/i,
        `Illegal vowel+h+consonant in tts.es for ${word} (${mode}): ${p.tts.es}`
      );
      if (!/w/i.test(word)) {
        assert.doesNotMatch(
          p.tts.it,
          /w[aeioyàèìò]/i,
          `Avoid foreign w before non-u vowel in tts.it for ${word} (${mode}): ${p.tts.it}`
        );
        assert.doesNotMatch(
          p.tts.es,
          /w[aeioyáéíó]/i,
          `Avoid foreign w before non-u vowel in tts.es for ${word} (${mode}): ${p.tts.es}`
        );
      }
      assert.doesNotMatch(
        p.tts.en,
        /ihta|eht|ahs|-/i,
        `Problematic English TTS fragment for ${word} (${mode}): ${p.tts.en}`
      );
    }
  }
});

test("pronounceLatinPhrase preserves punctuation and spaces while transducing every word", () => {
  const salveCl = pronounceLatinPhrase("Salvē, amīce!", "classical");
  assert.equal(salveCl.wordCount, 2);
  assert.equal(salveCl.tts.la, "salve, amice!");
  assert.equal(salveCl.tts.it, "salue, amiche!");
  assert.equal(salveCl.tts.es, "salhue, amique!");
  assert.equal(salveCl.tts.en, "sahlway, ahmeekeh!");
  assert.match(salveCl.tts.en, /, /);
  assert.ok(salveCl.tts.en.endsWith("!"));

  const salveEc = pronounceLatinPhrase("Salvē, amīce!", "ecclesiastical");
  assert.notEqual(salveEc.tts.it, salveCl.tts.it);
  assert.match(salveEc.tts.it, /, /);

  const veni = pronounceLatinPhrase("Vēnī, vīdī, vīcī!", "classical");
  assert.equal(veni.wordCount, 3);
  assert.equal(veni.tts.la, "veni, vidi, vici!");
  assert.equal(veni.tts.it, "ueni, uidi, uichi!");
  assert.equal(veni.tts.es, "hueni, huidi, huiqui!");
  assert.equal(veni.tts.en, "waynee, weedee, weekee!");

  const puella = pronounceLatinPhrase("Puella et puer rīdent.", "classical");
  assert.equal(puella.wordCount, 4);
  assert.equal(puella.tts.it, "puella et puer rident.");
  assert.equal(puella.tts.es, "puela et puer rident.");
  assert.equal(puella.tts.en, "poowellah ette poower reedent.");
});
