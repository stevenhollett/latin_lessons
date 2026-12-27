/**
 * Interactive Latin Declension & Conjugation Reference Paradigms and Ending Drill Generator.
 */

export const CASE_NOTES = [
  {
    name: "Nominative",
    short: "Nom.",
    role: "Subject or predicate noun (who/what does the action)",
    example: "Puella amat. (The girl loves.)",
    exampleLatin: "Puella amat.",
    exampleEnglish: "The girl loves.",
  },
  {
    name: "Genitive",
    short: "Gen.",
    role: "Possession, origin, or 'of' relationships",
    example: "Liber puellae (The book of the girl / the girl's book)",
    exampleLatin: "Liber puellae",
    exampleEnglish: "The book of the girl / the girl's book",
  },
  {
    name: "Dative",
    short: "Dat.",
    role: "Indirect object ('to' or 'for' whom)",
    example: "Dōnum puellae dō. (I give a gift to the girl.)",
    exampleLatin: "Dōnum puellae dō.",
    exampleEnglish: "I give a gift to the girl.",
  },
  {
    name: "Accusative",
    short: "Acc.",
    role: "Direct object, motion toward, or duration",
    example: "Puellam videō. (I see the girl.)",
    exampleLatin: "Puellam videō.",
    exampleEnglish: "I see the girl.",
  },
  {
    name: "Ablative",
    short: "Abl.",
    role: "Means, place where, accompaniment, separation ('by/with/from/in')",
    example: "In vīllā sum. (I am in the house.)",
    exampleLatin: "In vīllā sum.",
    exampleEnglish: "I am in the house.",
  },
  {
    name: "Vocative",
    short: "Voc.",
    role: "Direct address (calling someone by name)",
    example: "Salvē, amīce! (Hello, friend!)",
    exampleLatin: "Salvē, amīce!",
    exampleEnglish: "Hello, friend!",
  },
];

