/**
 * Platform-agnostic Latin phonetics, syllabification, stress, and macron utilities.
 * Supports both Classical Restored (1st c. BCE/CE Rome) and Ecclesiastical (Italianate) traditions.
 */

const MACRON_MAP = {
  "ā": "a",
  "ē": "e",
  "ī": "i",
  "ō": "o",
  "ū": "u",
  "ȳ": "y",
  "Ā": "A",
  "Ē": "E",
  "Ī": "I",
  "Ō": "O",
  "Ū": "U",
  "Ȳ": "Y",
  "ă": "a",
  "ĕ": "e",
  "ĭ": "i",
  "ŏ": "o",
  "ŭ": "u",
  "Ă": "A",
  "Ĕ": "E",
  "Ĭ": "I",
  "Ŏ": "O",
  "Ŭ": "U",
};

const LONG_VOWELS = new Set(["ā", "ē", "ī", "ō", "ū", "ȳ"]);
const BASE_VOWELS = new Set(["a", "e", "i", "o", "u", "y"]);
const DIPHTHONGS = new Set(["ae", "au", "oe", "ei", "eu", "ui"]);
const PRIMARY_DIPHTHONGS = new Set(["ae", "au", "oe"]);
const MUTA = new Set(["p", "b", "t", "d", "c", "g", "f"]);
const LIQUIDA = new Set(["r", "l"]);

export function stripMacrons(text = "") {
  return String(text).replace(/[āēīōūȳĀĒĪŌŪȲăĕĭŏŭĂĔĬŎŬ]/g, (ch) => MACRON_MAP[ch] ?? ch);
}

export function formatLatin(text = "", showMacrons = true) {
  return showMacrons ? String(text) : stripMacrons(text);
}

export function normalizeKey(text = "") {
  return stripMacrons(String(text))
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/^[^a-z]+|[^a-z]+$/g, "")
    .replace(/j/g, "i");
}

function isVowelChar(ch) {
  if (!ch) return false;
  const lower = ch.toLowerCase();
  return LONG_VOWELS.has(lower) || BASE_VOWELS.has(lower) || Object.hasOwn(MACRON_MAP, ch);
}

function baseVowel(ch) {
  return stripMacrons(ch).toLowerCase();
}

function isLongVowelChar(ch) {
  return LONG_VOWELS.has(ch.toLowerCase());
}

function isFrontVowel(chars, index) {
  const ch = chars[index];
  if (!ch) return false;
  const b = baseVowel(ch);
  if (b === "e" || b === "i" || b === "y") return true;
  if (b === "a" && chars[index + 1] && baseVowel(chars[index + 1]) === "e") return true;
  if (b === "o" && chars[index + 1] && baseVowel(chars[index + 1]) === "e") return true;
  return false;
}

/**
 * Mark consonantal i/u indices carefully inside a Latin word token.
 */
