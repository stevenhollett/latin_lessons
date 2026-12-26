/**
 * 6 Graded Latin Mini-Stories & Dialogues for Interactive Reading.
 * Every Latin word is clickable for pronunciation, stress, IPA, and grammar breakdown.
 */

export const STORIES = [
  {
    id: "story-1-salve-roma",
    title: "Salvē, Mārcus!",
    subtitle: "Two friends meet outside a house in Rome",
    recommendedLesson: 1,
    level: "Starter",
    lines: [
      { speaker: "Iūlia", latin: "Salvē, Mārce!", english: "Hello, Marcus!" },
      { speaker: "Mārcus", latin: "Salvē, Iūlia! Ubi es?", english: "Hello, Julia! Where are you?" },
      { speaker: "Iūlia", latin: "In vīllā sum. Hīc aqua frīgida est.", english: "I am in the house. Here the water is cold." },
      { speaker: "Mārcus", latin: "Optime! Ego quoque ad vīllam veniō.", english: "Great! I too am coming to the house." },
      { speaker: "Iūlia", latin: "Ita vērō! Valē!", english: "Yes indeed! Goodbye!" },
    ],
    culturalNote:
      "When addressing a 2nd-declension masculine friend named Mārcus, Romans changed -us to -e (Mārce!) — the vocative case of direct address.",
    question: {
      prompt: "Where is Julia?",
      options: ["In the house (in vīllā)", "In the forest (in silvā)", "At the forum (in forō)", "On a ship (in nāve)"],
      answer: "In the house (in vīllā)",
      explanation: "Julia answers 'In vīllā sum.'",
    },
  },
  {
    id: "story-2-familia-laeta",
    title: "Familia in Hortō",
    subtitle: "A quiet afternoon in a Roman peristyle garden",
    recommendedLesson: 2,
    level: "Starter",
    lines: [
      { speaker: "", latin: "Rōma urbs magna et antīqua est.", english: "Rome is a great and ancient city." },
      { speaker: "", latin: "In vīllā familia laeta habitat.", english: "In the house lives a happy family." },
      { speaker: "", latin: "Pater in hortō sedet et librum legit.", english: "The father sits in the garden and reads a book." },
      { speaker: "", latin: "Māter et puella rosās pulchrās spectant.", english: "The mother and the girl watch the beautiful roses." },
      { speaker: "", latin: "Canis parvus celeriter currit et latrat.", english: "The small dog runs quickly and barks." },
    ],
    culturalNote:
      "Wealthy Roman townhouses (domūs) featured a sunny central garden called a peristylium, surrounded by columns, flowers, and fountains.",
    question: {
      prompt: "What is the father doing in the garden?",
      options: ["Reading a book", "Carrying water", "Cooking dinner", "Sleeping"],
      answer: "Reading a book",
      explanation: "'Pater in hortō sedet et librum legit.'",
    },
  },
  {
    id: "story-3-donum-reginae",
    title: "Dōnum Rēgīnae",
    subtitle: "Why case endings matter more than word order",
    recommendedLesson: 4,
    level: "Beginner",
    lines: [
      { speaker: "", latin: "Rēgīna bona in urbe habitat.", english: "The good queen lives in the city." },
      { speaker: "", latin: "Amīcus rēgīnae dōnum pulchrum portat.", english: "The friend of the queen carries a beautiful gift." },
      { speaker: "", latin: "Dōnum puella videt et rīdet.", english: "The girl sees the gift and smiles." },
      { speaker: "", latin: "Puellae rēgīna rosam rubram dat.", english: "To the girl the queen gives a red rose." },
      { speaker: "", latin: "Grātiās tibi agō, rēgīna!", english: "I thank you, queen!" },
    ],
    culturalNote:
      "Notice line 3: 'Dōnum puella videt' puts the object first for emphasis, yet the endings make it crystal clear that the girl sees the gift!",
    question: {
      prompt: "What does the queen give to the girl?",
      options: ["A red rose", "A silver coin", "A large book", "A white horse"],
      answer: "A red rose",
      explanation: "'Puellae rēgīna rosam rubram dat.' (rosam rubram = red rose).",
    },
  },
  {
    id: "story-4-via-ad-forum",
    title: "Via ad Forum",
    subtitle: "A morning walk to the bustling marketplace",
    recommendedLesson: 6,
    level: "Beginner+",
    lines: [
      { speaker: "Lūcius", latin: "Hodiē ad forum cum amīcō ambulō.", english: "Today I walk to the forum with a friend." },
      { speaker: "Flāvia", latin: "Ubi est forum? Estne prope tabernam?", english: "Where is the forum? Is it near the shop?" },
      { speaker: "Lūcius", latin: "Ita! Per viam longam ambulāmus.", english: "Yes! We walk through the long street." },
      { speaker: "Flāvia", latin: "Ecce! Mercātor pānem et vīnum habet.", english: "Look! The merchant has bread and wine." },
      { speaker: "Lūcius", latin: "Cēna hodiē optima erit!", english: "Dinner today will be excellent!" },
    ],
    culturalNote:
      "Notice the question enclitic -ne attached to 'Estne'. Adding -ne to the first word turns a statement into a yes/no question—click Estne to see it parsed!",
    question: {
      prompt: "What does the merchant have?",
      options: ["Bread and wine", "Gold and silver", "Books and swords", "Horses and dogs"],
      answer: "Bread and wine",
      explanation: "'Mercātor pānem et vīnum habet.'",
    },
  },
  {
    id: "story-5-schola-romana",
    title: "In Scholā Rōmānā",
    subtitle: "A lively dialogue between teacher and students",
    recommendedLesson: 7,
    level: "Intermediate-Starter",
    lines: [
      { speaker: "Magister", latin: "Salvēte, discipulī! Quis historiam nārrāre vult?", english: "Hello, students! Who wants to tell a story?" },
      { speaker: "Quīntus", latin: "Ego volō, magister! Dē rēge fortī nārrō.", english: "I want to, teacher! I am telling about a brave king." },
      { speaker: "Magister", latin: "Bene! Quod nōmen rēgī est?", english: "Good! What is the king's name?" },
      { speaker: "Claudia", latin: "Nōmen rēgī est Caesar! Is mīlitēs dūcit.", english: "The king's name is Caesar! He leads the soldiers." },
      { speaker: "Magister", latin: "Optimē! Vōs linguam Latīnam bene discitis!", english: "Excellently done! You all are learning Latin well!" },
    ],
    culturalNote:
      "Roman schools started at dawn. Students wrote on reusable wax tablets (tābulae) using a pointed stylus—blunt on one end for erasing!",
    question: {
      prompt: "Who offers to tell a story about a brave king?",
      options: ["Quintus", "Marcus", "Julia", "Lucius"],
      answer: "Quintus",
      explanation: "Quintus says 'Ego volō, magister! Dē rēge fortī nārrō.'",
    },
  },
  {
    id: "story-6-sub-luna",
    title: "Sub Lūnā et Stēllīs",
    subtitle: "A short tale in the imperfect and perfect past tenses",
    recommendedLesson: 8,
    level: "Elementary",
    lines: [
      { speaker: "", latin: "Herī nox nigra erat, sed lūna clāra lūcēbat.", english: "Yesterday the night was dark, but the bright moon was shining." },
      { speaker: "", latin: "Nauta per mare caeruleum nāvigābat.", english: "The sailor was sailing across the blue sea." },
      { speaker: "", latin: "Subitō lūcem in īnsulā vīdit!", english: "Suddenly he saw a light on the island!" },
      { speaker: "", latin: "Nāvis ad terram vēnit et amīcī clāmāvērunt.", english: "The ship came to land and the friends shouted." },
      { speaker: "", latin: "Tandem omnēs laetī et sine timōre fuērunt.", english: "At last everyone was happy and without fear." },
    ],
    culturalNote:
      "Watch the cinematic pairing of tenses: imperfect (erat, lūcēbat, nāvigābat) paints the background scene, while perfect (vīdit, vēnit, clāmāvērunt) snaps the key events into focus.",
    question: {
      prompt: "What did the sailor see on the island?",
      options: ["A light (lūcem)", "A wolf (lupum)", "A temple (templum)", "A queen (rēgīnam)"],
      answer: "A light (lūcem)",
      explanation: "'lūcem in īnsulā vīdit!' (lūx, lūcis = light).",
    },
  },
];