export const DECLENSION_PARADIGMS = [
  {
    id: "decl-1",
    title: "1st Declension (mostly Feminine)",
    pattern: "puella, puellae, f. — girl",
    keyFeature: "Genitive singular ends in -ae. Most nouns are feminine (exceptions: agricola, poēta, nauta).",
    rows: [
      { caseName: "Nominative", singular: "puella", plural: "puellae", endingSg: "-a", endingPl: "-ae" },
      { caseName: "Genitive", singular: "puellae", plural: "puellārum", endingSg: "-ae", endingPl: "-ārum" },
      { caseName: "Dative", singular: "puellae", plural: "puellīs", endingSg: "-ae", endingPl: "-īs" },
      { caseName: "Accusative", singular: "puellam", plural: "puellās", endingSg: "-am", endingPl: "-ās" },
      { caseName: "Ablative", singular: "puellā", plural: "puellīs", endingSg: "-ā", endingPl: "-īs" },
      { caseName: "Vocative", singular: "puella", plural: "puellae", endingSg: "-a", endingPl: "-ae" },
    ],
  },
  {
    id: "decl-2m",
    title: "2nd Declension (Masculine)",
    pattern: "amīcus, amīcī, m. — friend",
    keyFeature: "Genitive singular ends in -ī. Watch the unique vocative singular -e (amīce!).",
    rows: [
      { caseName: "Nominative", singular: "amīcus", plural: "amīcī", endingSg: "-us", endingPl: "-ī" },
      { caseName: "Genitive", singular: "amīcī", plural: "amīcōrum", endingSg: "-ī", endingPl: "-ōrum" },
      { caseName: "Dative", singular: "amīcō", plural: "amīcīs", endingSg: "-ō", endingPl: "-īs" },
      { caseName: "Accusative", singular: "amīcum", plural: "amīcōs", endingSg: "-um", endingPl: "-ōs" },
      { caseName: "Ablative", singular: "amīcō", plural: "amīcīs", endingSg: "-ō", endingPl: "-īs" },
      { caseName: "Vocative", singular: "amīce", plural: "amīcī", endingSg: "-e", endingPl: "-ī" },
    ],
  },
  {
    id: "decl-2n",
    title: "2nd Declension (Neuter)",
    pattern: "dōnum, dōnī, n. — gift",
    keyFeature: "Neuter Law: Nominative & Accusative are always identical, and their plural always ends in -a.",
    rows: [
      { caseName: "Nominative", singular: "dōnum", plural: "dōna", endingSg: "-um", endingPl: "-a" },
      { caseName: "Genitive", singular: "dōnī", plural: "dōnōrum", endingSg: "-ī", endingPl: "-ōrum" },
      { caseName: "Dative", singular: "dōnō", plural: "dōnīs", endingSg: "-ō", endingPl: "-īs" },
      { caseName: "Accusative", singular: "dōnum", plural: "dōna", endingSg: "-um", endingPl: "-a" },
      { caseName: "Ablative", singular: "dōnō", plural: "dōnīs", endingSg: "-ō", endingPl: "-īs" },
      { caseName: "Vocative", singular: "dōnum", plural: "dōna", endingSg: "-um", endingPl: "-a" },
    ],
  },
  {
    id: "decl-3mf",
    title: "3rd Declension (Masculine / Feminine)",
    pattern: "rēx, rēgis, m. — king",
    keyFeature: "Genitive singular ends in -is. Always learn the genitive to find the true stem (rēg-).",
    rows: [
      { caseName: "Nominative", singular: "rēx", plural: "rēgēs", endingSg: "—", endingPl: "-ēs" },
      { caseName: "Genitive", singular: "rēgis", plural: "rēgum", endingSg: "-is", endingPl: "-um" },
      { caseName: "Dative", singular: "rēgī", plural: "rēgibus", endingSg: "-ī", endingPl: "-ibus" },
      { caseName: "Accusative", singular: "rēgem", plural: "rēgēs", endingSg: "-em", endingPl: "-ēs" },
      { caseName: "Ablative", singular: "rēge", plural: "rēgibus", endingSg: "-e", endingPl: "-ibus" },
      { caseName: "Vocative", singular: "rēx", plural: "rēgēs", endingSg: "—", endingPl: "-ēs" },
    ],
  },
  {
    id: "decl-3n",
    title: "3rd Declension (Neuter)",
    pattern: "nōmen, nōminis, n. — name",
    keyFeature: "Follows the Neuter Law: Nom./Acc. singular match (nōmen), and plural ends in -a (nōmina).",
    rows: [
      { caseName: "Nominative", singular: "nōmen", plural: "nōmina", endingSg: "—", endingPl: "-a" },
      { caseName: "Genitive", singular: "nōminis", plural: "nōminum", endingSg: "-is", endingPl: "-um" },
      { caseName: "Dative", singular: "nōminī", plural: "nōminibus", endingSg: "-ī", endingPl: "-ibus" },
      { caseName: "Accusative", singular: "nōmen", plural: "nōmina", endingSg: "—", endingPl: "-a" },
      { caseName: "Ablative", singular: "nōmine", plural: "nōminibus", endingSg: "-e", endingPl: "-ibus" },
      { caseName: "Vocative", singular: "nōmen", plural: "nōmina", endingSg: "—", endingPl: "-a" },
    ],
  },
  {
    id: "decl-4",
    title: "4th Declension (u-stems)",
    pattern: "manus, manūs, f. — hand",
    keyFeature: "Genitive singular ends in long -ūs (distinguishing it from nominative short -us).",
    rows: [
      { caseName: "Nominative", singular: "manus", plural: "manūs", endingSg: "-us", endingPl: "-ūs" },
      { caseName: "Genitive", singular: "manūs", plural: "manuum", endingSg: "-ūs", endingPl: "-uum" },
      { caseName: "Dative", singular: "manuī", plural: "manibus", endingSg: "-uī", endingPl: "-ibus" },
      { caseName: "Accusative", singular: "manum", plural: "manūs", endingSg: "-um", endingPl: "-ūs" },
      { caseName: "Ablative", singular: "manū", plural: "manibus", endingSg: "-ū", endingPl: "-ibus" },
      { caseName: "Vocative", singular: "manus", plural: "manūs", endingSg: "-us", endingPl: "-ūs" },
    ],
  },
  {
    id: "decl-5",
    title: "5th Declension (e-stems)",
    pattern: "diēs, diēī, m. — day",
    keyFeature: "Genitive singular ends in -ēī / -eī. Nearly all 5th declension nouns are feminine (diēs is usually masculine).",
    rows: [
      { caseName: "Nominative", singular: "diēs", plural: "diēs", endingSg: "-ēs", endingPl: "-ēs" },
      { caseName: "Genitive", singular: "diēī", plural: "diērum", endingSg: "-ēī", endingPl: "-ērum" },
      { caseName: "Dative", singular: "diēī", plural: "diēbus", endingSg: "-ēī", endingPl: "-ēbus" },
      { caseName: "Accusative", singular: "diem", plural: "diēs", endingSg: "-em", endingPl: "-ēs" },
      { caseName: "Ablative", singular: "diē", plural: "diēbus", endingSg: "-ē", endingPl: "-ēbus" },
      { caseName: "Vocative", singular: "diēs", plural: "diēs", endingSg: "-ēs", endingPl: "-ēs" },
    ],
  },
];

