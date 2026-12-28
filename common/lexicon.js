/**
 * Platform-agnostic Classical Latin lexicon (230+ core lemmas), morphological analyzer,
 * enclitic parser (-que, -ne, -ve), and bidirectional English <-> Latin translator.
 */

import { normalizeKey, stripMacrons } from "./phonetics.js";

function noun(id, latin, genitive, gender, declension, stem, meanings, derivatives, example, extra = {}) {
  return {
    id,
    latin,
    citation: `${latin}, ${genitive}, ${gender}`,
    pos: "noun",
    declension,
    gender,
    stem,
    meanings,
    derivatives,
    example,
    ...extra,
  };
}

function verb(id, latin, citation, conjugation, stem, perfStem, meanings, derivatives, example, extra = {}) {
  return {
    id,
    latin,
    citation,
    pos: "verb",
    conjugation,
    stem,
    perfStem,
    meanings,
    derivatives,
    example,
    ...extra,
  };
}

function adj(id, latin, citation, declension, stem, meanings, derivatives, example, extra = {}) {
  return {
    id,
    latin,
    citation,
    pos: "adjective",
    declension,
    stem,
    meanings,
    derivatives,
    example,
    ...extra,
  };
}

function inv(id, latin, pos, meanings, derivatives, example, note = "", extra = {}) {
  return {
    id,
    latin,
    citation: note ? `${latin} (${note})` : latin,
    pos,
    meanings,
    derivatives,
    example,
    ...extra,
  };
}

