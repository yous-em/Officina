/* Fin des fiches de classe : tables de correspondance et réflexes (à charger en dernier). */
/* ================= Tables ================= */
// Traçabilité par présentation. Ces contrôles ne valident pas toutes les rubriques.
const RCP_PRISES = {
  "arm": {64565845: "Aldactone 25 mg", 66335558: "Inspra 25 mg"},
  "psychostim": {63814140: "Quasym LP", 64211191: "Medikinet", 64348400: "Ritaline LP", 60756917: "Concerta LP"},
  "ipp": {
    64103828: "Mopral 20 mg", 61662050: "Ésoméprazole EG Labo 20 mg",
    65220275: "Inipomp 20 mg", 63059994: "Ogastoro 15 mg", 62909137: "Pariet 20 mg"
  },
  "agonistes-dopa": {
    66649523: "Requip", 62494787: "Requip LP", 69422057: "Adartrel",
    61675795: "Pramipexole EG", 63369053: "Parlodel 2,5 mg"
  },
  "azoles": {
    62774928: "Gyno-Pevaryl 150 mg", 63220999: "Myleugyne LP 150 mg",
    69960586: "Lomexin 600 mg", 66726382: "Monazol ovule", 66332081: "Beagyne",
    62469613: "Sporanox gélules", 69998156: "Sporanox solution", 66854364: "Voriconazole Viatris",
    69184289: "Daktarin gel buccal", 62555293: "Daktarin poudre"
  },
  "varenicline": {}, "gliflozines": {}, "neuraminidase": {},
  "nitroimidazoles": {
    61659061: "Flagyl 500 mg comprimé",
    61921510: "Tibéral comprimé",
    63820798: "Secnol 2 g",
    66090799: "Fasigyne 500 mg"
  },
  "cyclines": {
    60061171: "Tétralysal 150 mg",
    60891060: "Tétralysal 300 mg",
    60929447: "Mynocine 100 mg",
    68217804: "Tolexine 100 mg"
  },
  "fibrates": {
    62119207: "Befizal LP 400 mg",
    64563132: "Lipanthyl 160 mg",
    65569444: "Lipanthyl 200 micronisé",
    68696386: "Lipur 450 mg",
    69612398: "Lipanthyl 145 mg"
  },
  "irsna": {
    61403425: "Effexor LP 75 mg",
    62336456: "Duloxétine 60 mg",
    67587245: "Milnacipran 50 mg"
  },
  "bisphos": {
    60399454: "Actonel 35 mg pelliculé",
    62158815: "Fosamax 70 mg",
    64392560: "Actonel 35 mg gastro-résistant"
  },
  "antidopa-emetique": {
    61183089: "Vogalib",
    63076709: "Métoclopramide Viatris 10 mg",
    63679194: "Motilium 10 mg",
    68318931: "Vogalène Lyoc 7,5 mg"
  }
};
const EMA_PRISES = {varenicline: ["Champix"], gliflozines: ["Forxiga", "Jardiance", "Invokana"], neuraminidase: ["Tamiflu"]};
SRC.bonvivaOral = { label: "EMA · Bonviva", url: "https://www.ema.europa.eu/fr/documents/product-information/bonviva-epar-product-information_fr.pdf" };
SRC.hasHpPrise = { label: "HAS · H. pylori", url: "https://www.has-sante.fr/jcms/p_3282793/fr/choix-et-duree-de-l-antibiotherapie-traitement-probabiliste-de-l-infection-par-helicobacter-pylori-chez-l-adulte" };
SRC.recoursCd = { label: "Infectiologie · C. difficile", url: "https://www.infectiologie.com/UserFiles/File/formation/desc/2023/seminaire-octobre-2023/t28-merc.4-10/conf-1-bua-ville-ems-seminaire-des-p-lesprit.pdf#page=30" };
const CLASSE_DE = {};
FICHES.forEach((f) => {
  f.drugs.forEach((d) => { CLASSE_DE[d] = f.id; });
  f.statut = f.drugs.some((d) => DRUGS[d] && DRUGS[d].statut === "verifie") ? "partiel" : "a_verifier";
  f.note = NOTE_FICHE + (f.drugs.length ? "Reprend l'ancienne fiche : " + f.drugs.map((d) => DRUGS[d].dci).join(", ") + "." : "Classe nouvelle, entièrement à vérifier.");
  if (RCP_PRISES[f.id]) {
    f.statut = "partiel";
    f.note = "Prise par rapport aux repas et modalités d’administration relues le 27/12/2026 pour les exemples sourcés. Vérifier la spécialité et l’indication avant d’appliquer un schéma. Les autres rubriques restent à contrôler.";
    for (const [cis, nom] of Object.entries(RCP_PRISES[f.id])) {
      const key = "prise" + cis;
      SRC[key] = { label: nom, url: `https://base-donnees-publique.medicaments.gouv.fr/medicament/${cis}/extrait` };
      f.src.push(key);
    }
    for (const nom of EMA_PRISES[f.id] || []) {
      const key = "emaPrise" + nom;
      const lang = nom === "Invokana" ? "en" : "fr";
      SRC[key] = {label: "EMA · " + nom, url: `https://www.ema.europa.eu/${lang}/documents/product-information/${nom.toLowerCase()}-epar-product-information_${lang}.pdf`};
      f.src.push(key);
    }
    if (f.id === "bisphos") f.src.push("bonvivaOral");
    if (f.id === "nitroimidazoles") f.src.push("hasHpPrise", "recoursCd");
  }
  const s = new Set(["bdpm"].concat(f.src)); f.drugs.forEach((d) => (DRUGS[d].sources || []).forEach((x) => s.add(x))); f.sources = Array.from(s);
  f.rappels = Array.from(new Set([].concat(...f.drugs.map((d) => DRUGS[d].rappels || []))));
});
/* Tous les réflexes, pour l'accueil. */
const REFLEXES = [].concat(...FICHES.map((f) => f.refl.map((t) => ({ fiche: f.id, t }))));

DATA.SPE = SPE; DATA.VOIES = VOIES; DATA.FICHES = FICHES; DATA.CLASSE_DE = CLASSE_DE; DATA.REFLEXES = REFLEXES;