function analyzeSegments(rawWord) {
  const clean = String(rawWord)
    .trim()
    .replace(/^[^A-Za-zĀĒĪŌŪȲāēīōūȳăĕĭŏŭĂĔĬŎŬ]+|[^A-Za-zĀĒĪŌŪȲāēīōūȳăĕĭŏŭĂĔĬŎŬ]+$/g, "");

  if (!clean) {
    return { clean: "", units: [] };
  }

  const lower = clean.toLowerCase();
  const units = [];
  let i = 0;

  while (i < lower.length) {
    const ch = lower[i];
    const next = lower[i + 1] ?? "";
    const prev = lower[i - 1] ?? "";
    const b = baseVowel(ch);
    const bNext = baseVowel(next);
    const bPrev = baseVowel(prev);

    // Handle qu + vowel as single consonantal onset unit
    if (b === "q" && bNext === "u") {
      units.push({ type: "cons", text: clean.slice(i, i + 2), lower: "qu", isCluster: false });
      i += 2;
      continue;
    }

    // Handle gu + vowel after n (sanguis, lingua)
    if (b === "g" && bNext === "u" && bPrev === "n" && isVowelChar(lower[i + 2])) {
      units.push({ type: "cons", text: clean.slice(i, i + 2), lower: "gu", isCluster: false });
      i += 2;
      continue;
    }

    // Consonantal j -> consonantal i
    if (ch === "j") {
      units.push({ type: "cons", text: clean[i], lower: "i_c" });
      i += 1;
      continue;
    }

    // Consonantal i: word-initial before vowel (iam, Iulius) or intervocalic (maior, cuius)
    if (b === "i" && !isLongVowelChar(ch) && isVowelChar(next)) {
      if (i === 0 || (prev && isVowelChar(prev))) {
        units.push({ type: "cons", text: clean[i], lower: "i_c" });
        i += 1;
        continue;
      }
    }

    // Explicit v is consonantal
    if (b === "v") {
      units.push({ type: "cons", text: clean[i], lower: "v" });
      i += 1;
      continue;
    }

    // Diphthongs
    if (isVowelChar(ch) && next && isVowelChar(next) && !isLongVowelChar(ch) && !isLongVowelChar(next)) {
      const pair = b + bNext;
      if (PRIMARY_DIPHTHONGS.has(pair)) {
        units.push({ type: "vowel", text: clean.slice(i, i + 2), lower: pair, isDiphthong: true, isLong: true });
        i += 2;
        continue;
      }
      // ui is a diphthong mainly in cui, huic
      if (pair === "ui" && (lower === "cui" || lower === "huic" || lower.endsWith("cui"))) {
        units.push({ type: "vowel", text: clean.slice(i, i + 2), lower: pair, isDiphthong: true, isLong: true });
        i += 2;
        continue;
      }
      // eu in heu, seu, neu, neuter, Europa
      if (pair === "eu" && /^(heu|seu|neu|neut|europ)/.test(stripMacrons(lower))) {
        units.push({ type: "vowel", text: clean.slice(i, i + 2), lower: pair, isDiphthong: true, isLong: true });
        i += 2;
        continue;
      }
      // ei in hei, deinde
      if (pair === "ei" && (stripMacrons(lower) === "hei" || stripMacrons(lower) === "ei")) {
        units.push({ type: "vowel", text: clean.slice(i, i + 2), lower: pair, isDiphthong: true, isLong: true });
        i += 2;
        continue;
      }
    }

    // Aspirated digraphs ch, ph, th (treat as single consonant for syllable weight/splitting)
    if ((b === "c" || b === "p" || b === "t") && bNext === "h") {
      units.push({ type: "cons", text: clean.slice(i, i + 2), lower: b + "h" });
      i += 2;
      continue;
    }

    if (isVowelChar(ch)) {
      units.push({
        type: "vowel",
        text: clean[i],
        lower: ch,
        base: b,
        isDiphthong: false,
        isLong: isLongVowelChar(ch),
      });
      i += 1;
      continue;
    }

    units.push({ type: "cons", text: clean[i], lower: b });
    i += 1;
  }

  return { clean, units };
}

/**
 * Syllabify a Latin word and compute its stressed syllable index via the penult rule.
 */