export const LEXICON = [
  // --- Greetings, Polite Phrases, Adverbs, Conjunctions ---
  inv("salve", "salvē", "interjection", ["hello", "greetings", "hail", "welcome"], ["salutation", "salute"], "Salvē, amīce!"),
  inv("salvete", "salvēte", "interjection", ["hello (to many)", "greetings all"], ["salutation"], "Salvēte, discipulī!"),
  inv("vale", "valē", "interjection", ["goodbye", "farewell", "be well"], ["valedictorian", "valid"], "Valē, puella!"),
  inv("valete", "valēte", "interjection", ["goodbye (to many)", "farewell all"], ["valedictory"], "Valēte, amīcī!"),
  inv("ave", "avē", "interjection", ["hail", "hello", "greetings"], ["ave maria"], "Avē, Caesar!"),
  inv("gratias", "grātiās", "phrase", ["thanks", "thank you"], ["gratitude", "grace"], "Grātiās tibi agō!"),
  inv("ita", "ita", "adverb", ["yes", "thus", "so"], ["item"], "Ita vērō!"),
  inv("vero", "vērō", "adverb", ["truly", "indeed", "certainly"], ["verify", "very"], "Ita vērō, amīce."),
  inv("minime", "minimē", "adverb", ["no", "not at all", "by no means"], ["minimal", "minimum"], "Minimē, nōn est."),
  inv("et", "et", "conjunction", ["and", "also", "even"], ["etcetera"], "Puella et puer rīdent."),
  inv("sed", "sed", "conjunction", ["but", "however"], [], "Parvus sed fortis."),
  inv("non", "nōn", "adverb", ["not", "no"], ["nonstop", "nonsense"], "Nōn timeō."),
  inv("aut", "aut", "conjunction", ["or"], [], "Aut hīc aut ibi."),
  inv("nam", "nam", "conjunction", ["for", "because"], [], "Lēgī, nam amō."),
  inv("quod", "quod", "conjunction", ["because", "which", "that"], ["quorum"], "Laeta est quod legit."),
  inv("si", "sī", "conjunction", ["if"], [], "Sī venīs, gaudeō."),
  inv("ubi", "ubi", "adverb", ["where", "when"], ["ubiquitous"], "Ubi est vīlla?"),
  inv("quis", "quis", "pronoun", ["who", "who?"], ["quiz", "inquisitive"], "Quis es?"),
  inv("quid", "quid", "pronoun", ["what", "what?"], ["quid pro quo"], "Quid vidēs?"),
  inv("cur", "cūr", "adverb", ["why", "why?"], [], "Cūr clāmās?"),
  inv("hic", "hīc", "adverb", ["here", "in this place"], [], "Hīc habito."),
  inv("ibi", "ibi", "adverb", ["there", "in that place"], [], "Ibi est aqua."),
  inv("nunc", "nunc", "adverb", ["now", "at present"], [], "Nunc legimus."),
  inv("iam", "iam", "adverb", ["already", "now", "soon"], [], "Iam venit."),
  inv("semper", "semper", "adverb", ["always", "ever"], ["semper fidelis"], "Semper amāmus."),
  inv("saepe", "saepe", "adverb", ["often", "frequently"], [], "Saepe ambulō."),
  inv("numquam", "numquam", "adverb", ["never"], [], "Numquam dormit."),
  inv("bene", "bene", "adverb", ["well", "nicely"], ["benefit", "benevolent"], "Bene scrībis!"),
  inv("male", "male", "adverb", ["badly", "poorly"], ["malefactor", "malice"], "Male cantat."),
  inv("celeriter", "celeriter", "adverb", ["quickly", "fast", "swiftly"], ["accelerate", "celerity"], "Celeriter currit."),
  inv("lente", "lentē", "adverb", ["slowly", "gently"], ["lent"], "Lentē ambula."),
  inv("hodie", "hodiē", "adverb", ["today"], [], "Hodiē lūdō."),
  inv("heri", "herī", "adverb", ["yesterday"], [], "Herī vēnī."),
  inv("cras", "crās", "adverb", ["tomorrow"], ["procrastinate"], "Crās veniō."),
  inv("multum", "multum", "adverb", ["much", "very much", "a lot"], ["multiply"], "Multum labōrat."),
  inv("etiam", "etiam", "adverb", ["also", "even", "still"], [], "Etiam tū?"),
  inv("quoque", "quoque", "adverb", ["also", "too"], [], "Ego quoque legō."),
  inv("tam", "tam", "adverb", ["so", "so much"], [], "Tam pulchra est."),
  inv("valde", "valdē", "adverb", ["very", "strongly", "exceedingly"], ["valid"], "Valdē laetus sum."),
  inv("enim", "enim", "conjunction", ["for", "indeed"], [], "Bonus enim est."),
  inv("tamen", "tamen", "adverb", ["nevertheless", "however", "yet"], [], "Parvus, tamen fortis."),
  inv("ecce", "ecce", "interjection", ["behold", "look", "look!"], [], "Ecce vīlla!"),
  inv("euge", "euge", "interjection", ["hooray", "bravo", "well done"], [], "Euge! Optime!"),
  inv("optime", "optimē", "adverb", ["very well", "excellently", "bravo"], ["optimal"], "Optimē respondistī!"),
  inv("statim", "statim", "adverb", ["immediately", "at once"], [], "Statim venit."),
  inv("subito", "subitō", "adverb", ["suddenly", "all at once"], [], "Subitō lūcem vīdit!"),
  inv("tandem", "tandem", "adverb", ["finally", "at last"], ["tandem"], "Tandem domī sumus."),
  inv("diu", "diū", "adverb", ["for a long time", "long"], [], "Diū exspectō."),
  inv("interea", "intereā", "adverb", ["meanwhile"], [], "Intereā Mārcus dormit."),
  inv("mox", "mox", "adverb", ["soon", "presently"], [], "Mox cēnāmus."),
  inv("itaque", "itaque", "conjunction", ["therefore", "and so"], [], "Itaque laetī sumus."),
  inv("tum", "tum", "adverb", ["then", "at that time"], [], "Tum rīsit."),
  inv("deinde", "deinde", "adverb", ["then", "next", "afterward"], [], "Deinde intrat."),
  inv("procul", "procul", "adverb", ["far", "far away"], [], "Procul ā Rōmā."),
  inv("simul", "simul", "adverb", ["together", "at the same time"], ["simultaneous"], "Simul cantant."),

  // --- Pronouns ---
  inv("ego", "ego", "pronoun", ["I", "me"], ["ego", "egocentric"], "Ego discipulus sum."),
  inv("tu", "tū", "pronoun", ["you (singular)"], ["thou"], "Tū amīcus es."),
  inv("nos", "nōs", "pronoun", ["we", "us"], ["nostrum"], "Nōs Rōmānī sumus."),
  inv("vos", "vōs", "pronoun", ["you (plural)", "you all"], [], "Vōs bene legitis."),
  inv("me", "mē", "pronoun", ["me"], ["me"], "Vidēs mē?"),
  inv("te", "tē", "pronoun", ["you"], [], "Amō tē."),
  inv("mihi", "mihi", "pronoun", ["to me", "for me"], [], "Dā mihi aquam."),
  inv("tibi", "tibi", "pronoun", ["to you", "for you"], [], "Grātiās tibi agō."),
  inv("nobis", "nōbīs", "pronoun", ["to us", "for us", "by us"], [], "Nōbīs librum dat."),
  inv("se", "sē", "pronoun", ["himself", "herself", "themselves"], ["self"], "Sē videt."),
  inv("is", "is", "pronoun", ["he", "that", "this"], [], "Is est rēx."),
  inv("ea", "ea", "pronoun", ["she", "that", "this"], [], "Ea est rēgīna."),
  inv("id", "id", "pronoun", ["it", "that", "this"], ["id", "i.e."], "Id bonum est."),
  inv("eum", "eum", "pronoun", ["him", "it"], [], "Videō eum."),
  inv("eam", "eam", "pronoun", ["her", "it"], [], "Audiō eam."),
  inv("meus", "meus", "adjective", ["my", "mine"], [], "Amīcus meus."),
  inv("tuus", "tuus", "adjective", ["your", "yours"], [], "Liber tuus."),
  inv("noster", "noster", "adjective", ["our", "ours"], ["nostrum"], "Urbs nostra."),
  inv("vester", "vester", "adjective", ["your (pl.)", "yours"], [], "Vīlla vestra."),
  inv("suus", "suus", "adjective", ["his own", "her own", "their own"], [], "Canis suus."),

  // --- Prepositions ---
  inv("in", "in", "preposition", ["in", "on", "into"], ["in", "into"], "In vīllā sum.", "+ abl. in/on; + acc. into"),
  inv("ad", "ad", "preposition", ["to", "toward", "at", "near"], ["advance", "adjoin"], "Ad forum ambulō.", "+ acc."),
  inv("a", "ā", "preposition", ["from", "away from", "by"], ["absent", "avert"], "Ā Rōmā venit.", "+ abl."),
  inv("ab", "ab", "preposition", ["from", "away from", "by"], ["abduct", "absent"], "Ab urbe ambulat.", "+ abl."),
  inv("e", "ē", "preposition", ["out of", "from"], ["eject", "exit"], "Ē vīllā exit.", "+ abl."),
  inv("ex", "ex", "preposition", ["out of", "from"], ["exit", "export"], "Ex aquā salit.", "+ abl."),
  inv("cum", "cum", "preposition", ["with"], ["cum laude"], "Cum amīcō ambulō.", "+ abl."),
  inv("sine", "sine", "preposition", ["without"], ["sine qua non"], "Sine timōre.", "+ abl."),
  inv("de", "dē", "preposition", ["about", "down from", "concerning"], ["describe", "descend"], "Dē bellō scrībit.", "+ abl."),
  inv("per", "per", "preposition", ["through", "by means of"], ["permit", "percent"], "Per silvam currit.", "+ acc."),
  inv("pro", "prō", "preposition", ["for", "on behalf of", "in front of"], ["proceed", "protect"], "Prō patriā.", "+ abl."),
  inv("sub", "sub", "preposition", ["under", "beneath"], ["subway", "submerge"], "Sub arbore sedet.", "+ abl./acc."),
  inv("trans", "trāns", "preposition", ["across", "beyond"], ["transport", "transfer"], "Trāns flūmen.", "+ acc."),
  inv("super", "super", "preposition", ["above", "over", "upon"], ["super", "superior"], "Super mēnsam.", "+ acc./abl."),
  inv("inter", "inter", "preposition", ["between", "among"], ["internet", "international"], "Inter amīcōs.", "+ acc."),
  inv("ante", "ante", "preposition", ["before", "in front of"], ["antebellum", "anterior"], "Ante mēridiem.", "+ acc."),
  inv("post", "post", "preposition", ["after", "behind"], ["postpone", "posterior"], "Post cēnam.", "+ acc."),
  inv("apud", "apud", "preposition", ["at the house of", "among", "near"], [], "Apud amīcum.", "+ acc."),
  inv("contra", "contrā", "preposition", ["against"], ["contrary", "contrast"], "Contrā hostēs.", "+ acc."),
  inv("prope", "prope", "preposition", ["near"], ["proximate"], "Prope forum.", "+ acc."),

  // --- 1st Declension Nouns ---
  noun("puella", "puella", "puellae", "f.", 1, "puell", ["girl", "young woman"], ["puerile (related)"], "Puella rosam habet."),
  noun("femina", "fēmina", "fēminae", "f.", 1, "fēmin", ["woman", "wife"], ["feminine", "female"], "Fēmina cantat."),
  noun("aqua", "aqua", "aquae", "f.", 1, "aqu", ["water"], ["aquarium", "aqueduct", "aquatic"], "Aqua frīgida est."),
  noun("terra", "terra", "terrae", "f.", 1, "terr", ["land", "earth", "ground", "country"], ["terrain", "terrestrial", "territory"], "Terra magna est."),
  noun("villa", "vīlla", "vīllae", "f.", 1, "vīll", ["house", "country house", "villa"], ["villa", "village"], "In vīllā habitat."),
  noun("via", "via", "viae", "f.", 1, "vi", ["road", "street", "way", "path"], ["via", "viaduct", "obvious"], "Via longa est."),
  noun("silva", "silva", "silvae", "f.", 1, "silv", ["forest", "woods"], ["sylvan", "Pennsylvania"], "Lupus in silvā est."),
  noun("rosa", "rosa", "rosae", "f.", 1, "ros", ["rose"], ["rose", "rosary"], "Rosa rubra est."),
  noun("porta", "porta", "portae", "f.", 1, "port", ["gate", "door"], ["portal", "porter"], "Portam aperit."),
  noun("mensa", "mēnsa", "mēnsae", "f.", 1, "mēns", ["table"], ["mesa"], "Pānis in mēnsā est."),
  noun("cena", "cēna", "cēnae", "f.", 1, "cēn", ["dinner", "meal", "supper"], [], "Cēna parāta est."),
  noun("insula", "īnsula", "īnsulae", "f.", 1, "īnsul", ["island", "apartment block"], ["insular", "insulate", "peninsula"], "Īnsula in marī est."),
  noun("roma", "Rōma", "Rōmae", "f.", 1, "Rōm", ["Rome"], ["Roman", "Romance"], "Rōma urbs antīqua est."),
  noun("regina", "rēgīna", "rēgīnae", "f.", 1, "rēgīn", ["queen"], ["regal", "reign"], "Rēgīna Rōmam amat."),
  noun("filia", "fīlia", "fīliae", "f.", 1, "fīli", ["daughter"], ["filial"], "Fīlia mea legit."),
  noun("stella", "stēlla", "stēllae", "f.", 1, "stēll", ["star"], ["stellar", "constellation"], "Stēlla in caelō lūcet."),
  noun("luna", "lūna", "lūnae", "f.", 1, "lūn", ["moon"], ["lunar", "lunatic"], "Lūna clāra est."),
  noun("familia", "familia", "familiae", "f.", 1, "famili", ["family", "household"], ["family", "familiar"], "Familia laeta est."),
  noun("vita", "vīta", "vītae", "f.", 1, "vīt", ["life"], ["vital", "vitamin"], "Vīta brevis est."),
  noun("pecunia", "pecūnia", "pecūniae", "f.", 1, "pecūni", ["money"], ["pecuniary"], "Pecūniam habet."),
  noun("epistula", "epistula", "epistulae", "f.", 1, "epistul", ["letter", "epistle"], ["epistle"], "Epistulam scrībit."),
  noun("patria", "patria", "patriae", "f.", 1, "patri", ["homeland", "country", "fatherland"], ["patriot", "patriotic"], "Patriam amāmus."),
  noun("lingua", "lingua", "linguae", "f.", 1, "lingu", ["language", "tongue"], ["linguistics", "bilingual"], "Lingua Latīna."),
  noun("historia", "historia", "historiae", "f.", 1, "histori", ["story", "history"], ["history", "story"], "Historiam nārrat."),
  noun("memoria", "memoria", "memoriae", "f.", 1, "memori", ["memory"], ["memory", "memorial"], "Bonam memoriam habet."),
  noun("philosophia", "philosophia", "philosophiae", "f.", 1, "philosophi", ["philosophy", "wisdom"], ["philosophy"], "Philosophia docet."),
  noun("taberna", "taberna", "tabernae", "f.", 1, "tabern", ["shop", "inn", "tavern"], ["tavern"], "Ad tabernam it."),
  noun("agricola", "agricola", "agricolae", "m.", 1, "agricol", ["farmer"], ["agriculture"], "Agricola terram arat."),
  noun("poeta", "poēta", "poētae", "m.", 1, "poēt", ["poet"], ["poet", "poetry"], "Poēta carmen cantat."),
  noun("nauta", "nauta", "nautae", "m.", 1, "naut", ["sailor"], ["nautical", "astronaut"], "Nauta nāvigat."),
  noun("schola", "schola", "scholae", "f.", 1, "schol", ["school"], ["school", "scholar"], "In scholā discimus."),
  noun("hora", "hōra", "hōrae", "f.", 1, "hōr", ["hour", "time"], ["hour"], "Hōra prīma est."),
  noun("gloria", "glōria", "glōriae", "f.", 1, "glōri", ["glory", "fame"], ["glory", "glorious"], "Glōria Rōmae."),
  noun("victoria", "victōria", "victōriae", "f.", 1, "victōri", ["victory"], ["victory"], "Victōria magna."),

  // --- 2nd Declension Nouns (Masc & Neut) ---
  noun("amicus", "amīcus", "amīcī", "m.", 2, "amīc", ["friend"], ["amicable", "amiable"], "Amīcus bonus est."),
  noun("puer", "puer", "puerī", "m.", 2, "puer", ["boy", "child"], ["puerile"], "Puer currit."),
  noun("vir", "vir", "virī", "m.", 2, "vir", ["man", "husband", "hero"], ["virile", "virtue"], "Vir fortis est."),
  noun("filius", "fīlius", "fīliī", "m.", 2, "fīli", ["son"], ["filial"], "Fīlius ambulat."),
  noun("servus", "servus", "servī", "m.", 2, "serv", ["servant", "slave"], ["serve", "servant"], "Servus laborat."),
  noun("dominus", "dominus", "dominī", "m.", 2, "domin", ["master", "lord", "owner"], ["dominate", "domain"], "Dominus imperat."),
  noun("deus", "deus", "deī", "m.", 2, "de", ["god"], ["deity", "deify"], "Deus caelī."),
  noun("equus", "equus", "equī", "m.", 2, "equ", ["horse"], ["equestrian", "equine"], "Equus celer est."),
  noun("lupus", "lupus", "lupī", "m.", 2, "lup", ["wolf"], ["lupine"], "Lupus in silvā est."),
  noun("liber_noun", "liber", "librī", "m.", 2, "libr", ["book"], ["library", "libretto"], "Librum legō."),
  noun("magister", "magister", "magistrī", "m.", 2, "magistr", ["teacher", "master"], ["magistrate", "master"], "Magister docet."),
  noun("discipulus", "discipulus", "discipulī", "m.", 2, "discipul", ["student", "pupil"], ["disciple", "discipline"], "Discipulus discit."),
  noun("cibus", "cibus", "cibī", "m.", 2, "cib", ["food"], [], "Cibus bonus est."),
  noun("hortus", "hortus", "hortī", "m.", 2, "hort", ["garden"], ["horticulture"], "In hortō sedet."),
  noun("gladius", "gladius", "gladiī", "m.", 2, "gladi", ["sword"], ["gladiator", "gladiolus"], "Gladium portat."),
  noun("annus", "annus", "annī", "m.", 2, "ann", ["year"], ["annual", "anniversary"], "Multī annī."),
  noun("populus", "populus", "populī", "m.", 2, "popul", ["people", "nation"], ["popular", "population"], "Populus Rōmānus."),
  noun("marcus", "Mārcus", "Mārcī", "m.", 2, "Mārc", ["Marcus (Roman name)"], ["Mark"], "Mārcus amīcus est."),
  noun("lucius", "Lūcius", "Lūciī", "m.", 2, "Lūci", ["Lucius (Roman name)"], ["Luke"], "Lūcius in forō est."),
  noun("quintus", "Quīntus", "Quīntī", "m.", 2, "Quīnt", ["Quintus (Roman name)"], ["quintet"], "Quīntus legit."),
  noun("iulia", "Iūlia", "Iūliae", "f.", 1, "Iūli", ["Julia (Roman name)"], ["Julia", "July"], "Iūlia rīdet."),
  noun("flavia", "Flāvia", "Flāviae", "f.", 1, "Flāvi", ["Flavia (Roman name)"], ["Flavia"], "Flāvia cantat."),
  noun("claudia", "Claudia", "Claudiae", "f.", 1, "Claudi", ["Claudia (Roman name)"], ["Claudia"], "Claudia respondet."),
  noun("donum", "dōnum", "dōnī", "n.", 2, "dōn", ["gift", "present"], ["donate", "donor"], "Dōnum pulchrum est."),
  noun("bellum", "bellum", "bellī", "n.", 2, "bell", ["war"], ["belligerent", "rebel"], "Bellum malum est."),
  noun("caelum", "caelum", "caelī", "n.", 2, "cael", ["sky", "heaven"], ["celestial", "ceiling"], "Caelum caeruleum est."),
  noun("verbum", "verbum", "verbī", "n.", 2, "verb", ["word"], ["verb", "verbal", "proverb"], "Verbum Latīnum."),
  noun("forum", "forum", "forī", "n.", 2, "for", ["forum", "marketplace", "square"], ["forum", "forensic"], "In forō ambulat."),
  noun("templum", "templum", "templī", "n.", 2, "templ", ["temple"], ["temple", "contemplate"], "Templum magnum."),
  noun("vinum", "vīnum", "vīnī", "n.", 2, "vīn", ["wine"], ["wine", "vineyard", "vintage"], "Vīnum bibit."),
  noun("aurum", "aurum", "aurī", "n.", 2, "aur", ["gold"], ["aureole", "Au"], "Aurum splendet."),
  noun("oppidum", "oppidum", "oppidī", "n.", 2, "oppid", ["town"], [], "Oppidum antiquum."),
  noun("periculum", "perīculum", "perīculī", "n.", 2, "perīcul", ["danger", "risk"], ["peril", "perilous"], "Perīculum magnum."),
  noun("consilium", "cōnsilium", "cōnsiliī", "n.", 2, "cōnsili", ["plan", "advice", "counsel"], ["counsel", "council"], "Cōnsilium bonum."),
  noun("argentum", "argentum", "argentī", "n.", 2, "argent", ["silver", "money"], ["Argentina", "Ag"], "Argentum habet."),
  noun("cubiculum", "cubiculum", "cubiculī", "n.", 2, "cubicul", ["bedroom", "room"], ["cubicle"], "In cubiculō dormit."),
  noun("triclinium", "trīclīnium", "trīclīniī", "n.", 2, "trīclīni", ["dining room"], [], "In trīclīniō cēnant."),

  // --- 3rd Declension Nouns ---
  noun("rex", "rēx", "rēgis", "m.", 3, "rēg", ["king"], ["regal", "regicide", "reign"], "Rēx bonus est."),
  noun("pater", "pater", "patris", "m.", 3, "patr", ["father"], ["paternal", "patriarch"], "Pater in vīllā est."),
  noun("mater", "māter", "mātris", "f.", 3, "mātr", ["mother"], ["maternal", "matriarch"], "Māter cēnam parat."),
  noun("frater", "frāter", "frātris", "m.", 3, "frātr", ["brother"], ["fraternal", "fraternity"], "Frāter meus."),
  noun("soror", "soror", "sorōris", "f.", 3, "sorōr", ["sister"], ["sorority"], "Soror mea."),
  noun("homo", "homō", "hominis", "m.", 3, "homin", ["human", "person", "man"], ["homicide", "hominid"], "Homō sapiēns."),
  noun("miles", "mīles", "mīlitis", "m.", 3, "mīlit", ["soldier"], ["military", "militant"], "Mīles fortis est."),
  noun("urbs", "urbs", "urbis", "f.", 3, "urb", ["city"], ["urban", "suburb"], "Rōma urbs est."),
  noun("pax", "pāx", "pācis", "f.", 3, "pāc", ["peace"], ["pacify", "pacific"], "Pāx Rōmāna."),
  noun("lux", "lūx", "lūcis", "f.", 3, "lūc", ["light"], ["lucid", "translucent"], "Lūx sōlis."),
  noun("vox", "vōx", "vōcis", "f.", 3, "vōc", ["voice"], ["vocal", "voice"], "Vōx clāra."),
  noun("nox", "nox", "noctis", "f.", 3, "noct", ["night"], ["nocturnal", "equinox"], "Nox nigra est."),
  noun("sol", "sōl", "sōlis", "m.", 3, "sōl", ["sun"], ["solar", "solstice"], "Sōl lūcet."),
  noun("canis", "canis", "canis", "m./f.", 3, "can", ["dog"], ["canine"], "Canis latrat."),
  noun("feles", "fēlēs", "fēlis", "f.", 3, "fēl", ["cat"], ["feline"], "Fēlēs dormit."),
  noun("leo", "leō", "leōnis", "m.", 3, "leōn", ["lion"], ["leonine", "lion"], "Leō fortis est."),
  noun("avis", "avis", "avis", "f.", 3, "av", ["bird"], ["avian", "aviary"], "Avis cantat."),
  noun("flumen", "flūmen", "flūminis", "n.", 3, "flūmin", ["river"], ["flume"], "Flūmen lātum est."),
  noun("nomen", "nōmen", "nōminis", "n.", 3, "nōmin", ["name"], ["nominal", "nominative"], "Nōmen mihi est."),
  noun("tempus", "tempus", "temporis", "n.", 3, "tempor", ["time", "season"], ["temporal", "temporary"], "Tempus fugit."),
  noun("corpus", "corpus", "corporis", "n.", 3, "corpor", ["body"], ["corporeal", "corporation"], "Corpus sānum."),
  noun("mare", "mare", "maris", "n.", 3, "mar", ["sea", "ocean"], ["marine", "maritime"], "Mare caeruleum."),
  noun("arbor", "arbor", "arboris", "f.", 3, "arbor", ["tree"], ["arboretum", "arbor"], "Sub arbore."),
  noun("panis", "pānis", "pānis", "m.", 3, "pān", ["bread"], ["companion", "pantry"], "Pānis bonus est."),
  noun("amor", "amor", "amōris", "m.", 3, "amōr", ["love"], ["amorous", "amour"], "Amor omnia vincit."),
  noun("timor", "timor", "timōris", "m.", 3, "timōr", ["fear"], ["timorous", "timid"], "Sine timōre."),
  noun("labor", "labor", "labōris", "m.", 3, "labōr", ["work", "labor", "effort"], ["labor", "elaborate"], "Labor vincit."),
  noun("ignis", "ignis", "ignis", "m.", 3, "ign", ["fire"], ["ignite", "igneous"], "Ignis calidus est."),
  noun("mons", "mōns", "montis", "m.", 3, "mont", ["mountain", "hill"], ["mountain", "mount"], "Mōns altus."),
  noun("pons", "pōns", "pontis", "m.", 3, "pont", ["bridge"], ["pontoon", "pontiff"], "Pōns longus."),
  noun("iter", "iter", "itineris", "n.", 3, "itiner", ["journey", "road", "route"], ["itinerary"], "Iter longum est."),
  noun("caput", "caput", "capitis", "n.", 3, "capit", ["head", "chapter"], ["capital", "captain"], "Caput mundī."),
  noun("cor", "cor", "cordis", "n.", 3, "cord", ["heart"], ["cordial", "cardiac"], "Ex corde."),
  noun("carmen", "carmen", "carminis", "n.", 3, "carmin", ["song", "poem"], ["charm"], "Carmen dulce."),
  noun("lex", "lēx", "lēgis", "f.", 3, "lēg", ["law"], ["legal", "legislature"], "Lēx iūsta."),
  noun("dux", "dux", "ducis", "m./f.", 3, "duc", ["leader", "general"], ["duke", "conduct"], "Dux bonus."),
  noun("hostis", "hostis", "hostis", "m./f.", 3, "host", ["enemy"], ["hostile"], "Hostis appropinquat."),
  noun("caesar", "Caesar", "Caesaris", "m.", 3, "Caesar", ["Caesar"], ["caesar", "czar", "kaiser"], "Caesar vēnit."),
  noun("senator", "senātor", "senātōris", "m.", 3, "senātōr", ["senator"], ["senator", "senate"], "Senātor dīcit."),
  noun("mercator", "mercātor", "mercātōris", "m.", 3, "mercātōr", ["merchant", "trader"], ["merchant", "commerce"], "Mercātor vēnit."),
  noun("navis", "nāvis", "nāvis", "f.", 3, "nāv", ["ship", "boat"], ["naval", "navy"], "Nāvis in marī."),
  noun("pars", "pars", "partis", "f.", 3, "part", ["part", "share"], ["part", "partial"], "Pars magna."),
  noun("ars", "ars", "artis", "f.", 3, "art", ["art", "skill", "craft"], ["art", "artisan"], "Ars longa."),

  // --- 4th & 5th Declension Nouns ---
  noun("manus", "manus", "manūs", "f.", 4, "man", ["hand"], ["manual", "manuscript"], "Manus dextra."),
  noun("domus", "domus", "domūs", "f.", 4, "dom", ["home", "house"], ["domestic", "domicile"], "Domus mea."),
  noun("senatus", "senātus", "senātūs", "m.", 4, "senāt", ["senate"], ["senate", "senator"], "Senātus Rōmānus."),
  noun("exercitus", "exercitus", "exercitūs", "m.", 4, "exercit", ["army"], ["exercise"], "Exercitus magnus."),
  noun("dies", "diēs", "diēī", "m.", 5, "di", ["day"], ["diary", "meridian"], "Diēs pulcher est."),
  noun("res", "rēs", "reī", "f.", 5, "r", ["thing", "matter", "affair"], ["real", "republic"], "Rēs pūblica."),
  noun("spes", "spēs", "speī", "f.", 5, "sp", ["hope"], ["despair", "prosper"], "Spēs magna est."),
  noun("fides", "fidēs", "fideī", "f.", 5, "fid", ["faith", "trust", "loyalty"], ["fidelity", "confide"], "Bona fidēs."),

  // --- Adjectives ---
  adj("bonus", "bonus", "bonus, bona, bonum", "1/2", "bon", ["good", "kind"], ["bonus", "bonny"], "Vir bonus."),
  adj("optimus", "optimus", "optimus, optima, optimum", "1/2", "optim", ["best", "excellent", "very good"], ["optimal", "optimism", "optimum"], "Cēna optima est."),
  adj("malus", "malus", "malus, mala, malum", "1/2", "mal", ["bad", "evil", "wicked"], ["malice", "dismal"], "Cōnsilium malum."),
  adj("magnus", "magnus", "magnus, magna, magnum", "1/2", "magn", ["big", "large", "great"], ["magnify", "magnitude"], "Urbs magna."),
  adj("parvus", "parvus", "parvus, parva, parvum", "1/2", "parv", ["small", "little"], [], "Puer parvus."),
  adj("longus", "longus", "longus, longa, longum", "1/2", "long", ["long"], ["long", "prolong"], "Via longa."),
  adj("pulcher", "pulcher", "pulcher, pulchra, pulchrum", "1/2", "pulchr", ["beautiful", "handsome"], ["pulchritude"], "Rosa pulchra."),
  adj("laetus", "laetus", "laetus, laeta, laetum", "1/2", "laet", ["happy", "glad", "joyful"], [], "Puella laeta est."),
  adj("tristis", "trīstis", "trīstis, trīste", "3", "trīst", ["sad", "unhappy"], [], "Cūr trīstis es?"),
  adj("fortis", "fortis", "fortis, forte", "3", "fort", ["brave", "strong", "bold"], ["fortitude", "fort"], "Mīles fortis."),
  adj("celer", "celer", "celer, celeris, celere", "3", "celer", ["fast", "swift", "quick"], ["accelerate"], "Equus celer."),
  adj("novus", "novus", "novus, nova, novum", "1/2", "nov", ["new"], ["novel", "novice"], "Liber novus."),
  adj("antiquus", "antīquus", "antīquus, antīqua, antīquum", "1/2", "antīqu", ["ancient", "old"], ["antique", "antiquity"], "Rōma antīqua."),
  adj("romanus", "Rōmānus", "Rōmānus, Rōmāna, Rōmānum", "1/2", "Rōmān", ["Roman"], ["Roman", "Romance"], "Populus Rōmānus."),
  adj("latinus", "Latīnus", "Latīnus, Latīna, Latīnum", "1/2", "Latīn", ["Latin"], ["Latin"], "Lingua Latīna."),
  adj("multus", "multus", "multus, multa, multum", "1/2", "mult", ["much", "many"], ["multiple", "multitude"], "Multī librī."),
  adj("omnis", "omnis", "omnis, omne", "3", "omn", ["all", "every", "whole"], ["omnipotent", "omnivore"], "Omnēs amīcī."),
  adj("clarus", "clārus", "clārus, clāra, clārum", "1/2", "clār", ["bright", "clear", "famous"], ["clarify", "clarity"], "Lūna clāra."),
  adj("frigidus", "frīgidus", "frīgidus, frīgida, frīgidum", "1/2", "frīgid", ["cold", "cool"], ["frigid", "refrigerator"], "Aqua frīgida."),
  adj("calidus", "calidus", "calidus, calida, calidum", "1/2", "calid", ["hot", "warm"], ["scald", "calorie"], "Cibus calidus."),
  adj("ruber", "ruber", "ruber, rubra, rubrum", "1/2", "rubr", ["red"], ["ruby", "rubric"], "Rosa rubra."),
  adj("albus", "albus", "albus, alba, album", "1/2", "alb", ["white"], ["albino", "album"], "Toga alba."),
  adj("niger", "niger", "niger, nigra, nigrum", "1/2", "nigr", ["black", "dark"], [], "Nox nigra."),
  adj("caeruleus", "caeruleus", "caeruleus, caerulea, caeruleum", "1/2", "caerule", ["blue", "dark blue"], ["cerulean"], "Caelum caeruleum."),
  adj("viridis", "viridis", "viridis, viride", "3", "virid", ["green"], ["verdant", "verdigris"], "Silva viridis."),
  adj("brevis", "brevis", "brevis, breve", "3", "brev", ["short", "brief"], ["brief", "brevity"], "Vīta brevis."),
  adj("dulcis", "dulcis", "dulcis, dulce", "3", "dulc", ["sweet", "pleasant"], ["dulcet", "dulcimer"], "Carmen dulce."),
  adj("carus", "cārus", "cārus, cāra, cārum", "1/2", "cār", ["dear", "beloved", "expensive"], ["caress", "cherish"], "Amīcus cārus."),
  adj("altus", "altus", "altus, alta, altum", "1/2", "alt", ["tall", "high", "deep"], ["altitude", "alto"], "Mōns altus."),
  adj("paratus", "parātus", "parātus, parāta, parātum", "1/2", "parāt", ["ready", "prepared"], ["prepared"], "Cēna parāta est."),
  adj("primus", "prīmus", "prīmus, prīma, prīmum", "1/2", "prīm", ["first"], ["primary", "prime"], "Hōra prīma."),
  adj("unus", "ūnus", "ūnus, ūna, ūnum", "1/2", "ūn", ["one"], ["unit", "unique", "union"], "Ūnus liber."),
  adj("duo", "duo", "duo, duae, duo", "num", "du", ["two"], ["dual", "duet"], "Duo amīcī."),
  adj("tres", "trēs", "trēs, tria", "num", "tr", ["three"], ["triple", "trio"], "Trēs puerī."),
  adj("centum", "centum", "centum (indecl.)", "num", "cent", ["hundred", "one hundred"], ["century", "percent"], "Centum dēnāriī."),

  // --- Verbs ---
  verb("sum", "sum", "sum, esse, fuī", "irreg", "es", "fu", ["be", "exist"], ["essence", "future"], "Ego discipulus sum.", {
    irregularForms: {
      sum: "1st sg. pres. ind. act. ('I am')",
      es: "2nd sg. pres. ind. act. ('you are')",
      est: "3rd sg. pres. ind. act. ('he/she/it is')",
      sumus: "1st pl. pres. ind. act. ('we are')",
      estis: "2nd pl. pres. ind. act. ('you all are')",
      sunt: "3rd pl. pres. ind. act. ('they are')",
      eram: "1st sg. imperf. ind. act. ('I was')",
      eras: "2nd sg. imperf. ind. act. ('you were')",
      erat: "3rd sg. imperf. ind. act. ('he/she/it was')",
      eramus: "1st pl. imperf. ind. act. ('we were')",
      eratis: "2nd pl. imperf. ind. act. ('you all were')",
      erant: "3rd pl. imperf. ind. act. ('they were')",
      ero: "1st sg. fut. ind. act. ('I will be')",
      eris: "2nd sg. fut. ind. act. ('you will be')",
      erit: "3rd sg. fut. ind. act. ('he/she/it will be')",
      erimus: "1st pl. fut. ind. act. ('we will be')",
      eritis: "2nd pl. fut. ind. act. ('you all will be')",
      erunt: "3rd pl. fut. ind. act. ('they will be')",
      fui: "1st sg. perf. ind. act. ('I was / have been')",
      fuisti: "2nd sg. perf. ind. act. ('you were')",
      fuit: "3rd sg. perf. ind. act. ('he/she/it was')",
      fuimus: "1st pl. perf. ind. act. ('we were')",
      fuistis: "2nd pl. perf. ind. act. ('you all were')",
      fuerunt: "3rd pl. perf. ind. act. ('they were')",
      esse: "pres. active infinitive ('to be')",
    },
  }),
  verb("amo", "amō", "amō, amāre, amāvī", 1, "am", "amāv", ["love", "like"], ["amorous", "amateur", "amiable"], "Linguam Latīnam amō."),
  verb("porto", "portō", "portō, portāre, portāvī", 1, "port", "portāv", ["carry", "bring"], ["portable", "transport", "export"], "Aquam portat."),
  verb("ambulo", "ambulō", "ambulō, ambulāre, ambulāvī", 1, "ambul", "ambulāv", ["walk", "stroll"], ["amble", "ambulance", "perambulator"], "In forō ambulō."),
  verb("laboro", "labōrō", "labōrō, labōrāre, labōrāvī", 1, "labōr", "labōrāv", ["work", "labor", "toil"], ["labor", "elaborate"], "Multum labōrāmus."),
  verb("canto", "cantō", "cantō, cantāre, cantāvī", 1, "cant", "cantāv", ["sing"], ["chant", "cantata"], "Puella cantat."),
  verb("clamo", "clāmō", "clāmō, clāmāre, clāmāvī", 1, "clām", "clāmāv", ["shout", "cry out"], ["exclaim", "clamor"], "Puer clāmat."),
  verb("habito", "habitō", "habitō, habitāre, habitāvī", 1, "habit", "habitāv", ["live", "dwell", "inhabit"], ["inhabit", "habitat"], "Rōmae habitō."),
  verb("paro", "parō", "parō, parāre, parāvī", 1, "par", "parāv", ["prepare", "get ready"], ["prepare", "apparatus"], "Cēnam parat."),
  verb("voco", "vocō", "vocō, vocāre, vocāvī", 1, "voc", "vocāv", ["call", "summon"], ["vocal", "evoke", "vocabulary"], "Māter puerum vocat."),
  verb("laudo", "laudō", "laudō, laudāre, laudāvī", 1, "laud", "laudāv", ["praise"], ["laud", "applaud"], "Magister discipulum laudat."),
  verb("specto", "spectō", "spectō, spectāre, spectāvī", 1, "spect", "spectāv", ["watch", "look at"], ["spectator", "inspect"], "Stēllās spectāmus."),
  verb("narro", "nārrō", "nārrō, nārrāre, nārrāvī", 1, "nārr", "nārrāv", ["tell", "narrate"], ["narrate", "narrative"], "Historiam nārrat."),
  verb("saluto", "salūtō", "salūtō, salūtāre, salūtāvī", 1, "salūt", "salūtāv", ["greet", "salute"], ["salute", "salutation"], "Amīcum salūtō."),
  verb("do", "dō", "dō, dare, dedī", 1, "d", "ded", ["give"], ["donate", "data"], "Dōnum puellae dō.", {
    irregularForms: {
      do: "1st sg. pres. ind. act. ('I give')",
      das: "2nd sg. pres. ind. act. ('you give')",
      dat: "3rd sg. pres. ind. act. ('he/she gives')",
      damus: "1st pl. pres. ind. act. ('we give')",
      datis: "2nd pl. pres. ind. act. ('you all give')",
      dant: "3rd pl. pres. ind. act. ('they give')",
      dedi: "1st sg. perf. ind. act. ('I gave')",
      dedit: "3rd sg. perf. ind. act. ('he/she gave')",
      dare: "pres. active infinitive ('to give')",
      da: "sg. imperative ('give!')",
    },
  }),
  verb("sto", "stō", "stō, stāre, stetī", 1, "st", "stet", ["stand"], ["status", "station", "stable"], "Ante portam stat."),
  verb("intro", "intrō", "intrō, intrāre, intrāvī", 1, "intr", "intrāv", ["enter", "go in"], ["enter", "entrance"], "Vīllam intrat."),
  verb("navigo", "nāvigō", "nāvigō, nāvigāre, nāvigāvī", 1, "nāvig", "nāvigāv", ["sail"], ["navigate", "navy"], "Nauta trāns mare nāvigat."),
  verb("exspecto", "exspectō", "exspectō, exspectāre, exspectāvī", 1, "exspect", "exspectāv", ["wait for", "expect"], ["expect"], "Amīcum exspectō."),
  verb("monstro", "mōnstrō", "mōnstrō, mōnstrāre, mōnstrāvī", 1, "mōnstr", "mōnstrāv", ["show", "point out"], ["demonstrate"], "Viam mōnstrat."),
  verb("latro", "latrō", "latrō, latrāre, latrāvī", 1, "latr", "latrāv", ["bark"], [], "Canis latrat."),
  verb("rogo", "rogō", "rogō, rogāre, rogāvī", 1, "rog", "rogāv", ["ask", "question"], ["interrogate"], "Magister rogat."),
  verb("supero", "superō", "superō, superāre, superāvī", 1, "super", "superāv", ["overcome", "conquer"], ["insuperable"], "Fortis periculum superat."),

  verb("video", "videō", "videō, vidēre, vīdī", 2, "vid", "vīd", ["see", "observe"], ["video", "vision", "evident"], "Rōmam videō.", {
    irregularForms: { vidi: "1st sg. perf. ind. act. ('I saw')", vidit: "3rd sg. perf. ind. act. ('he/she saw')" },
  }),
  verb("habeo", "habeō", "habeō, habēre, habuī", 2, "hab", "habu", ["have", "hold", "own"], ["habit", "exhibit"], "Librum habeō."),
  verb("rideo", "rīdeō", "rīdeō, rīdēre, rīsī", 2, "rīd", "rīs", ["laugh", "smile"], ["ridicule", "deride"], "Puerī rīdent."),
  verb("sedeo", "sedeō", "sedeō, sedēre, sēdī", 2, "sed", "sēd", ["sit"], ["sedentary", "preside"], "In hortō sedet."),
  verb("timeo", "timeō", "timeō, timēre, timuī", 2, "tim", "timu", ["fear", "be afraid"], ["timid", "timorous"], "Lupum timeō."),
  verb("doceo", "doceō", "doceō, docēre, docuī", 2, "doc", "docu", ["teach"], ["doctor", "docile", "doctrine"], "Magister discipulōs docet."),
  verb("respondeo", "respondeō", "respondeō, respondēre, respondī", 2, "respond", "respond", ["answer", "reply"], ["respond", "response"], "Puella bene respondet."),
  verb("teneo", "teneō", "teneō, tenēre, tenuī", 2, "ten", "tenu", ["hold", "keep"], ["tenant", "contain", "retain"], "Gladium tenet."),
  verb("maneo", "maneō", "maneō, manēre, mānsī", 2, "man", "māns", ["stay", "remain"], ["remain", "permanent"], "In vīllā maneō."),
  verb("luceo", "lūceō", "lūceō, lūcēre, lūxī", 2, "lūc", "lūx", ["shine"], ["lucid", "translucent"], "Lūna lūcet."),
  verb("gaudeo", "gaudeō", "gaudeō, gaudēre", 2, "gaud", "", ["rejoice", "be glad"], [], "Valdē gaudeō."),

  verb("duco", "dūcō", "dūcō, dūcere, dūxī", 3, "dūc", "dūx", ["lead", "guide"], ["conduct", "educate", "duke"], "Dux mīlitēs dūcit."),
  verb("lego", "legō", "legō, legere, lēgī", 3, "leg", "lēg", ["read", "choose", "gather"], ["legible", "lecture", "select"], "Librum legō."),
  verb("scribo", "scrībō", "scrībō, scrībere, scrīpsī", 3, "scrīb", "scrīps", ["write"], ["scribe", "script", "describe"], "Epistulam scrībit."),
  verb("curro", "currō", "currō, currere, cucurrī", 3, "curr", "cucurr", ["run"], ["current", "cursor", "excursion"], "Celeriter currit."),
  verb("bibo", "bibō", "bibō, bibere, bibī", 3, "bib", "bib", ["drink"], ["imbibe", "beverage"], "Aquam bibit."),
  verb("dico", "dīcō", "dīcō, dīcere, dīxī", 3, "dīc", "dīx", ["say", "speak", "tell"], ["dictate", "dictionary"], "Vērum dīcit."),
  verb("disco", "discō", "discō, discere, didicī", 3, "disc", "didic", ["learn"], ["disciple", "discipline"], "Latīnam discimus."),
  verb("mitto", "mittō", "mittō, mittere, mīsī", 3, "mitt", "mīs", ["send"], ["transmit", "mission"], "Epistulam mittit."),
  verb("ludo", "lūdō", "lūdō, lūdere, lūsī", 3, "lūd", "lūs", ["play"], ["ludicrous", "elude", "prelude"], "In hortō lūdunt."),
  verb("vinco", "vincō", "vincō, vincere, vīcī", 3, "vinc", "vīc", ["conquer", "win", "defeat"], ["victory", "convince"], "Vēnī, vīdī, vīcī!", {
    irregularForms: { vici: "1st sg. perf. ind. act. ('I conquered')", vicit: "3rd sg. perf. ind. act. ('he/she conquered')" },
  }),
  verb("ago", "agō", "agō, agere, ēgī", 3, "ag", "ēg", ["do", "drive", "act"], ["agent", "action", "agile"], "Grātiās agō."),
  verb("capio", "capiō", "capiō, capere, cēpī", 3, "cap", "cēp", ["take", "capture", "seize"], ["capture", "capable"], "Gladium capit."),
  verb("facio", "faciō", "faciō, facere, fēcī", 3, "fac", "fēc", ["make", "do"], ["factory", "fact", "affect"], "Bonum cōnsilium facit."),

  verb("audio", "audiō", "audiō, audīre, audīvī", 4, "aud", "audīv", ["hear", "listen to"], ["audio", "audible", "audience"], "Vōcem audiō."),
  verb("venio", "veniō", "veniō, venīre, vēnī", 4, "ven", "vēn", ["come", "arrive"], ["convene", "advent", "venue"], "Ad urbem veniunt.", {
    irregularForms: { veni: "1st sg. perf. ind. act. ('I came')", venit: "3rd sg. pres./perf. ind. act. ('he/she comes/came')" },
  }),
  verb("dormio", "dormiō", "dormiō, dormīre, dormīvī", 4, "dorm", "dormīv", ["sleep"], ["dormitory", "dormant"], "Canis dormit."),
  verb("aperio", "aperiō", "aperiō, aperīre, aperuī", 4, "aper", "aperu", ["open"], ["aperture"], "Portam aperit."),
  verb("scio", "sciō", "sciō, scīre, scīvī", 4, "sc", "scīv", ["know"], ["science", "conscience"], "Multa sciō."),
  verb("exeo", "exeō", "exeō, exīre, exiī", "irreg", "ex", "exi", ["go out", "leave", "exit"], ["exit"], "Ex vīllā exit.", {
    irregularForms: { exit: "3rd sg. pres. ind. act. ('he/she goes out')", exeunt: "3rd pl. pres. ind. act. ('they go out')" },
  }),
  verb("eo", "eō", "eō, īre, iī", "irreg", "", "i", ["go"], ["exit", "transit"], "Ad forum eō.", {
    irregularForms: { eo: "1st sg. pres. ind. act. ('I go')", is: "2nd sg. pres. ind. act. ('you go')", it: "3rd sg. pres. ind. act. ('he/she goes')", imus: "1st pl. pres. ind. act. ('we go')", eunt: "3rd pl. pres. ind. act. ('they go')" },
  }),
  verb("possum", "possum", "possum, posse, potuī", "irreg", "pot", "potu", ["be able", "can"], ["possible", "potent"], "Legere possum.", {
    irregularForms: { possum: "1st sg. pres. ind. act. ('I can')", potes: "2nd sg. pres. ind. act. ('you can')", potest: "3rd sg. pres. ind. act. ('he/she can')", possumus: "1st pl. pres. ind. act. ('we can')", possunt: "3rd pl. pres. ind. act. ('they can')" },
  }),
  verb("volo", "volō", "volō, velle, voluī", "irreg", "vol", "volu", ["want", "wish"], ["voluntary", "benevolent"], "Legere volō.", {
    irregularForms: { volo: "1st sg. pres. ind. act. ('I want')", vis: "2nd sg. pres. ind. act. ('you want')", vult: "3rd sg. pres. ind. act. ('he/she wants')" },
  }),
];