export const CONJUGATION_PARADIGMS = [
  {
    id: "conj-1",
    title: "1st Conjugation (-āre)",
    pattern: "amō, amāre, amāvī — love",
    tenses: {
      present: [
        { person: "1st sg (I)", form: "amō", gloss: "I love" },
        { person: "2nd sg (you)", form: "amās", gloss: "you love" },
        { person: "3rd sg (he/she/it)", form: "amat", gloss: "he/she loves" },
        { person: "1st pl (we)", form: "amāmus", gloss: "we love" },
        { person: "2nd pl (you all)", form: "amātis", gloss: "you all love" },
        { person: "3rd pl (they)", form: "amant", gloss: "they love" },
      ],
      imperfect: [
        { person: "1st sg (I)", form: "amābam", gloss: "I was loving" },
        { person: "2nd sg (you)", form: "amābās", gloss: "you were loving" },
        { person: "3rd sg (he/she/it)", form: "amābat", gloss: "he/she was loving" },
        { person: "1st pl (we)", form: "amābāmus", gloss: "we were loving" },
        { person: "2nd pl (you all)", form: "amābātis", gloss: "you all were loving" },
        { person: "3rd pl (they)", form: "amābant", gloss: "they were loving" },
      ],
      future: [
        { person: "1st sg (I)", form: "amābō", gloss: "I will love" },
        { person: "2nd sg (you)", form: "amābis", gloss: "you will love" },
        { person: "3rd sg (he/she/it)", form: "amābit", gloss: "he/she will love" },
        { person: "1st pl (we)", form: "amābimus", gloss: "we will love" },
        { person: "2nd pl (you all)", form: "amābitis", gloss: "you all will love" },
        { person: "3rd pl (they)", form: "amābunt", gloss: "they will love" },
      ],
      perfect: [
        { person: "1st sg (I)", form: "amāvī", gloss: "I loved / have loved" },
        { person: "2nd sg (you)", form: "amāvistī", gloss: "you loved" },
        { person: "3rd sg (he/she/it)", form: "amāvit", gloss: "he/she loved" },
        { person: "1st pl (we)", form: "amāvimus", gloss: "we loved" },
        { person: "2nd pl (you all)", form: "amāvistis", gloss: "you all loved" },
        { person: "3rd pl (they)", form: "amāvērunt", gloss: "they loved" },
      ],
    },
  },
  {
    id: "conj-2",
    title: "2nd Conjugation (-ēre)",
    pattern: "videō, vidēre, vīdī — see",
    tenses: {
      present: [
        { person: "1st sg (I)", form: "videō", gloss: "I see" },
        { person: "2nd sg (you)", form: "vidēs", gloss: "you see" },
        { person: "3rd sg (he/she/it)", form: "videt", gloss: "he/she sees" },
        { person: "1st pl (we)", form: "vidēmus", gloss: "we see" },
        { person: "2nd pl (you all)", form: "vidētis", gloss: "you all see" },
        { person: "3rd pl (they)", form: "vident", gloss: "they see" },
      ],
      imperfect: [
        { person: "1st sg (I)", form: "vidēbam", gloss: "I was seeing" },
        { person: "2nd sg (you)", form: "vidēbās", gloss: "you were seeing" },
        { person: "3rd sg (he/she/it)", form: "vidēbat", gloss: "he/she was seeing" },
        { person: "1st pl (we)", form: "vidēbāmus", gloss: "we were seeing" },
        { person: "2nd pl (you all)", form: "vidēbātis", gloss: "you all were seeing" },
        { person: "3rd pl (they)", form: "vidēbant", gloss: "they were seeing" },
      ],
      future: [
        { person: "1st sg (I)", form: "vidēbō", gloss: "I will see" },
        { person: "2nd sg (you)", form: "vidēbis", gloss: "you will see" },
        { person: "3rd sg (he/she/it)", form: "vidēbit", gloss: "he/she will see" },
        { person: "1st pl (we)", form: "vidēbimus", gloss: "we will see" },
        { person: "2nd pl (you all)", form: "vidēbitis", gloss: "you all will see" },
        { person: "3rd pl (they)", form: "vidēbunt", gloss: "they will see" },
      ],
      perfect: [
        { person: "1st sg (I)", form: "vīdī", gloss: "I saw" },
        { person: "2nd sg (you)", form: "vīdistī", gloss: "you saw" },
        { person: "3rd sg (he/she/it)", form: "vīdit", gloss: "he/she saw" },
        { person: "1st pl (we)", form: "vīdimus", gloss: "we saw" },
        { person: "2nd pl (you all)", form: "vīdistis", gloss: "you all saw" },
        { person: "3rd pl (they)", form: "vīdērunt", gloss: "they saw" },
      ],
    },
  },
  {
    id: "conj-3",
    title: "3rd Conjugation (-ere)",
    pattern: "dūcō, dūcere, dūxī — lead",
    tenses: {
      present: [
        { person: "1st sg (I)", form: "dūcō", gloss: "I lead" },
        { person: "2nd sg (you)", form: "dūcis", gloss: "you lead" },
        { person: "3rd sg (he/she/it)", form: "dūcit", gloss: "he/she leads" },
        { person: "1st pl (we)", form: "dūcimus", gloss: "we lead" },
        { person: "2nd pl (you all)", form: "dūcitis", gloss: "you all lead" },
        { person: "3rd pl (they)", form: "dūcunt", gloss: "they lead" },
      ],
      imperfect: [
        { person: "1st sg (I)", form: "dūcēbam", gloss: "I was leading" },
        { person: "2nd sg (you)", form: "dūcēbās", gloss: "you were leading" },
        { person: "3rd sg (he/she/it)", form: "dūcēbat", gloss: "he/she was leading" },
        { person: "1st pl (we)", form: "dūcēbāmus", gloss: "we were leading" },
        { person: "2nd pl (you all)", form: "dūcēbātis", gloss: "you all were leading" },
        { person: "3rd pl (they)", form: "dūcēbant", gloss: "they were leading" },
      ],
      future: [
        { person: "1st sg (I)", form: "dūcam", gloss: "I will lead" },
        { person: "2nd sg (you)", form: "dūcēs", gloss: "you will lead" },
        { person: "3rd sg (he/she/it)", form: "dūcet", gloss: "he/she will lead" },
        { person: "1st pl (we)", form: "dūcēmus", gloss: "we will lead" },
        { person: "2nd pl (you all)", form: "dūcētis", gloss: "you all will lead" },
        { person: "3rd pl (they)", form: "dūcent", gloss: "they will lead" },
      ],
      perfect: [
        { person: "1st sg (I)", form: "dūxī", gloss: "I led" },
        { person: "2nd sg (you)", form: "dūxistī", gloss: "you led" },
        { person: "3rd sg (he/she/it)", form: "dūxit", gloss: "he/she led" },
        { person: "1st pl (we)", form: "dūximus", gloss: "we led" },
        { person: "2nd pl (you all)", form: "dūxistis", gloss: "you all led" },
        { person: "3rd pl (they)", form: "dūxērunt", gloss: "they led" },
      ],
    },
  },
  {
    id: "conj-4",
    title: "4th Conjugation (-īre)",
    pattern: "audiō, audīre, audīvī — hear",
    tenses: {
      present: [
        { person: "1st sg (I)", form: "audiō", gloss: "I hear" },
        { person: "2nd sg (you)", form: "audīs", gloss: "you hear" },
        { person: "3rd sg (he/she/it)", form: "audit", gloss: "he/she hears" },
        { person: "1st pl (we)", form: "audīmus", gloss: "we hear" },
        { person: "2nd pl (you all)", form: "audītis", gloss: "you all hear" },
        { person: "3rd pl (they)", form: "audiunt", gloss: "they hear" },
      ],
      imperfect: [
        { person: "1st sg (I)", form: "audiēbam", gloss: "I was hearing" },
        { person: "2nd sg (you)", form: "audiēbās", gloss: "you were hearing" },
        { person: "3rd sg (he/she/it)", form: "audiēbat", gloss: "he/she was hearing" },
        { person: "1st pl (we)", form: "audiēbāmus", gloss: "we were hearing" },
        { person: "2nd pl (you all)", form: "audiēbātis", gloss: "you all were hearing" },
        { person: "3rd pl (they)", form: "audiēbant", gloss: "they were hearing" },
      ],
      future: [
        { person: "1st sg (I)", form: "audiam", gloss: "I will hear" },
        { person: "2nd sg (you)", form: "audiēs", gloss: "you will hear" },
        { person: "3rd sg (he/she/it)", form: "audiet", gloss: "he/she will hear" },
        { person: "1st pl (we)", form: "audiēmus", gloss: "we will hear" },
        { person: "2nd pl (you all)", form: "audiētis", gloss: "you all will hear" },
        { person: "3rd pl (they)", form: "audient", gloss: "they will hear" },
      ],
      perfect: [
        { person: "1st sg (I)", form: "audīvī", gloss: "I heard" },
        { person: "2nd sg (you)", form: "audīvistī", gloss: "you heard" },
        { person: "3rd sg (he/she/it)", form: "audīvit", gloss: "he/she heard" },
        { person: "1st pl (we)", form: "audīvimus", gloss: "we heard" },
        { person: "2nd pl (you all)", form: "audīvistis", gloss: "you all heard" },
        { person: "3rd pl (they)", form: "audīvērunt", gloss: "they heard" },
      ],
    },
  },
  {
    id: "conj-sum",
    title: "Irregular Verb: sum (to be)",
    pattern: "sum, esse, fuī — be",
    tenses: {
      present: [
        { person: "1st sg (I)", form: "sum", gloss: "I am" },
        { person: "2nd sg (you)", form: "es", gloss: "you are" },
        { person: "3rd sg (he/she/it)", form: "est", gloss: "he/she/it is" },
        { person: "1st pl (we)", form: "sumus", gloss: "we are" },
        { person: "2nd pl (you all)", form: "estis", gloss: "you all are" },
        { person: "3rd pl (they)", form: "sunt", gloss: "they are" },
      ],
      imperfect: [
        { person: "1st sg (I)", form: "eram", gloss: "I was" },
        { person: "2nd sg (you)", form: "erās", gloss: "you were" },
        { person: "3rd sg (he/she/it)", form: "erat", gloss: "he/she/it was" },
        { person: "1st pl (we)", form: "erāmus", gloss: "we were" },
        { person: "2nd pl (you all)", form: "erātis", gloss: "you all were" },
        { person: "3rd pl (they)", form: "erant", gloss: "they were" },
      ],
      future: [
        { person: "1st sg (I)", form: "erō", gloss: "I will be" },
        { person: "2nd sg (you)", form: "eris", gloss: "you will be" },
        { person: "3rd sg (he/she/it)", form: "erit", gloss: "he/she/it will be" },
        { person: "1st pl (we)", form: "erimus", gloss: "we will be" },
        { person: "2nd pl (you all)", form: "eritis", gloss: "you all will be" },
        { person: "3rd pl (they)", form: "erunt", gloss: "they will be" },
      ],
      perfect: [
        { person: "1st sg (I)", form: "fuī", gloss: "I was / have been" },
        { person: "2nd sg (you)", form: "fuistī", gloss: "you were" },
        { person: "3rd sg (he/she/it)", form: "fuit", gloss: "he/she/it was" },
        { person: "1st pl (we)", form: "fuimus", gloss: "we were" },
        { person: "2nd pl (you all)", form: "fuistis", gloss: "you all were" },
        { person: "3rd pl (they)", form: "fuērunt", gloss: "they were" },
      ],
    },
  },
];

