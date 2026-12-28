/**
 * 8 Progressive Beginner Latin Lessons ("From Scratch") with integrated Spiral Review.
 */

import { getEntryById } from "./lexicon.js";
import { getSpiralReviewCards } from "./srs.js";

export const LESSONS = [
  {
    number: 1,
    id: "lesson-1-sounds",
    title: "Sounds, Greetings & Macrons",
    subtitle: "Classical pronunciation, long vs. short vowels, and first Roman greetings",
    estimatedMinutes: 6,
    overview:
      "Classical Latin is wonderfully phonetic: once you learn a handful of rules, you can pronounce any word you see.",
    grammarHighlights: [
      {
        heading: "Key Classical Consonants",
        table: {
          headers: ["Letter", "Classical Sound", "Example"],
          rows: [
            ["C", "Always hard /k/", { latin: "Caesar", gloss: "KAI-sar" }],
            ["G", "Always hard /g/", { latin: "ego", gloss: "EH-go" }],
            ["V", "Like English w (/w/)", { latin: "vēnī", gloss: "WAY-nee" }],
            ["I (before vowel)", "Like English y (/j/)", { latin: "iam", gloss: "yam" }],
          ],
        },
      },
      {
        heading: "Macrons (ā, ē, ī, ō, ū)",
        body: "A macron marks a long vowel held roughly twice as long—and sometimes changes a word's meaning or grammatical case.",
      },
      {
        heading: "First Greetings",
        table: {
          headers: ["Latin", "Meaning", "Context"],
          rows: [
            [{ latin: "salvē" }, "hello", "to one person"],
            [{ latin: "salvēte" }, "hello", "to a group"],
            [{ latin: "valē" }, "goodbye", "to one person"],
            [{ latin: "grātiās" }, "thank you", "expressing thanks"],
          ],
        },
      },
    ],
    vocabIds: ["salve", "salvete", "vale", "gratias", "ita", "minime", "et", "non", "ego", "tu"],
    exercises: [
      {
        id: "l1-e1",
        type: "multiple-choice",
        prompt: "In Classical Restored Latin, how is the letter 'v' in 'valē' pronounced?",
        displayLatin: "valē",
        options: ["Like English 'w' (WAH-lay)", "Like English 'v' (VAH-lay)", "Like English 'f' (FAH-lay)", "Silent"],
        answer: "Like English 'w' (WAH-lay)",
        explanation: "In 1st-century Classical Rome, consonantal 'v' sounded like 'w'. Ecclesiastical Latin uses 'v'.",
      },
      {
        id: "l1-e2",
        type: "multiple-choice",
        prompt: "How is the 'c' pronounced in Classical 'Caesar' and 'cēna'?",
        displayLatin: "Caesar",
        options: ["Always hard 'k'", "Soft 's' before e/i", "Like 'ch' in church", "Like 'ts'"],
        answer: "Always hard 'k'",
        explanation: "Classical Latin C is always hard /k/. Switch to Ecclesiastical to hear the Italianate /tʃ/ sound.",
      },
      {
        id: "l1-e3",
        type: "multiple-choice",
        prompt: "Which phrase greets a single friend?",
        options: ["salvē!", "salvēte!", "valē!", "minimē"],
        answer: "salvē!",
        explanation: "salvē! is singular 'hello'. Add -te (salvēte!) when greeting two or more people.",
      },
      {
        id: "l1-e4",
        type: "word-bank",
        prompt: "Build the Latin phrase for: \"Yes, thanks!\"",
        tokens: ["Ita", "grātiās", "minimē", "nōn", "valē"],
        answer: ["Ita", "grātiās"],
        explanation: "Ita means 'yes/thus' and grātiās means 'thanks'.",
      },
      {
        id: "l1-e5",
        type: "multiple-choice",
        prompt: "What does 'valē' mean?",
        displayLatin: "valē",
        options: ["Goodbye / be well", "Hello", "Please", "No"],
        answer: "Goodbye / be well",
        explanation: "valē comes from valeō ('be strong/well')—the origin of English 'valedictorian'.",
      },
    ],
  },
  {
    number: 2,
    id: "lesson-2-sum",
    title: "Being & Identity (sum)",
    subtitle: "Say who and what things are with the verb 'sum' (to be)",
    estimatedMinutes: 7,
    overview:
      "Latin has no words for 'a' or 'the'—context supplies them! And because verb endings show the subject, pronouns like ego (I) and tū (you) are optional and used for emphasis.",
    grammarHighlights: [
      {
        heading: "Present Tense of sum (to be)",
        table: {
          headers: ["Person", "Singular", "Plural"],
          rows: [
            ["1st Person", { latin: "sum", gloss: "I am" }, { latin: "sumus", gloss: "we are" }],
            ["2nd Person", { latin: "es", gloss: "you are" }, { latin: "estis", gloss: "you all are" }],
            ["3rd Person", { latin: "est", gloss: "he/she/it is" }, { latin: "sunt", gloss: "they are" }],
          ],
        },
      },
      {
        heading: "No Articles ('a' / 'the')",
        body: "Puella est can mean 'She is a girl' or 'She is the girl'.",
      },
      {
        heading: "Predicate Nominative",
        body: "With 'est', both nouns stay in the nominative case: Rōma urbs est (Rome is a city).",
      },
    ],
    vocabIds: ["sum", "puella", "puer", "femina", "vir", "urbs", "roma", "bonus", "magnus", "parvus"],
    exercises: [
      {
        id: "l2-e1",
        type: "multiple-choice",
        prompt: "Translate: 'Puella bona est.'",
        displayLatin: "Puella bona est.",
        options: ["The girl is good.", "The boy is big.", "I am a girl.", "The girls are good."],
        answer: "The girl is good.",
        explanation: "puella (girl, nom. sg.) + bona (good, fem. sg.) + est (is).",
      },
      {
        id: "l2-e2",
        type: "fill-ending",
        prompt: "Choose the correct form of 'sum' to complete: \"Ego discipulus ____.\"",
        options: ["sum", "es", "est", "sunt"],
        answer: "sum",
        explanation: "sum means 'I am'. Even without 'ego', the ending -m marks 1st person singular.",
      },
      {
        id: "l2-e3",
        type: "multiple-choice",
        prompt: "What does 'sunt' mean?",
        displayLatin: "sunt",
        options: ["they are", "we are", "you are", "he/she is"],
        answer: "they are",
        explanation: "est = he/she/it is; sunt = they are.",
      },
      {
        id: "l2-e4",
        type: "word-bank",
        prompt: "Build: \"Rome is a great city.\"",
        tokens: ["Rōma", "urbs", "magna", "est", "parvus", "sum"],
        answer: ["Rōma", "urbs", "magna", "est"],
        explanation: "Rōma (nom.) + urbs magna (a great city, fem. nom.) + est (is).",
      },
      {
        id: "l2-e5",
        type: "multiple-choice",
        prompt: "Notice the adjective ending! Which word matches 'puer' (masculine)?",
        options: ["magnus", "magna", "magnum", "magnae"],
        answer: "magnus",
        explanation: "Adjectives match their noun's gender: puer magnus (big boy), puella magna (big girl).",
      },
    ],
  },
  {
    number: 3,
    id: "lesson-3-accusative",
    title: "Subjects, Objects & Case Endings",
    subtitle: "Why Latin word order is flexible: nominative vs. accusative (-m)",
    estimatedMinutes: 8,
    overview:
      "In English, 'The dog sees the cat' and 'The cat sees the dog' have opposite meanings because of word order. In Latin, the ending -m marks the direct object (accusative), so endings—not order—tell you who does what!",
    grammarHighlights: [
      {
        heading: "The Mighty Accusative -m",
        body: "Singular direct objects take -m:",
        table: {
          headers: ["Declension", "Subject (Nom.)", "Direct Object (Acc.)"],
          rows: [
            ["1st", { latin: "puella" }, { latin: "puellam", gloss: "-am" }],
            ["2nd", { latin: "amīcus" }, { latin: "amīcum", gloss: "-um" }],
            ["3rd", { latin: "rēx" }, { latin: "rēgem", gloss: "-em" }],
          ],
        },
      },
      {
        heading: "Flexible Word Order (SOV)",
        body: "Latin often puts the verb at the end (Puella amīcum videt = The girl sees the friend), though Amīcum puella videt means the exact same thing!",
      },
    ],
    vocabIds: ["amicus", "aqua", "liber_noun", "donum", "video", "habeo", "amo", "porto", "sed", "quis"],
    exercises: [
      {
        id: "l3-e1",
        type: "multiple-choice",
        prompt: "Translate: 'Amīcum puella videt.' (Watch the endings!)",
        displayLatin: "Amīcum puella videt.",
        options: ["The girl sees the friend.", "The friend sees the girl.", "The friend is a girl.", "I see the girl."],
        answer: "The girl sees the friend.",
        explanation: "puella (no -m) is the subject; amīcum (-m) is the direct object!",
      },
      {
        id: "l3-e2",
        type: "fill-ending",
        prompt: "Choose the accusative (direct object): \"Puer ____ habet.\" (The boy has a book.)",
        options: ["librum", "liber", "librī", "librō"],
        answer: "librum",
        explanation: "2nd declension masculine accusative singular ends in -um: librum.",
      },
      {
        id: "l3-e3",
        type: "multiple-choice",
        prompt: "Which word is the direct object in 'Servus aquam portat'?",
        displayLatin: "Servus aquam portat.",
        options: ["aquam", "Servus", "portat", "None"],
        answer: "aquam",
        explanation: "aquam ends in -m (1st declension accusative singular): 'water' is being carried.",
      },
      {
        id: "l3-e4",
        type: "word-bank",
        prompt: "Build: \"The friend carries a gift.\"",
        tokens: ["Amīcus", "dōnum", "portat", "amīcum", "aquam", "est"],
        answer: ["Amīcus", "dōnum", "portat"],
        explanation: "Amīcus (subject, -us) + dōnum (direct object, neuter -um) + portat (carries).",
      },
      {
        id: "l3-e5",
        type: "multiple-choice",
        prompt: "Translate: 'Quis aquam amat?'",
        displayLatin: "Quis aquam amat?",
        options: ["Who loves water?", "What carries water?", "Why is there water?", "Where is the water?"],
        answer: "Who loves water?",
        explanation: "quis = who?, aquam = water (object), amat = loves.",
      },
    ],
  },
  {
    number: 4,
    id: "lesson-4-declensions-genitive",
    title: "Possession & Plurals (1st & 2nd Decl.)",
    subtitle: "Show ownership with the genitive case and form noun plurals",
    estimatedMinutes: 8,
    overview:
      "The genitive case translates with 'of' or English apostrophe-'s'. Learning a noun's genitive singular (-ae for 1st declension, -ī for 2nd declension) also unlocks its plural nominative!",
    grammarHighlights: [
      {
        heading: "Genitive ('of') & Nominative Plural",
        table: {
          headers: ["Declension", "Singular", "Genitive Sg.", "Nominative Pl."],
          rows: [
            ["1st (f.)", { latin: "puella", gloss: "girl" }, { latin: "puellae", gloss: "of the girl" }, { latin: "puellae", gloss: "girls" }],
            ["2nd (m.)", { latin: "amīcus", gloss: "friend" }, { latin: "amīcī", gloss: "of the friend" }, { latin: "amīcī", gloss: "friends" }],
            ["2nd (n.)", { latin: "dōnum", gloss: "gift" }, { latin: "dōnī", gloss: "of the gift" }, { latin: "dōna", gloss: "gifts" }],
          ],
        },
      },
    ],
    vocabIds: ["rosa", "villa", "silva", "hortus", "servus", "filia", "filius", "pulcher", "laetus", "multus"],
    exercises: [
      {
        id: "l4-e1",
        type: "multiple-choice",
        prompt: "Translate: 'Vīlla rēgīnae magna est.'",
        displayLatin: "Vīlla rēgīnae magna est.",
        options: ["The queen's house is big.", "The queens are big.", "The house loves the queen.", "The big queen is in a house."],
        answer: "The queen's house is big.",
        explanation: "rēgīnae is genitive singular ('of the queen / the queen's').",
      },
      {
        id: "l4-e2",
        type: "fill-ending",
        prompt: "Pick the plural subject: \"____ in hortō rīdent.\" (The friends laugh in the garden.)",
        options: ["Amīcī", "Amīcus", "Amīcum", "Amīcō"],
        answer: "Amīcī",
        explanation: "2nd declension masculine nominative plural ends in -ī: amīcī.",
      },
      {
        id: "l4-e3",
        type: "multiple-choice",
        prompt: "How do you say 'the girls' (plural subject)?",
        options: ["puellae", "puellam", "puellārum", "puellīs"],
        answer: "puellae",
        explanation: "In 1st declension, nominative plural is -ae (puellae).",
      },
      {
        id: "l4-e4",
        type: "word-bank",
        prompt: "Build: \"The rose of the girl is beautiful.\"",
        tokens: ["Rosa", "puellae", "pulchra", "est", "puellam", "magnus"],
        answer: ["Rosa", "puellae", "pulchra", "est"],
        explanation: "rosa (nom.) + puellae (gen. 'of the girl') + pulchra est (is beautiful).",
      },
      {
        id: "l4-e5",
        type: "multiple-choice",
        prompt: "What does 'dōna' mean (from neuter dōnum, dōnī)?",
        displayLatin: "dōna",
        options: ["gifts (plural)", "a gift (singular)", "of a gift", "with a gift"],
        answer: "gifts (plural)",
        explanation: "Neuter Law: nominative and accusative plural ALWAYS end in -a (dōna).",
      },
    ],
  },
  {
    number: 5,
    id: "lesson-5-present-verbs",
    title: "Actions Now: Present Tense Verbs",
    subtitle: "The six golden endings: -ō, -s, -t, -mus, -tis, -nt",
    estimatedMinutes: 8,
    overview:
      "Every regular Latin verb in the present tense ends with the exact same personal endings telling you who performs the action!",
    grammarHighlights: [
      {
        heading: "Personal Endings",
        table: {
          headers: ["Person", "Singular", "Plural"],
          rows: [
            ["1st Person", "-ō / -m (I)", "-mus (we)"],
            ["2nd Person", "-s (you)", "-tis (you all)"],
            ["3rd Person", "-t (he/she/it)", "-nt (they)"],
          ],
        },
      },
      {
        heading: "Four Conjugations",
        table: {
          headers: ["Conjugation", "Infinitive", "Example ('we')", "Meaning"],
          rows: [
            ["1st", "-āre", { latin: "amāmus" }, "we love"],
            ["2nd", "-ēre", { latin: "vidēmus" }, "we see"],
            ["3rd", "-ere", { latin: "legimus" }, "we read"],
            ["4th", "-īre", { latin: "audīmus" }, "we hear"],
          ],
        },
      },
    ],
    vocabIds: ["ambulo", "canto", "laboro", "rideo", "lego", "scribo", "audio", "dormio", "bene", "semper"],
    exercises: [
      {
        id: "l5-e1",
        type: "multiple-choice",
        prompt: "Translate: 'Epistulam scrībimus.'",
        displayLatin: "Epistulam scrībimus.",
        options: ["We write a letter.", "They write a letter.", "You write a letter.", "I write a letter."],
        answer: "We write a letter.",
        explanation: "The ending -mus ALWAYS means 'we'.",
      },
      {
        id: "l5-e2",
        type: "fill-ending",
        prompt: "Choose 'they listen/hear': \"Discipulī magistrum ____.\"",
        options: ["audiunt", "audit", "audīs", "audīmus"],
        answer: "audiunt",
        explanation: "The ending -nt ALWAYS marks 'they' (3rd person plural).",
      },
      {
        id: "l5-e3",
        type: "multiple-choice",
        prompt: "What does 'bene legis' mean?",
        displayLatin: "bene legis",
        options: ["you read well", "we read well", "he reads well", "I read well"],
        answer: "you read well",
        explanation: "bene = well; the ending -s marks 'you' (singular).",
      },
      {
        id: "l5-e4",
        type: "word-bank",
        prompt: "Build: \"We always walk and sing.\"",
        tokens: ["Semper", "ambulāmus", "et", "cantāmus", "ambulō", "cantant"],
        answer: ["Semper", "ambulāmus", "et", "cantāmus"],
        explanation: "Both verbs end in -mus for 'we'.",
      },
      {
        id: "l5-e5",
        type: "multiple-choice",
        prompt: "Which ending means 'you all' (plural you)?",
        options: ["-tis", "-mus", "-nt", "-s"],
        answer: "-tis",
        explanation: "amātis, vidētis, legitis, audītis all mean 'you all ...'.",
      },
    ],
  },
  {
    number: 6,
    id: "lesson-6-prepositions-ablative",
    title: "Where & With Whom (Prepositions & Ablative)",
    subtitle: "Master 'in' (in vs. into), 'cum', 'ad', 'ex', and the ablative macron -ā",
    estimatedMinutes: 8,
    overview:
      "Prepositions team up with either the ablative case (often stationary location or accompaniment) or the accusative case (motion toward).",
    grammarHighlights: [
      {
        heading: "in + Ablative vs. in + Accusative",
        table: {
          headers: ["Construction", "Example", "Meaning"],
          rows: [
            ["in + Ablative (location)", { latin: "in vīllā" }, "inside the house"],
            ["in + Accusative (motion)", { latin: "in vīllam" }, "into the house"],
          ],
        },
      },
      {
        heading: "Common Prepositions",
        table: {
          headers: ["Case", "Preposition", "Meaning", "Example"],
          rows: [
            ["+ Ablative", { latin: "cum" }, "with", { latin: "cum amīcō" }],
            ["+ Ablative", { latin: "sine" }, "without", { latin: "sine timōre" }],
            ["+ Ablative", { latin: "ex" }, "out of, from", { latin: "ex urbe" }],
            ["+ Ablative", { latin: "sub" }, "under", { latin: "sub arbore" }],
            ["+ Accusative", { latin: "ad" }, "to, toward", { latin: "ad forum" }],
            ["+ Accusative", { latin: "per" }, "through", { latin: "per viam" }],
          ],
        },
      },
    ],
    vocabIds: ["in", "ad", "cum", "sine", "ex", "per", "forum", "mensa", "via", "saepe"],
    exercises: [
      {
        id: "l6-e1",
        type: "multiple-choice",
        prompt: "Contrast these! What does 'in silvā' (with long -ā) mean?",
        displayLatin: "in silvā",
        options: ["in the forest (location)", "into the forest (motion)", "out of the forest", "through the forest"],
        answer: "in the forest (location)",
        explanation: "in + ablative (-ā) shows location 'in/on'. in + accusative (in silvam) shows motion 'into'.",
      },
      {
        id: "l6-e2",
        type: "fill-ending",
        prompt: "Complete: \"Cum ____ ambulō.\" (I walk with a friend.)",
        options: ["amīcō", "amīcum", "amīcus", "amīcī"],
        answer: "amīcō",
        explanation: "cum takes the ablative case. 2nd declension ablative singular ends in -ō (amīcō).",
      },
      {
        id: "l6-e3",
        type: "multiple-choice",
        prompt: "Translate: 'Ad forum cum patre ambulō.'",
        displayLatin: "Ad forum cum patre ambulō.",
        options: ["I walk to the forum with my father.", "I am in the forum without my father.", "Father walks out of the forum.", "I run through the forum."],
        answer: "I walk to the forum with my father.",
        explanation: "ad + acc. (to the forum), cum + abl. (with father).",
      },
      {
        id: "l6-e4",
        type: "word-bank",
        prompt: "Build: \"The dog sleeps under the tree.\"",
        tokens: ["Canis", "sub", "arbore", "dormit", "ad", "in"],
        answer: ["Canis", "sub", "arbore", "dormit"],
        explanation: "sub + ablative (arbore) means 'under the tree'.",
      },
      {
        id: "l6-e5",
        type: "multiple-choice",
        prompt: "What does 'sine timōre' mean?",
        displayLatin: "sine timōre",
        options: ["without fear", "with fear", "from fear", "against fear"],
        answer: "without fear",
        explanation: "sine ('without', cf. 'sine qua non') takes the ablative case.",
      },
    ],
  },
  {
    number: 7,
    id: "lesson-7-dative-third-decl",
    title: "Giving & The 3rd Declension",
    subtitle: "The dative case ('to/for') and Rome's biggest noun family",
    estimatedMinutes: 9,
    overview:
      "Many essential nouns—rēx, pater, māter, urbs, canis, flūmen, nōmen—belong to the 3rd declension. You'll also learn the dative case for indirect objects ('to' or 'for').",
    grammarHighlights: [
      {
        heading: "Dative Case ('to / for')",
        table: {
          headers: ["Declension", "Nominative", "Dative", "Meaning"],
          rows: [
            ["1st", { latin: "puella" }, { latin: "puellae" }, "to/for the girl"],
            ["2nd", { latin: "amīcus" }, { latin: "amīcō" }, "to/for the friend"],
            ["3rd", { latin: "rēx" }, { latin: "rēgī" }, "to/for the king"],
          ],
        },
      },
      {
        heading: "3rd Declension Stems",
        body: "Drop -is from the genitive singular to find the true stem:",
        table: {
          headers: ["Nominative", "Genitive", "Stem", "Meaning"],
          rows: [
            [{ latin: "rēx" }, { latin: "rēgis" }, "rēg-", "king"],
            [{ latin: "nōmen" }, { latin: "nōminis" }, "nōmin-", "name"],
            [{ latin: "urbs" }, { latin: "urbis" }, "urb-", "city"],
          ],
        },
      },
    ],
    vocabIds: ["rex", "regina", "pater", "mater", "nomen", "urbs", "canis", "do", "mihi", "fortis"],
    exercises: [
      {
        id: "l7-e1",
        type: "multiple-choice",
        prompt: "Translate: 'Māter fīliae librum dat.'",
        displayLatin: "Māter fīliae librum dat.",
        options: ["The mother gives a book to her daughter.", "The daughter gives a book to her mother.", "The mother's book is good.", "The mothers love books."],
        answer: "The mother gives a book to her daughter.",
        explanation: "māter (nom.) gives librum (acc.) fīliae (dative: 'to her daughter').",
      },
      {
        id: "l7-e2",
        type: "multiple-choice",
        prompt: "What does the famous Latin phrase 'Nōmen mihi est Mārcus' literally mean?",
        displayLatin: "Nōmen mihi est Mārcus.",
        options: ["The name to me is Marcus (My name is Marcus).", "I call Marcus.", "Marcus has no name.", "Who is Marcus?"],
        answer: "The name to me is Marcus (My name is Marcus).",
        explanation: "Latin often uses the 'dative of possession' with mihi ('to me').",
      },
      {
        id: "l7-e3",
        type: "fill-ending",
        prompt: "Pick the genitive singular of 'rēx, rēgis' (the king's voice):",
        options: ["rēgis", "rēgem", "rēgī", "rēge"],
        answer: "rēgis",
        explanation: "3rd declension genitive singular always ends in -is.",
      },
      {
        id: "l7-e4",
        type: "word-bank",
        prompt: "Build: \"I give water to the dog.\"",
        tokens: ["Canī", "aquam", "dō", "canis", "dat", "aqua"],
        answer: ["Canī", "aquam", "dō"],
        explanation: "canī (3rd decl. dative: 'to the dog') + aquam (acc.) + dō (I give).",
      },
      {
        id: "l7-e5",
        type: "multiple-choice",
        prompt: "What is the nominative plural of neuter 'nōmen, nōminis'?",
        displayLatin: "nōmen",
        options: ["nōmina", "nōminēs", "nōminum", "nōminī"],
        answer: "nōmina",
        explanation: "Neuter plural always ends in -a! (nōmen → nōmina).",
      },
    ],
  },
  {
    number: 8,
    id: "lesson-8-past-tenses",
    title: "Stories in the Past: Imperfect & Perfect",
    subtitle: "Ongoing action (-bā-) vs. completed action (vēnī, vīdī, vīcī!)",
    estimatedMinutes: 9,
    overview:
      "Roman storytelling comes alive with two past tenses: the imperfect (-bā- = 'was doing / used to do') sets the scene, and the perfect (3rd principal part) drives the action forward!",
    grammarHighlights: [
      {
        heading: "Imperfect Tense (-bā- — Ongoing Past)",
        table: {
          headers: ["Verb", "Present", "Imperfect", "Meaning"],
          rows: [
            ["1st Conj.", { latin: "amat" }, { latin: "amābat" }, "he/she was loving"],
            ["2nd Conj.", { latin: "videt" }, { latin: "vidēbat" }, "he/she was seeing"],
            ["Irregular", { latin: "est" }, { latin: "erat" }, "he/she/it was"],
          ],
        },
      },
      {
        heading: "Perfect Tense (Completed Past)",
        body: "Completed snapshot actions (as in Caesar's Vēnī, vīdī, vīcī!):",
        table: {
          headers: ["Person", "Singular", "Plural"],
          rows: [
            ["1st Person", { latin: "vēnī", gloss: "I came (-ī)" }, { latin: "vēnimus", gloss: "we came (-imus)" }],
            ["2nd Person", { latin: "vēnistī", gloss: "you came (-istī)" }, { latin: "vēnistis", gloss: "you all came (-istis)" }],
            ["3rd Person", { latin: "vēnit", gloss: "he/she came (-it)" }, { latin: "vēnērunt", gloss: "they came (-ērunt)" }],
          ],
        },
      },
    ],
    vocabIds: ["venio", "vinco", "caesar", "heri", "cras", "nunc", "dies", "nox", "luna", "stella"],
    exercises: [
      {
        id: "l8-e1",
        type: "multiple-choice",
        prompt: "Translate Caesar's famous phrase: 'Vēnī, vīdī, vīcī!'",
        displayLatin: "Vēnī, vīdī, vīcī!",
        options: ["I came, I saw, I conquered!", "I come, I see, I conquer!", "He came, saw, and conquered!", "We were coming and seeing."],
        answer: "I came, I saw, I conquered!",
        explanation: "The ending -ī on the perfect stem marks 1st person singular completed past ('I ...-ed').",
      },
      {
        id: "l8-e2",
        type: "fill-ending",
        prompt: "Choose the imperfect ('was walking'): \"Herī puer in silvā ____.\"",
        options: ["ambulābat", "ambulāvit", "ambulat", "ambulābit"],
        answer: "ambulābat",
        explanation: "The -bā- signal marks the imperfect tense (ongoing/background past action).",
      },
      {
        id: "l8-e3",
        type: "multiple-choice",
        prompt: "What is the difference between 'erat' and 'est'?",
        displayLatin: "erat",
        options: ["erat = was; est = is", "erat = will be; est = is", "erat = they are; est = is", "erat = I was; est = you are"],
        answer: "erat = was; est = is",
        explanation: "eram/erās/erat/erāmus/erātis/erant is the imperfect tense of sum.",
      },
      {
        id: "l8-e4",
        type: "word-bank",
        prompt: "Build: \"Yesterday the night was dark.\"",
        tokens: ["Herī", "nox", "nigra", "erat", "est", "crās"],
        answer: ["Herī", "nox", "nigra", "erat"],
        explanation: "herī (yesterday) pairs naturally with the past tense erat (was).",
      },
      {
        id: "l8-e5",
        type: "multiple-choice",
        prompt: "Which verb form means 'they praised' (perfect tense)?",
        options: ["laudāvērunt", "laudābant", "laudant", "laudāvit"],
        answer: "laudāvērunt",
        explanation: "-ērunt on the perfect stem (laudāv-) is 3rd person plural perfect.",
      },
    ],
  },
];