const EXAMPLE_TRANSLATIONS = {
  // --- Greetings, Polite Phrases, Adverbs, Conjunctions ---
  salve: "Hello, friend!",
  salvete: "Hello, students!",
  vale: "Goodbye, girl!",
  valete: "Goodbye, friends!",
  ave: "Hail, Caesar!",
  gratias: "I give thanks to you!",
  ita: "Yes indeed!",
  vero: "Yes indeed, friend.",
  minime: "Not at all, it is not.",
  et: "The girl and the boy laugh.",
  sed: "Small, but brave.",
  non: "I am not afraid.",
  aut: "Either here or there.",
  nam: "I read, because I love to.",
  quod: "She is happy because she reads.",
  si: "If you come, I rejoice.",
  ubi: "Where is the house?",
  quis: "Who are you?",
  quid: "What do you see?",
  cur: "Why are you shouting?",
  hic: "I live here.",
  ibi: "There is water there.",
  nunc: "Now we are reading.",
  iam: "He is already coming.",
  semper: "We always love.",
  saepe: "I often walk.",
  numquam: "He never sleeps.",
  bene: "You write well!",
  male: "He sings poorly.",
  celeriter: "She runs quickly.",
  lente: "Walk slowly.",
  hodie: "Today I play.",
  heri: "Yesterday I came.",
  cras: "Tomorrow I am coming.",
  multum: "He works very much.",
  etiam: "Even you?",
  quoque: "I also read.",
  tam: "She is so beautiful.",
  valde: "I am very happy.",
  enim: "For he is good.",
  tamen: "Small, yet brave.",
  ecce: "Look at the house!",
  euge: "Hooray! Well done!",
  optime: "You answered very well!",
  statim: "He comes at once.",
  subito: "Suddenly he saw the light!",
  tandem: "Finally we are at home.",
  diu: "I wait for a long time.",
  interea: "Meanwhile, Marcus sleeps.",
  mox: "Soon we dine.",
  itaque: "And so we are happy.",
  tum: "Then she laughed.",
  deinde: "Next he enters.",
  procul: "Far from Rome.",
  simul: "They sing together.",

  // --- Pronouns ---
  ego: "I am a student.",
  tu: "You are a friend.",
  nos: "We are Romans.",
  vos: "You all read well.",
  me: "Do you see me?",
  te: "I love you.",
  mihi: "Give me water.",
  tibi: "I give thanks to you.",
  nobis: "He gives us a book.",
  se: "He sees himself.",
  is: "He is the king.",
  ea: "She is the queen.",
  id: "It is good.",
  eum: "I see him.",
  eam: "I hear her.",
  meus: "My friend.",
  tuus: "Your book.",
  noster: "Our city.",
  vester: "Your house.",
  suus: "His own dog.",

  // --- Prepositions ---
  in: "I am in the house.",
  ad: "I walk to the forum.",
  a: "She comes from Rome.",
  ab: "He walks away from the city.",
  e: "She goes out of the house.",
  ex: "It leaps out of the water.",
  cum: "I walk with a friend.",
  sine: "Without fear.",
  de: "He writes about war.",
  per: "She runs through the forest.",
  pro: "For the homeland.",
  sub: "He sits under the tree.",
  trans: "Across the river.",
  super: "Above the table.",
  inter: "Among friends.",
  ante: "Before noon.",
  post: "After dinner.",
  apud: "At a friend's house.",
  contra: "Against the enemies.",
  prope: "Near the forum.",

  // --- 1st Declension Nouns ---
  puella: "The girl has a rose.",
  femina: "The woman sings.",
  aqua: "The water is cold.",
  terra: "The land is large.",
  villa: "He lives in the house.",
  via: "The road is long.",
  silva: "The wolf is in the forest.",
  rosa: "The rose is red.",
  porta: "He opens the gate.",
  mensa: "The bread is on the table.",
  cena: "Dinner is ready.",
  insula: "The island is in the sea.",
  roma: "Rome is an ancient city.",
  regina: "The queen loves Rome.",
  filia: "My daughter is reading.",
  stella: "A star shines in the sky.",
  luna: "The moon is bright.",
  familia: "The family is happy.",
  vita: "Life is short.",
  pecunia: "He has money.",
  epistula: "She writes a letter.",
  patria: "We love our homeland.",
  lingua: "The Latin language.",
  historia: "He tells a story.",
  memoria: "She has a good memory.",
  philosophia: "Philosophy teaches.",
  taberna: "He goes to the shop.",
  agricola: "The farmer plows the land.",
  poeta: "The poet sings a song.",
  nauta: "The sailor sails.",
  schola: "We learn at school.",
  hora: "It is the first hour.",
  gloria: "The glory of Rome.",
  victoria: "A great victory.",

  // --- 2nd Declension Nouns ---
  amicus: "The friend is good.",
  puer: "The boy runs.",
  vir: "The man is brave.",
  filius: "The son walks.",
  servus: "The servant works.",
  dominus: "The master commands.",
  deus: "God of the sky.",
  equus: "The horse is fast.",
  lupus: "The wolf is in the forest.",
  liber_noun: "I read a book.",
  magister: "The teacher teaches.",
  discipulus: "The student learns.",
  cibus: "The food is good.",
  hortus: "He sits in the garden.",
  gladius: "He carries a sword.",
  annus: "Many years.",
  populus: "The Roman people.",
  marcus: "Marcus is a friend.",
  lucius: "Lucius is in the forum.",
  quintus: "Quintus is reading.",
  iulia: "Julia laughs.",
  flavia: "Flavia sings.",
  claudia: "Claudia answers.",
  donum: "The gift is beautiful.",
  bellum: "War is bad.",
  caelum: "The sky is blue.",
  verbum: "A Latin word.",
  forum: "He walks in the forum.",
  templum: "A large temple.",
  vinum: "He drinks wine.",
  aurum: "Gold shines.",
  oppidum: "An ancient town.",
  periculum: "Great danger.",
  consilium: "A good plan.",
  argentum: "He has silver.",
  cubiculum: "She sleeps in the bedroom.",
  triclinium: "They dine in the dining room.",

  // --- 3rd Declension Nouns ---
  rex: "The king is good.",
  pater: "Father is in the house.",
  mater: "Mother prepares dinner.",
  frater: "My brother.",
  soror: "My sister.",
  homo: "A wise human.",
  miles: "The soldier is brave.",
  urbs: "Rome is a city.",
  pax: "Roman peace.",
  lux: "The light of the sun.",
  vox: "A clear voice.",
  nox: "The night is dark.",
  sol: "The sun shines.",
  canis: "The dog barks.",
  feles: "The cat sleeps.",
  leo: "The lion is strong.",
  avis: "The bird sings.",
  flumen: "The river is wide.",
  nomen: "I have a name.",
  tempus: "Time flies.",
  corpus: "A healthy body.",
  mare: "The blue sea.",
  arbor: "Under the tree.",
  panis: "The bread is good.",
  amor: "Love conquers all.",
  timor: "Without fear.",
  labor: "Work conquers.",
  ignis: "The fire is hot.",
  mons: "A tall mountain.",
  pons: "A long bridge.",
  iter: "The journey is long.",
  caput: "Capital of the world.",
  cor: "From the heart.",
  carmen: "A sweet song.",
  lex: "A just law.",
  dux: "A good leader.",
  hostis: "The enemy approaches.",
  caesar: "Caesar came.",
  senator: "The senator speaks.",
  mercator: "The merchant came.",
  navis: "The ship is on the sea.",
  pars: "A large part.",
  ars: "Art is long.",

  // --- 4th & 5th Declension Nouns ---
  manus: "The right hand.",
  domus: "My home.",
  senatus: "The Roman Senate.",
  exercitus: "A large army.",
  dies: "The day is beautiful.",
  res: "The republic (public affair).",
  spes: "Hope is great.",
  fides: "Good faith.",

  // --- Adjectives ---
  bonus: "A good man.",
  optimus: "The dinner is excellent.",
  malus: "A bad plan.",
  magnus: "A big city.",
  parvus: "A small boy.",
  longus: "A long road.",
  pulcher: "A beautiful rose.",
  laetus: "The girl is happy.",
  tristis: "Why are you sad?",
  fortis: "A brave soldier.",
  celer: "A fast horse.",
  novus: "A new book.",
  antiquus: "Ancient Rome.",
  romanus: "The Roman people.",
  latinus: "The Latin language.",
  multus: "Many books.",
  omnis: "All friends.",
  clarus: "A bright moon.",
  frigidus: "Cold water.",
  calidus: "Hot food.",
  ruber: "A red rose.",
  albus: "A white toga.",
  niger: "A dark night.",
  caeruleus: "A blue sky.",
  viridis: "A green forest.",
  brevis: "A short life.",
  dulcis: "A sweet song.",
  carus: "A dear friend.",
  altus: "A tall mountain.",
  paratus: "Dinner is ready.",
  primus: "The first hour.",
  unus: "One book.",
  duo: "Two friends.",
  tres: "Three boys.",
  centum: "A hundred denarii.",

  // --- Verbs ---
  sum: "I am a student.",
  amo: "I love the Latin language.",
  porto: "She carries water.",
  ambulo: "I walk in the forum.",
  laboro: "We work very much.",
  canto: "The girl sings.",
  clamo: "The boy shouts.",
  habito: "I live in Rome.",
  paro: "She prepares dinner.",
  voco: "Mother calls the boy.",
  laudo: "The teacher praises the student.",
  specto: "We watch the stars.",
  narro: "He tells a story.",
  saluto: "I greet a friend.",
  do: "I give a gift to the girl.",
  sto: "He stands before the gate.",
  intro: "She enters the house.",
  navigo: "The sailor sails across the sea.",
  exspecto: "I wait for a friend.",
  monstro: "She shows the way.",
  latro: "The dog barks.",
  rogo: "The teacher asks.",
  supero: "The brave one overcomes danger.",
  video: "I see Rome.",
  habeo: "I have a book.",
  rideo: "The boys laugh.",
  sedeo: "She sits in the garden.",
  timeo: "I fear the wolf.",
  doceo: "The teacher teaches the students.",
  respondeo: "The girl answers well.",
  teneo: "He holds a sword.",
  maneo: "I stay in the house.",
  luceo: "The moon shines.",
  gaudeo: "I rejoice greatly.",
  duco: "The leader leads the soldiers.",
  lego: "I read a book.",
  scribo: "She writes a letter.",
  curro: "He runs quickly.",
  bibo: "She drinks water.",
  dico: "He tells the truth.",
  disco: "We are learning Latin.",
  mitto: "She sends a letter.",
  ludo: "They play in the garden.",
  vinco: "I came, I saw, I conquered!",
  ago: "I give thanks.",
  capio: "He takes the sword.",
  facio: "She makes a good plan.",
  audio: "I hear a voice.",
  venio: "They come to the city.",
  dormio: "The dog sleeps.",
  aperio: "He opens the gate.",
  scio: "I know many things.",
  exeo: "She goes out of the house.",
  eo: "I go to the forum.",
  possum: "I am able to read.",
  volo: "I want to read.",
};