export function syllabifyLatin(rawWord) {
  const { clean, units } = analyzeSegments(rawWord);
  if (!clean || units.length === 0) {
    return { word: "", syllables: [], stressedIndex: 0, syllableUnitSlices: [] };
  }

  const vowelIndices = [];
  for (let i = 0; i < units.length; i += 1) {
    if (units[i].type === "vowel") vowelIndices.push(i);
  }

  if (vowelIndices.length <= 1) {
    return { word: clean, syllables: [clean], stressedIndex: 0, syllableUnitSlices: [units] };
  }

  // Split points in units array (start index of each syllable after the first)
  const starts = [0];
  for (let v = 0; v < vowelIndices.length - 1; v += 1) {
    const leftV = vowelIndices[v];
    const rightV = vowelIndices[v + 1];
    const between = rightV - leftV - 1;

    if (between === 0) {
      // Hiatus between two vowels
      starts.push(rightV);
    } else if (between === 1) {
      const c = units[leftV + 1];
      if (c.lower === "x" || c.lower === "z") {
        // Double consonant acoustically closes preceding syllable
        starts.push(rightV);
      } else {
        starts.push(leftV + 1);
      }
    } else {
      // Check muta cum liquida (p/b/t/d/c/g/f + l/r) on the last two consonants
      const cPrev = units[rightV - 2];
      const cLast = units[rightV - 1];
      const isMutaLiquida =
        between >= 2 &&
        MUTA.has(cPrev.lower) &&
        LIQUIDA.has(cLast.lower) &&
        !(cPrev.lower === "c" && cLast.lower === "h");

      if (isMutaLiquida && between === 2) {
        starts.push(rightV - 2);
      } else {
        // Standard rule: last consonant goes with following syllable
        starts.push(rightV - 1);
      }
    }
  }

  const syllables = [];
  const syllableUnitSlices = [];
  for (let s = 0; s < starts.length; s += 1) {
    const start = starts[s];
    const end = s + 1 < starts.length ? starts[s + 1] : units.length;
    const slice = units.slice(start, end);
    syllableUnitSlices.push(slice);
    syllables.push(slice.map((u) => u.text).join(""));
  }

  // Stress rule (penult rule)
  let stressedIndex = 0;
  if (syllables.length === 2) {
    stressedIndex = 0;
  } else if (syllables.length >= 3) {
    const penultIdx = syllables.length - 2;
    const penultSlice = syllableUnitSlices[penultIdx];
    const penultVowel = penultSlice.find((u) => u.type === "vowel");
    const lastUnit = penultSlice[penultSlice.length - 1];
    const isHeavyByNature = Boolean(penultVowel && (penultVowel.isLong || penultVowel.isDiphthong));
    const isClosedByConsonant = Boolean(lastUnit && lastUnit.type === "cons");
    const nextSliceFirst = syllableUnitSlices[penultIdx + 1]?.[0];
    const endsBeforeXZ = Boolean(penultVowel && lastUnit === penultVowel && nextSliceFirst && (nextSliceFirst.lower === "x" || nextSliceFirst.lower === "z"));
    const isHeavy = isHeavyByNature || isClosedByConsonant || endsBeforeXZ;
    stressedIndex = isHeavy ? penultIdx : syllables.length - 3;
  }

  return {
    word: clean,
    syllables,
    stressedIndex,
    syllableUnitSlices,
  };
}

const IT_STRESS_GRAVE = { a: "à", e: "è", i: "ì", o: "ò", u: "ù", y: "ì" };
const ES_STRESS_ACUTE = { a: "á", e: "é", i: "í", o: "ó", u: "ú", y: "í" };

const EN_TTS_OVERRIDES = {
  shared: {
    et: "ette",
    ita: "it tah",
    non: "known",
    sum: "soom",
    sunt: "soont",
    tu: "too",
    ego: "eggo",
    is: "iss",
    es: "ess",
    est: "est",
    ad: "ahd",
    ab: "ahb",
    a: "ah",
    ex: "eks",
    cum: "koom",
  },
  classical: {
    e: "ay",
    sine: "sinnay",
    mare: "mahray",
    salve: "sahlway",
    vale: "wahlay",
    veni: "waynee",
    vidi: "weedee",
    vici: "weekee",
  },
  ecclesiastical: {
    e: "eh",
    sine: "seeneh",
    mare: "mahreh",
    salve: "sahlveh",
    vale: "vahleh",
    veni: "vehnee",
    vidi: "veedee",
    vici: "veechee",
  },
};

function isFrontVowelUnit(unit, afterUnit) {
  if (!unit || unit.type !== "vowel") return false;
  if (unit.isDiphthong) return unit.lower === "ae" || unit.lower === "oe";
  return unit.base === "e" || unit.base === "i" || unit.base === "y";
}

function accentItalianVowel(text) {
  return text.replace(/[aeiouyAEIOUY]/, (ch) => {
    const lower = ch.toLowerCase();
    return IT_STRESS_GRAVE[lower] ?? ch;
  });
}

function accentSpanishVowel(text) {
  return text.replace(/[aeiouyAEIOUY]/, (ch) => {
    const lower = ch.toLowerCase();
    return ES_STRESS_ACUTE[lower] ?? ch;
  });
}