export function getLessonByNumber(number) {
  return LESSONS.find((l) => l.number === number) ?? null;
}

/**
 * Create a Spiral Review exercise from an SRS card.
 */
function buildSpiralExercise(card, poolEntries, index) {
  const targetEntry = getEntryById(card.id);
  const latin = targetEntry?.latin ?? card.latin;
  const english = targetEntry?.meanings?.[0] ?? card.english;
  const distractors = poolEntries
    .filter((e) => e.id !== card.id && e.meanings?.[0] !== english)
    .map((e) => e.meanings[0]);

  const uniqueDistractors = [...new Set(distractors)].slice(0, 3);
  while (uniqueDistractors.length < 3) {
    uniqueDistractors.push(["to wait", "river", "friend", "happy"][uniqueDistractors.length]);
  }

  // Deterministic option rotation based on index so review stays clean and testable
  const options = [english, ...uniqueDistractors];
  const shift = (index + card.id.length) % options.length;
  const rotated = [...options.slice(shift), ...options.slice(0, shift)];

  return {
    id: `spiral-${card.id}`,
    isReview: true,
    reviewCardId: card.id,
    sourceLesson: card.lessonNumber,
    type: "multiple-choice",
    prompt: `What does "${latin}" mean?`,
    displayLatin: latin,
    options: rotated,
    answer: english,
    explanation: targetEntry
      ? `${targetEntry.citation} means "${targetEntry.meanings.join(", ")}".${targetEntry.derivatives?.length ? ` Derivatives: ${targetEntry.derivatives.join(", ")}.` : ""}`
      : `${latin} means "${english}".`,
  };
}