// Fast lookup maps built once
const BY_ID = new Map();
const BY_NORMALIZED_LATIN = new Map();
const BY_ENGLISH = new Map();
const IRREGULAR_INDEX = new Map();

for (const entry of LEXICON) {
  entry.exampleEnglish = entry.exampleEnglish || EXAMPLE_TRANSLATIONS[entry.id] || "";
  BY_ID.set(entry.id, entry);
  const norm = normalizeKey(entry.latin);
  if (!BY_NORMALIZED_LATIN.has(norm)) {
    BY_NORMALIZED_LATIN.set(norm, []);
  }
  BY_NORMALIZED_LATIN.get(norm).push(entry);

  if (entry.irregularForms) {
    for (const [form, desc] of Object.entries(entry.irregularForms)) {
      const fNorm = normalizeKey(form);
      if (!IRREGULAR_INDEX.has(fNorm)) {
        IRREGULAR_INDEX.set(fNorm, []);
      }
      IRREGULAR_INDEX.get(fNorm).push({ entry, note: desc });
    }
  }

  for (const meaning of entry.meanings) {
    const clean = meaning.toLowerCase().replace(/\([^)]*\)/g, "").trim();
    const parts = [clean, ...clean.split(/\s+/)];
    for (const p of parts) {
      if (p.length < 2 && p !== "i") continue;
      if (!BY_ENGLISH.has(p)) BY_ENGLISH.set(p, []);
      if (!BY_ENGLISH.get(p).includes(entry)) {
        BY_ENGLISH.get(p).push(entry);
      }
    }
  }
}