function renderSyllablePhonetics(slice, nextSlice, prevSyllableLast, tradition, ctx = {}) {
  let ipa = "";
  let guide = "";
  let it = "";
  let es = "";
  let en = "";

  if (!Array.isArray(slice) || slice.length === 0) {
    return { ipa, guide, it, es, en };
  }

  const {
    isStressed = false,
    addItStressMark = false,
    addEsStressMark = false,
    isFirstSyllable = false,
    isLastSyllable = false,
  } = ctx;
  let stressedItDone = false;
  let stressedEsDone = false;

  const maybeStressIt = (str) => {
    if (addItStressMark && isStressed && !stressedItDone && /[aeiouy]/i.test(str)) {
      stressedItDone = true;
      return accentItalianVowel(str);
    }
    return str;
  };

  const maybeStressEs = (str) => {
    if (addEsStressMark && isStressed && !stressedEsDone && /[aeiouy]/i.test(str)) {
      stressedEsDone = true;
      return accentSpanishVowel(str);
    }
    return str;
  };

  const lastUnitInSlice = slice[slice.length - 1];
  const isOpenSyllable = Boolean(lastUnitInSlice && lastUnitInSlice.type === "vowel");

  for (let i = 0; i < slice.length; i += 1) {
    const u = slice[i];
    const nextU = slice[i + 1] ?? nextSlice?.[0] ?? null;
    const prevU = i > 0 ? slice[i - 1] : prevSyllableLast;
    const nextText = nextU ? stripMacrons(nextU.text).toLowerCase() : "";
    const nextStartsFrontRaw = isFrontVowelUnit(nextU);
    const nextStartsFrontPostDiphthong =
      nextU &&
      nextU.type === "vowel" &&
      (nextU.isDiphthong
        ? tradition === "ecclesiastical" && (nextU.lower === "ae" || nextU.lower === "oe")
        : nextU.base === "e" || nextU.base === "i" || nextU.base === "y");
    const isWordFinalUnit = isLastSyllable && i === slice.length - 1;
    const isBeforeVowel = Boolean(nextU && nextU.type === "vowel");
    const isBeforeSWordFinal = isLastSyllable && i === slice.length - 2 && nextU?.lower === "s";

    if (u.type === "vowel") {
      if (u.isDiphthong) {
        if (u.lower === "ae") {
          if (tradition === "classical") {
            ipa += "aj";
            guide += i === 0 ? "eye" : "ai";
            it += maybeStressIt("ai", false);
            es += maybeStressEs("ai");
            en += "ai";
          } else {
            ipa += "ɛ";
            guide += "eh";
            it += maybeStressIt("e", false);
            es += maybeStressEs("e");
            en += isWordFinalUnit ? "eh" : "e";
          }
        } else if (u.lower === "oe") {
          if (tradition === "classical") {
            ipa += "oj";
            guide += "oy";
            it += maybeStressIt("oi", false);
            es += maybeStressEs("oi");
            en += "oy";
          } else {
            ipa += "ɛ";
            guide += "eh";
            it += maybeStressIt("e", false);
            es += maybeStressEs("e");
            en += isWordFinalUnit ? "eh" : "e";
          }
        } else if (u.lower === "au") {
          ipa += "aw";
          guide += "ow";
          it += maybeStressIt("au", false);
          es += maybeStressEs("au");
          en += "ow";
        } else if (u.lower === "ei") {
          ipa += "ej";
          guide += "ay";
          it += maybeStressIt("ei", false);
          es += maybeStressEs("ei");
          en += "ey";
        } else if (u.lower === "eu") {
          ipa += "ew";
          guide += "eh-oo";
          it += maybeStressIt("eu", false);
          es += maybeStressEs("eu");
          en += "eoo";
        } else if (u.lower === "ui") {
          ipa += "uj";
          guide += "oo-ee";
          it += maybeStressIt("ui", false);
          es += maybeStressEs("ui");
          en += "ooee";
        }
      } else {
        const b = u.base;
        const isLong = u.isLong;
        const romVowel = b === "y" ? "i" : b;
        it += maybeStressIt(romVowel, isLong && tradition === "classical");
        es += maybeStressEs(romVowel);

        if (tradition === "classical") {
          switch (b) {
            case "a":
              ipa += isLong ? "aː" : "a";
              guide += isLong || isOpenSyllable ? "ah" : "a";
              if (isWordFinalUnit) {
                en += "ah";
              } else if (isLong && isBeforeSWordFinal) {
                en += "os";
              } else if (isLong) {
                en += "ah";
              } else if (isFirstSyllable && isOpenSyllable && (nextU?.lower === "m" || nextU?.lower === "c" || nextU?.lower === "k")) {
                en += "ah";
              } else if (isFirstSyllable && isOpenSyllable && i === 0 && slice.length === 1 && !isLastSyllable) {
                en += "ah";
              } else {
                en += "a";
              }
              break;
            case "e":
              ipa += isLong ? "eː" : "ɛ";
              guide += isLong ? "ay" : isOpenSyllable ? "eh" : "e";
              en += isLong ? "ay" : isWordFinalUnit ? "eh" : "e";
              break;
            case "i":
              ipa += isLong ? "iː" : "ɪ";
              guide += isLong ? "ee" : isOpenSyllable ? "ih" : "i";
              en += isLong || isBeforeVowel ? "ee" : "i";
              break;
            case "o":
              ipa += isLong ? "oː" : "ɔ";
              guide += isLong ? "oh" : "o";
              en += isWordFinalUnit ? "oh" : "o";
              break;
            case "u":
              ipa += isLong ? "uː" : "ʊ";
              guide += "oo";
              if (prevU?.lower === "p" && isBeforeVowel) {
                en += "oow";
              } else {
                en += "oo";
              }
              break;
            case "y":
              ipa += isLong ? "yː" : "ʏ";
              guide += "ew";
              en += "oo";
              break;
            default:
              ipa += b;
              guide += b;
              en += b;
          }
        } else {
          // Ecclesiastical (Italianate vowels)
          switch (b) {
            case "a":
              ipa += "a";
              guide += isOpenSyllable ? "ah" : "a";
              if (isWordFinalUnit) en += "ah";
              else if (isBeforeSWordFinal) en += "os";
              else en += "a";
              break;
            case "e":
              ipa += "ɛ";
              guide += isOpenSyllable ? "eh" : "e";
              en += isWordFinalUnit ? "eh" : "e";
              break;
            case "i":
              ipa += "i";
              guide += "ee";
              en += isBeforeVowel ? "ee" : "i";
              break;
            case "o":
              ipa += "ɔ";
              guide += isOpenSyllable ? "oh" : "o";
              en += isWordFinalUnit ? "oh" : "o";
              break;
            case "u":
              ipa += "u";
              guide += "oo";
              en += prevU?.lower === "p" && isBeforeVowel ? "oow" : "oo";
              break;
            case "y":
              ipa += "i";
              guide += "ee";
              en += "ee";
              break;
            default:
              ipa += b;
              guide += b;
              en += b;
          }
        }
      }
      continue;
    }

    // Consonant handling
    const c = u.lower;
    if (c === "qu") {
      ipa += "kʷ";
      guide += "kw";
      it += "qu";
      es += "cu";
      en += "kw";
    } else if (c === "gu") {
      ipa += "ɡʷ";
      guide += "gw";
      it += "gu";
      es += "gu";
      en += "gw";
    } else if (c === "i_c") {
      ipa += "j";
      guide += "y";
      it += "i";
      es += "y";
      en += "y";
    } else if (c === "v") {
      if (tradition === "classical") {
        ipa += "w";
        guide += "w";
        const followedByNonUVowel = Boolean(nextU && nextU.type === "vowel" && nextU.base !== "u");
        it += followedByNonUVowel ? "u" : "w";
        es += followedByNonUVowel && prevU?.lower !== "c" ? "hu" : "w";
        en += "w";
      } else {
        ipa += "v";
        guide += "v";
        it += "v";
        es += "v";
        en += "v";
      }
    } else if (c === "c") {
      if (tradition === "ecclesiastical" && prevU?.lower === "s" && nextStartsFrontRaw) {
        // Already rendered as /ʃ/ on the 's'
        continue;
      } else if (tradition === "ecclesiastical" && nextStartsFrontRaw) {
        ipa += "tʃ";
        guide += "ch";
        it += "c";
        es += "ch";
        en += "ch";
      } else {
        ipa += "k";
        guide += "k";
        it += nextStartsFrontPostDiphthong ? "ch" : "c";
        es += nextStartsFrontPostDiphthong ? "qu" : "c";
        en += "k";
      }
    } else if (c === "s") {
      if (tradition === "ecclesiastical" && nextU?.lower === "c") {
        const afterC = slice[i + 2] ?? nextSlice?.[0] ?? null;
        const afterCText = afterC ? stripMacrons(afterC.text).toLowerCase() : "";
        const cFollowedByFront = afterC && afterC.type === "vowel" && /^(e|i|y|ae|oe)/.test(afterCText);
        if (cFollowedByFront) {
          ipa += "ʃ";
          guide += "sh";
          it += "sc";
          es += "sh";
          en += "sh";
          continue;
        }
      }
      ipa += "s";
      guide += "s";
      it += "s";
      es += "s";
      en += "s";
    } else if (c === "g") {
      if (nextU?.lower === "n") {
        if (tradition === "classical") {
          ipa += "ŋ";
          guide += "ng";
          it += "ng";
          es += "ng";
          en += "ng";
        } else {
          ipa += "ɲ";
          guide += "ny";
          it += "gn";
          es += "ñ";
          en += "ny";
        }
      } else if (tradition === "ecclesiastical" && nextStartsFrontRaw) {
        ipa += "dʒ";
        guide += "j";
        it += "g";
        es += "y";
        en += "j";
      } else {
        ipa += "ɡ";
        guide += "g";
        it += nextStartsFrontPostDiphthong ? "gh" : "g";
        es += nextStartsFrontPostDiphthong ? "gu" : "g";
        en += prevU?.type === "vowel" && !prevU.isLong && prevU.base === "e" && isBeforeVowel ? "gg" : "g";
      }
    } else if (c === "n" && prevU?.lower === "g" && tradition === "ecclesiastical") {
      // Consumed in /ɲ/
      continue;
    } else if (c === "t") {
      if (
        tradition === "ecclesiastical" &&
        nextU?.type === "vowel" &&
        nextU.base === "i" &&
        !nextU.isLong &&
        prevU?.lower !== "s" &&
        prevU?.lower !== "t" &&
        prevU?.lower !== "x"
      ) {
        const afterI = slice[i + 2] ?? nextSlice?.[0] ?? null;
        if (afterI?.type === "vowel") {
          ipa += "ts";
          guide += "ts";
          it += "z";
          es += "ts";
          en += "ts";
          continue;
        }
      }
      ipa += "t";
      guide += "t";
      it += "t";
      es += "t";
      en += "t";
    } else if (c === "ch") {
      ipa += tradition === "classical" ? "kʰ" : "k";
      guide += "k";
      it += nextStartsFrontPostDiphthong ? "ch" : "c";
      es += nextStartsFrontPostDiphthong ? "qu" : "c";
      en += "k";
    } else if (c === "ph") {
      ipa += tradition === "classical" ? "pʰ" : "f";
      const ph = tradition === "classical" ? "p" : "f";
      guide += ph;
      it += ph;
      es += ph;
      en += ph;
    } else if (c === "th") {
      ipa += tradition === "classical" ? "tʰ" : "t";
      guide += "t";
      it += "t";
      es += "t";
      en += "t";
    } else if (c === "h") {
      if (tradition === "classical") {
        ipa += "h";
        guide += "h";
        en += "h";
      }
      // Omit silent 'h' in Romance TTS so engines never spell it out
    } else if (c === "x") {
      ipa += "ks";
      guide += "ks";
      it += "cs";
      es += "cs";
      en += "ks";
    } else if (c === "z") {
      ipa += tradition === "classical" ? "z" : "dz";
      guide += tradition === "classical" ? "z" : "dz";
      it += "z";
      es += tradition === "classical" ? "s" : "ds";
      en += tradition === "classical" ? "z" : "dz";
    } else if (c === "b" && (nextU?.lower === "s" || nextU?.lower === "t")) {
      // Latin regressive voicing assimilation: bs -> /ps/, bt -> /pt/ (e.g. urbs = [ʊrps])
      ipa += "p";
      guide += "p";
      it += "p";
      es += "p";
      en += "p";
    } else if (c === "r") {
      ipa += "r";
      guide += "r";
      it += "r";
      es += "r";
      en += "r";
    } else {
      ipa += c;
      guide += c;
      it += c;
      es += c;
      en += c;
    }
  }

  return { ipa, guide, it, es, en };
}