/**
 * Deterministic shuffle fallback using optional seed or Math.random.
 */
function pickItems(pool, count, rng = Math.random) {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/**
 * Generate interactive case/verb ending drill questions.
 */
export function generateEndingDrill({ mode = "all", count = 6, rng = Math.random } = {}) {
  const nounPool = [];
  for (const decl of DECLENSION_PARADIGMS) {
    for (const row of decl.rows) {
      if (row.caseName === "Vocative") continue;
      nounPool.push({
        id: `${decl.id}-${row.caseName}-sg`,
        category: "noun",
        prompt: `${decl.title}: ${row.caseName} Singular`,
        clue: decl.pattern,
        answer: row.singular,
        ending: row.endingSg,
        poolForms: decl.rows.flatMap((r) => [r.singular, r.plural]),
        explanation: `In ${decl.title}, ${row.caseName.toLowerCase()} singular is ${row.singular} (${row.endingSg}).`,
      });
      nounPool.push({
        id: `${decl.id}-${row.caseName}-pl`,
        category: "noun",
        prompt: `${decl.title}: ${row.caseName} Plural`,
        clue: decl.pattern,
        answer: row.plural,
        ending: row.endingPl,
        poolForms: decl.rows.flatMap((r) => [r.singular, r.plural]),
        explanation: `In ${decl.title}, ${row.caseName.toLowerCase()} plural is ${row.plural} (${row.endingPl}).`,
      });
    }
  }

  const verbPool = [];
  for (const conj of CONJUGATION_PARADIGMS) {
    for (const [tense, rows] of Object.entries(conj.tenses)) {
      const tenseLabel = tense[0].toUpperCase() + tense.slice(1);
      for (const row of rows) {
        verbPool.push({
          id: `${conj.id}-${tense}-${row.person}`,
          category: "verb",
          prompt: `${conj.title}: ${tenseLabel}, ${row.person}`,
          clue: `"${row.gloss}" — ${conj.pattern}`,
          answer: row.form,
          ending: "",
          poolForms: rows.map((r) => r.form).concat(
            Object.values(conj.tenses).flatMap((tr) => tr.slice(0, 3).map((x) => x.form))
          ),
          explanation: `${row.form} means "${row.gloss}" (${tenseLabel} tense, ${row.person}).`,
        });
      }
    }
  }

  const sourcePool = mode === "nouns" ? nounPool : mode === "verbs" ? verbPool : [...nounPool, ...verbPool];
  const selected = pickItems(sourcePool, count, rng);

  return selected.map((item) => {
    const distractors = pickItems(
      [...new Set(item.poolForms.filter((f) => f !== item.answer))],
      3,
      rng
    );
    const options = pickItems([item.answer, ...distractors], 4, rng);
    return {
      id: item.id,
      category: item.category,
      prompt: item.prompt,
      clue: item.clue,
      answer: item.answer,
      options,
      explanation: item.explanation,
    };
  });
}