const ENGLISH_SYNONYMS = {
  hi: "hello",
  hey: "hello",
  bye: "goodbye",
  thanks: "thank you",
  thx: "thank you",
  mom: "mother",
  dad: "father",
  home: "house",
  town: "city",
  ocean: "sea",
  woods: "forest",
  pupil: "student",
  present: "gift",
  glad: "happy",
  large: "big",
  little: "small",
  quick: "fast",
  swift: "fast",
  speak: "say",
  listen: "hear",
  look: "see",
  street: "road",
  meal: "dinner",
  supper: "dinner",
  folks: "people",
  tale: "story",
  warrior: "soldier",
  pal: "friend",
  companion: "friend",
  puppy: "dog",
  kitty: "cat",
  conqueror: "leader",
  am: "be",
  is: "be",
  are: "be",
  was: "be",
  were: "be",
  being: "be",
};

const NOUN_ENDINGS = {
  1: [
    ["arum", "gen. pl."],
    ["am", "acc. sg."],
    ["ae", "gen./dat. sg. or nom. pl."],
    ["as", "acc. pl."],
    ["is", "dat./abl. pl."],
    ["a", "nom./abl./voc. sg."],
  ],
  2: [
    ["orum", "gen. pl."],
    ["us", "nom. sg."],
    ["um", "acc. sg. (or nom. sg. neut.)"],
    ["os", "acc. pl."],
    ["is", "dat./abl. pl."],
    ["o", "dat./abl. sg."],
    ["i", "gen. sg. or nom. pl."],
    ["e", "voc. sg."],
    ["a", "nom./acc. pl. (neut.)"],
  ],
  3: [
    ["ibus", "dat./abl. pl."],
    ["is", "gen. sg."],
    ["em", "acc. sg."],
    ["es", "nom./acc. pl."],
    ["um", "gen. pl."],
    ["e", "abl. sg."],
    ["i", "dat. sg."],
    ["a", "nom./acc. pl. (neut.)"],
  ],
  4: [
    ["uum", "gen. pl."],
    ["ibus", "dat./abl. pl."],
    ["us", "nom./gen. sg. or nom./acc. pl."],
    ["um", "acc. sg."],
    ["ui", "dat. sg."],
    ["u", "abl. sg."],
  ],
  5: [
    ["erum", "gen. pl."],
    ["ebus", "dat./abl. pl."],
    ["ei", "gen./dat. sg."],
    ["em", "acc. sg."],
    ["es", "nom./acc. pl."],
    ["e", "abl. sg."],
  ],
};