/**
 * Produce full pronunciation metadata for a single Latin word.
 */
export function pronounceLatin(rawWord, tradition = "classical") {
  const mode = tradition === "ecclesiastical" ? "ecclesiastical" : "classical";
  const { word, syllables, stressedIndex, syllableUnitSlices = [] } = syllabifyLatin(rawWord);

  if (!word) {
    return {
      word: "",
      tradition: mode,
      syllables: [],
      syllableParts: [],
      stressedIndex: 0,
      stressDisplay: "",
      ipa: "[]",
      guide: "",
      tts: { la: "", it: "", es: "", en: "" },
      ttsRespelling: "",
      ttsLang: mode === "ecclesiastical" ? "it-IT" : "la",
    };
  }

  const ipaParts = [];
  const guideParts = [];
  const itParts = [];
  const esParts = [];
  const enParts = [];
  const addStressMark = syllables.length > 1;
  const isPenult = syllables.length > 1 && stressedIndex === syllables.length - 2;
  const lastSlice = syllableUnitSlices[syllables.length - 1] ?? [];
  const lastUnit = lastSlice[lastSlice.length - 1] ?? null;
  const endsVowel = lastUnit?.type === "vowel";
  const endsVowelNS = endsVowel || lastUnit?.lower === "n" || lastUnit?.lower === "s";
  const stressedSlice = syllableUnitSlices[stressedIndex] ?? [];
  const nextAfterStressed = syllableUnitSlices[stressedIndex + 1] ?? null;
  const prevBeforeStressed = stressedIndex > 0 ? syllableUnitSlices[stressedIndex - 1] : null;
  const stressedEndsVowel = stressedSlice[stressedSlice.length - 1]?.type === "vowel";
  const nextStartsVowel = nextAfterStressed?.[0]?.type === "vowel";
  const nextStartsClassicalV = Boolean(
    mode === "classical" &&
      nextAfterStressed?.[0]?.lower === "v" &&
      nextAfterStressed?.[1]?.type === "vowel" &&
      nextAfterStressed?.[1]?.base !== "u"
  );
  const hasHiatusAfterStress = Boolean(stressedEndsVowel && nextStartsVowel);
  const hasHiatusBeforeStress = Boolean(
    prevBeforeStressed &&
      prevBeforeStressed[prevBeforeStressed.length - 1]?.type === "vowel" &&
      stressedSlice[0]?.type === "vowel"
  );
  const addEsStressMark =
    addStressMark && !(isPenult && endsVowelNS && !hasHiatusAfterStress && !hasHiatusBeforeStress);
  const addItStressMark =
    addStressMark &&
    !(isPenult && endsVowel && !hasHiatusAfterStress && !hasHiatusBeforeStress && !nextStartsClassicalV);

  for (let s = 0; s < syllables.length; s += 1) {
    const slice = syllableUnitSlices[s];
    const nextSlice = syllableUnitSlices[s + 1] ?? null;
    const prevLast = s > 0 ? syllableUnitSlices[s - 1][syllableUnitSlices[s - 1].length - 1] : null;
    const isStressed = s === stressedIndex;
    const rendered = renderSyllablePhonetics(slice, nextSlice, prevLast, mode, {
      isStressed,
      addItStressMark,
      addEsStressMark,
      isFirstSyllable: s === 0,
      isLastSyllable: s === syllables.length - 1,
    });

    ipaParts.push(isStressed && addStressMark ? `ˈ${rendered.ipa}` : rendered.ipa);
    guideParts.push(isStressed && addStressMark ? rendered.guide.toUpperCase() : rendered.guide.toLowerCase());
    itParts.push(rendered.it);
    esParts.push(rendered.es);
    enParts.push(rendered.en);
  }

  const syllableParts = syllables.map((text, idx) => ({
    text,
    stressed: idx === stressedIndex,
  }));

  const stressDisplay = syllableParts
    .map((p) => (p.stressed && syllables.length > 1 ? p.text.toUpperCase() : p.text.toLowerCase()))
    .join("·");

  const plainKey = stripMacrons(word).toLowerCase();
  const enOverride = EN_TTS_OVERRIDES[mode][plainKey] ?? EN_TTS_OVERRIDES.shared[plainKey];
  let itText = itParts.join("");
  let esText = esParts.join("").replace(/ll/g, "l");
  // Romance TTS engines spell out Latin words with illegal 3-consonant codas (e.g. urbs -> "U-R-B-S")
  // or monosyllabic -bs/-ps codas as acronyms; flag them so auto voice routing uses English ("oorps")
  // and add an explicit stress diacritic on Romance fallbacks to discourage acronym spelling.
  const hasHeavyRomanceCoda =
    /[bcdfghjklmnpqrstvwxz]{3,}$/i.test(esText) ||
    (syllables.length === 1 && /[bp]s$/i.test(esText));
  if (hasHeavyRomanceCoda && syllables.length === 1) {
    itText = accentItalianVowel(itText);
    esText = accentSpanishVowel(esText);
  }
  const tts = {
    la: plainKey,
    it: itText,
    es: esText,
    en: enOverride ?? enParts.join(""),
  };

  return {
    word,
    tradition: mode,
    syllables,
    syllableParts,
    stressedIndex,
    stressDisplay,
    ipa: `[${ipaParts.join(".")}]`,
    guide: guideParts.join("-"),
    tts,
    preferEnglishTts: hasHeavyRomanceCoda,
    ttsRespelling: tts.it,
    ttsLang: "it-IT",
  };
}