/**
 * Build a complete lesson session that weaves due/weak prior-lesson Spiral Review items
 * into every lesson from Lesson 2 onward!
 */
export function buildLessonSession(lessonNumber, srsDeck, now = Date.now()) {
  const lesson = getLessonByNumber(lessonNumber);
  if (!lesson) return null;

  let reviewCards = [];
  if (lessonNumber >= 2) {
    reviewCards = getSpiralReviewCards(srsDeck, lessonNumber, 3, now);
    // Fallback if user jumped ahead before seeding earlier lessons: pull prior lesson vocab directly
    if (reviewCards.length === 0) {
      const priorVocabIds = LESSONS
        .filter((l) => l.number < lessonNumber)
        .flatMap((l) => l.vocabIds.map((id) => ({ id, lessonNumber: l.number })));
      const picks = priorVocabIds.slice(-3);
      reviewCards = picks
        .map((p) => {
          const e = getEntryById(p.id);
          return e ? { id: e.id, latin: e.latin, english: e.meanings[0], lessonNumber: p.lessonNumber } : null;
        })
        .filter(Boolean);
    }
  }

  const allVocabEntries = LESSONS
    .flatMap((l) => l.vocabIds)
    .map((id) => getEntryById(id))
    .filter(Boolean);

  const reviewExercises = reviewCards.map((card, i) => buildSpiralExercise(card, allVocabEntries, i));

  // Interleave review items: lead with 1 warm-up review, weave the rest into the middle
  const sessionItems = [];
  const core = [...lesson.exercises];
  if (reviewExercises.length > 0) {
    sessionItems.push(reviewExercises[0]);
  }
  for (let i = 0; i < core.length; i += 1) {
    sessionItems.push({ ...core[i], isReview: false });
    if (i === 1 && reviewExercises[1]) sessionItems.push(reviewExercises[1]);
    if (i === 3 && reviewExercises[2]) sessionItems.push(reviewExercises[2]);
  }

  return {
    lesson,
    reviewCount: reviewExercises.length,
    exercises: sessionItems,
  };
}