const ADJ_12_ENDINGS = [
  ["orum", "gen. pl. m./n."],
  ["arum", "gen. pl. f."],
  ["us", "nom. sg. m."],
  ["am", "acc. sg. f."],
  ["um", "acc. sg. m. / nom./acc. sg. n."],
  ["os", "acc. pl. m."],
  ["as", "acc. pl. f."],
  ["ae", "gen./dat. sg. or nom. pl. f."],
  ["is", "dat./abl. pl."],
  ["o", "dat./abl. sg. m./n."],
  ["i", "gen. sg. or nom. pl. m."],
  ["a", "nom./abl. sg. f. or nom./acc. pl. n."],
  ["e", "voc. sg. m."],
];

const ADJ_3_ENDINGS = [
  ["ibus", "dat./abl. pl."],
  ["ium", "gen. pl."],
  ["is", "nom./gen. sg. m./f."],
  ["em", "acc. sg. m./f."],
  ["es", "nom./acc. pl. m./f."],
  ["ia", "nom./acc. pl. n."],
  ["i", "dat./abl. sg."],
  ["e", "nom./acc. sg. n."],
];

const PRES_VERB_ENDINGS = {
  1: [
    ["amus", "1st pl. pres. ('we')"],
    ["atis", "2nd pl. pres. ('you all')"],
    ["ant", "3rd pl. pres. ('they')"],
    ["at", "3rd sg. pres. ('he/she')"],
    ["as", "2nd sg. pres. ('you')"],
    ["are", "infinitive ('to ...')"],
    ["o", "1st sg. pres. ('I')"],
    ["a", "imperative ('...!')"],
    ["abam", "1st sg. imperf. ('I was ...-ing')"],
    ["abas", "2nd sg. imperf. ('you were ...-ing')"],
    ["abat", "3rd sg. imperf. ('he/she was ...-ing')"],
    ["abamus", "1st pl. imperf. ('we were ...-ing')"],
    ["abatis", "2nd pl. imperf. ('you all were ...-ing')"],
    ["abant", "3rd pl. imperf. ('they were ...-ing')"],
    ["abo", "1st sg. fut. ('I will ...')"],
    ["abis", "2nd sg. fut. ('you will ...')"],
    ["abit", "3rd sg. fut. ('he/she will ...')"],
    ["abimus", "1st pl. fut. ('we will ...')"],
    ["abitis", "2nd pl. fut. ('you all will ...')"],
    ["abunt", "3rd pl. fut. ('they will ...')"],
  ],
  2: [
    ["emus", "1st pl. pres. ('we')"],
    ["etis", "2nd pl. pres. ('you all')"],
    ["ent", "3rd pl. pres. ('they')"],
    ["et", "3rd sg. pres. ('he/she')"],
    ["es", "2nd sg. pres. ('you')"],
    ["ere", "infinitive ('to ...')"],
    ["eo", "1st sg. pres. ('I')"],
    ["e", "imperative ('...!')"],
    ["ebam", "1st sg. imperf. ('I was ...-ing')"],
    ["ebas", "2nd sg. imperf. ('you were ...-ing')"],
    ["ebat", "3rd sg. imperf. ('he/she was ...-ing')"],
    ["ebamus", "1st pl. imperf. ('we were ...-ing')"],
    ["ebatis", "2nd pl. imperf. ('you all were ...-ing')"],
    ["ebant", "3rd pl. imperf. ('they were ...-ing')"],
    ["ebo", "1st sg. fut. ('I will ...')"],
    ["ebis", "2nd sg. fut. ('you will ...')"],
    ["ebit", "3rd sg. fut. ('he/she will ...')"],
    ["ebimus", "1st pl. fut. ('we will ...')"],
    ["ebitis", "2nd pl. fut. ('you all will ...')"],
    ["ebunt", "3rd pl. fut. ('they will ...')"],
  ],
  3: [
    ["imus", "1st pl. pres. ('we')"],
    ["itis", "2nd pl. pres. ('you all')"],
    ["unt", "3rd pl. pres. ('they')"],
    ["iunt", "3rd pl. pres. ('they')"],
    ["it", "3rd sg. pres. ('he/she')"],
    ["is", "2nd sg. pres. ('you')"],
    ["ere", "infinitive ('to ...')"],
    ["io", "1st sg. pres. ('I')"],
    ["o", "1st sg. pres. ('I')"],
    ["e", "imperative ('...!')"],
    ["ebam", "1st sg. imperf. ('I was ...-ing')"],
    ["ebat", "3rd sg. imperf. ('he/she was ...-ing')"],
    ["ebant", "3rd pl. imperf. ('they were ...-ing')"],
    ["iebam", "1st sg. imperf. ('I was ...-ing')"],
    ["iebat", "3rd sg. imperf. ('he/she was ...-ing')"],
    ["iebant", "3rd pl. imperf. ('they were ...-ing')"],
  ],
  4: [
    ["imus", "1st pl. pres. ('we')"],
    ["itis", "2nd pl. pres. ('you all')"],
    ["iunt", "3rd pl. pres. ('they')"],
    ["it", "3rd sg. pres. ('he/she')"],
    ["is", "2nd sg. pres. ('you')"],
    ["ire", "infinitive ('to ...')"],
    ["io", "1st sg. pres. ('I')"],
    ["i", "imperative ('...!')"],
    ["iebam", "1st sg. imperf. ('I was ...-ing')"],
    ["iebat", "3rd sg. imperf. ('he/she was ...-ing')"],
    ["iebant", "3rd pl. imperf. ('they were ...-ing')"],
  ],
};