/**
 * Tokenize a Latin passage into clickable word tokens and plain punctuation/whitespace tokens.
 */
export function tokenizeLatinPassage(text = "") {
  const regex = /([A-Za-zĀĒĪŌŪȲāēīōūȳăĕĭŏŭĂĔĬŎŬ]+)/g;
  const tokens = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    tokens.push({ type: "word", value: match[1] });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Produce voice-language-matched TTS strings for an entire Latin phrase or sentence,
 * preserving spaces and punctuation pauses between words.
 */
export function pronounceLatinPhrase(rawPhrase, tradition = "classical") {
  const mode = tradition === "ecclesiastical" ? "ecclesiastical" : "classical";
  const tokens = tokenizeLatinPassage(String(rawPhrase ?? "").trim());
  const tts = { la: "", it: "", es: "", en: "" };
  const wordPhonetics = [];

  for (const token of tokens) {
    if (token.type === "word") {
      const p = pronounceLatin(token.value, mode);
      wordPhonetics.push(p);
      tts.la += p.tts.la;
      tts.it += p.tts.it;
      tts.es += p.tts.es;
      tts.en += p.tts.en;
    } else {
      tts.la += token.value;
      tts.it += token.value;
      tts.es += token.value;
      tts.en += token.value;
    }
  }

  return {
    phrase: String(rawPhrase ?? "").trim(),
    tradition: mode,
    wordCount: wordPhonetics.length,
    syllables: wordPhonetics.flatMap((p) => p.syllables),
    stressedIndex: wordPhonetics[0]?.stressedIndex ?? 0,
    preferEnglishTts: wordPhonetics.some((p) => p.preferEnglishTts),
    tts,
  };
}

export { DIPHTHONGS };