const PERFECT_ENDINGS = [
  ["erunt", "3rd pl. perf. ('they ...-ed')"],
  ["istis", "2nd pl. perf. ('you all ...-ed')"],
  ["imus", "1st pl. perf. ('we ...-ed')"],
  ["isti", "2nd sg. perf. ('you ...-ed')"],
  ["it", "3rd sg. perf. ('he/she ...-ed')"],
  ["i", "1st sg. perf. ('I ...-ed')"],
];

export function getEntryById(id) {
  return BY_ID.get(id) ?? null;
}

/**
 * Analyze any clicked Latin word (including inflected forms and -que/-ne/-ve enclitics).
 */
export function analyzeLatinWord(rawWord) {
  const norm = normalizeKey(rawWord);
  if (!norm) {
    return { word: String(rawWord ?? ""), found: false, entry: null, morphology: [], enclitic: null };
  }

  // Try direct word first, then strip enclitics (-que, -ne, -ve)
  const candidates = [{ base: norm, enclitic: null }];
  for (const enc of ["que", "ne", "ve"]) {
    if (norm.length > enc.length + 2 && norm.endsWith(enc)) {
      candidates.push({
        base: norm.slice(0, -enc.length),
        enclitic: enc === "que" ? "-que ('and')" : enc === "ne" ? "-ne (question marker)" : "-ve ('or')",
      });
    }
  }

  for (const cand of candidates) {
    const key = cand.base;

    // 1. Exact lemma match
    const exact = BY_NORMALIZED_LATIN.get(key);
    if (exact && exact.length > 0) {
      return {
        word: String(rawWord),
        found: true,
        entry: exact[0],
        alternates: exact.slice(1),
        morphology: [exact[0].pos === "verb" ? "dictionary form (1st sg. pres. or base)" : "dictionary / base form"],
        enclitic: cand.enclitic,
      };
    }

    // 2. Irregular forms index
    const irreg = IRREGULAR_INDEX.get(key);
    if (irreg && irreg.length > 0) {
      return {
        word: String(rawWord),
        found: true,
        entry: irreg[0].entry,
        alternates: [],
        morphology: irreg.map((x) => x.note),
        enclitic: cand.enclitic,
      };
    }

    // 3. Morphological stem + ending match
    const matches = [];
    for (const entry of LEXICON) {
      if (entry.pos === "noun" && entry.stem && entry.declension) {
        const stemKey = normalizeKey(entry.stem);
        if (key.startsWith(stemKey)) {
          const suffix = key.slice(stemKey.length);
          const table = NOUN_ENDINGS[entry.declension] ?? [];
          for (const [end, desc] of table) {
            if (suffix === end) {
              matches.push({ entry, note: `${desc} (Decl. ${entry.declension})`, score: stemKey.length * 2 + end.length });
            }
          }
        }
      } else if (entry.pos === "adjective" && entry.stem) {
        const stemKey = normalizeKey(entry.stem);
        if (key.startsWith(stemKey)) {
          const suffix = key.slice(stemKey.length);
          const table = entry.declension === "3" ? ADJ_3_ENDINGS : ADJ_12_ENDINGS;
          for (const [end, desc] of table) {
            if (suffix === end) {
              matches.push({ entry, note: `${desc} (adj.)`, score: stemKey.length * 2 + end.length });
            }
          }
        }
      } else if (entry.pos === "verb") {
        if (entry.stem && typeof entry.conjugation === "number") {
          const stemKey = normalizeKey(entry.stem);
          if (key.startsWith(stemKey)) {
            const suffix = key.slice(stemKey.length);
            const table = PRES_VERB_ENDINGS[entry.conjugation] ?? [];
            for (const [end, desc] of table) {
              if (suffix === end) {
                matches.push({ entry, note: `${desc} (Conj. ${entry.conjugation})`, score: stemKey.length * 2 + end.length + 1 });
              }
            }
          }
        }
        if (entry.perfStem) {
          const perfKey = normalizeKey(entry.perfStem);
          if (key.startsWith(perfKey)) {
            const suffix = key.slice(perfKey.length);
            for (const [end, desc] of PERFECT_ENDINGS) {
              if (suffix === end) {
                matches.push({ entry, note: `${desc} (perfect stem)`, score: perfKey.length * 2 + end.length + 2 });
              }
            }
          }
        }
      }
    }

    if (matches.length > 0) {
      matches.sort((a, b) => b.score - a.score);
      const best = matches[0].entry;
      const morphNotes = matches
        .filter((m) => m.entry.id === best.id)
        .map((m) => m.note);
      return {
        word: String(rawWord),
        found: true,
        entry: best,
        alternates: [],
        morphology: [...new Set(morphNotes)],
        enclitic: cand.enclitic,
      };
    }
  }

  return {
    word: String(rawWord),
    found: false,
    entry: null,
    morphology: [],
    enclitic: null,
  };
}

function expandEnglishQueries(query) {
  const clean = stripMacrons(String(query)).toLowerCase().trim().replace(/^to\s+/, "").replace(/[.,!?;:]+$/g, "");
  const variants = new Set([clean]);
  if (ENGLISH_SYNONYMS[clean]) variants.add(ENGLISH_SYNONYMS[clean]);

  // Basic English inflection stripping
  if (clean.endsWith("ies") && clean.length > 4) variants.add(clean.slice(0, -3) + "y");
  if (clean.endsWith("es") && clean.length > 3) variants.add(clean.slice(0, -2));
  if (clean.endsWith("s") && clean.length > 3) variants.add(clean.slice(0, -1));
  if (clean.endsWith("ing") && clean.length > 4) {
    const stem = clean.slice(0, -3);
    variants.add(stem);
    variants.add(stem + "e");
  }
  if (clean.endsWith("ed") && clean.length > 3) {
    const stem = clean.slice(0, -2);
    variants.add(stem);
    variants.add(stem + "e");
  }
  return [...variants].filter(Boolean);
}

/**
 * Bidirectional offline translator: English -> Latin primary, with Latin -> English fallback.
 */
export function translateWord(rawQuery) {
  const query = String(rawQuery ?? "").trim();
  if (!query) {
    return { query: "", direction: "none", results: [] };
  }

  const rawLower = stripMacrons(query).toLowerCase().trim();
  const expectsVerb = /^to\s+/.test(rawLower);
  const variants = expandEnglishQueries(query);
  const scored = new Map();

  // 1. English -> Latin matches
  for (const v of variants) {
    const exactList = BY_ENGLISH.get(v) ?? [];
    for (const entry of exactList) {
      const exactFull = entry.meanings.some(
        (m) => m.toLowerCase().replace(/\([^)]*\)/g, "").trim() === v
      );
      const verbBoost = expectsVerb && entry.pos === "verb" ? 10 : 0;
      const prev = scored.get(entry.id) ?? 0;
      scored.set(entry.id, Math.max(prev, (exactFull ? 100 : 80) + verbBoost));
    }
  }

  if (scored.size === 0) {
    const clean = variants[0];
    for (const entry of LEXICON) {
      const hit = entry.meanings.some((m) => m.toLowerCase().includes(clean));
      if (hit && clean.length >= 3) {
        scored.set(entry.id, 60);
      }
    }
  }

  if (scored.size > 0) {
    const results = [...scored.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([id, score]) => ({ entry: BY_ID.get(id), score, note: null }));
    return {
      query,
      direction: "en-to-la",
      results,
    };
  }

  // 2. Fallback: Latin -> English lookup & morphological parse
  const analysis = analyzeLatinWord(query);
  if (analysis.found && analysis.entry) {
    return {
      query,
      direction: "la-to-en",
      results: [
        {
          entry: analysis.entry,
          score: 100,
          note: [analysis.enclitic, ...analysis.morphology].filter(Boolean).join(" · "),
        },
      ],
    };
  }

  // 3. Partial Latin prefix match
  const normQ = normalizeKey(query);
  if (normQ.length >= 3) {
    const partial = LEXICON.filter((e) => normalizeKey(e.latin).startsWith(normQ)).slice(0, 6);
    if (partial.length > 0) {
      return {
        query,
        direction: "la-to-en",
        results: partial.map((entry) => ({ entry, score: 50, note: "prefix match" })),
      };
    }
  }

  return {
    query,
    direction: "not-found",
    results: [],
  };
}
