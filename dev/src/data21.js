/* Exercices adaptés des ordonnances et supports transmis. */
Object.assign(SRC, {
  support7c: { label: "Ordonnance 7c · document transmis", url: "" },
  supportEd126: { label: "ED 1, commentaire d’ordonnance · 2026", url: "" },
  supportEd226: { label: "ED 2, commentaire d’ordonnance · 2026", url: "" },
  supportPsyScan: { label: "Ordonnances de psychiatrie · documents transmis", url: "" },
  supportHbp26: { label: "Cas HBP · M. Boulin, novembre 2026", url: "" },
  supportBipolaire26: { label: "Cas trouble bipolaire · M. Boulin, novembre 2026", url: "" },
  supportAnemie26: { label: "Boulin · ED 1 de dispensation · 09/09/2026 · Bilan biologique", url: "" },
  supportMuco26: { label: "Cas mucoviscidose · A. Cransac, septembre 2026", url: "" },
  rcpMet850Ed: { label: "RCP metformine · adaptation rénale", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/63563250/extrait" },
  rcpSpasfon160Ed: { label: "RCP Spasfon Lyoc 160 mg", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/64970338/extrait" },
  rcpDoliprane1gEd: { label: "RCP Doliprane 1 g", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/69309629/extrait" },
  rcpRelpaxEd: { label: "RCP Relpax", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/64350636/extrait" },
  rcpDuloxetineEd: { label: "RCP duloxétine", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/63954135/extrait" },
  rcpUrorecEd: { label: "RCP Urorec · EMA", url: "https://www.ema.europa.eu/fr/documents/product-information/urorec-epar-product-information_fr.pdf" },
  rcpQuetiapineEd: { label: "RCP quétiapine LP", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/62333104/extrait" },
  hasFerEd: { label: "HAS · saturation de la transferrine et inflammation, 2026", url: "https://www.has-sante.fr/upload/docs/application/pdf/2026-06/rapport_coeff_sat_transferrine_inflammation_me.pdf" },
  rcpKalydecoEd: { label: "RCP Kalydeco · EMA", url: "https://www.ema.europa.eu/fr/documents/product-information/kalydeco-epar-product-information_fr.pdf" }
});

const noteExerciceTransmis = "Énoncé issu du document transmis. Les formulations d’entretien sont adaptées pour l’exercice. La correction pédagogique s’appuie sur les sources indiquées.";
const sectionAld = "Zone ALD";
const sectionHorsAld = "Zone hors ALD";

ORDOS.push(
{
  id: "o51", titre: "Ordo 7c · renouvellement du traitement d’un DT2", domaines: ["endocrino", "cardio", "geriatrie"], niveau: 2,
  resume: "Ordonnance bizone · antidiabétiques, arrêt à tracer et fonction rénale",
  patient: { nom: "Patient anonymisé", details: "Homme de 80 ans", chips: ["Ordonnance bizone"], contexte: "Renouvellement. Le document ne fournit ni glycémies, ni HbA1c, ni fonction rénale." },
  lignes: [
    L("l1", "Amlodipine 10 mg", "1 le soir", "", sectionAld),
    L("l2", "Insuline glargine 100 unités/mL (Lantus SoloStar)", "28 unités le soir", "", sectionAld, "insuline-glargine"),
    L("l3", "Metformine 850 mg", "1 comprimé matin, midi et soir au cours ou à la fin des repas", "", sectionAld),
    L("l4", "Ramipril 10 mg", "1 comprimé le matin", "", sectionAld, "ramipril"),
    L("l5", "Gliclazide LM 30 mg", "Mention du prescripteur : à stopper", "", sectionAld),
    L("l6", "Rilménidine 1 mg", "1 comprimé matin et soir", "", sectionAld),
    L("l7", "Hydrochlorothiazide 25 mg", "1 comprimé le matin", "", sectionAld),
    L("l8", "Liraglutide (Victoza, stylo 6 mg/mL)", "1,2 mg SC une fois par jour", "", sectionAld),
    L("l9", "Aiguilles pour stylo", "Matériel ajouté à la main. Vérifier la quantité nécessaire.", "", sectionAld),
    L("l10", "Bandelettes et lancettes", "3 contrôles par jour mentionnés", "", sectionAld),
    L("l11", "Paracétamol 1 g", "1 comprimé jusqu’à 3 fois par jour si douleur, intervalle d’au moins 4 h", "2 boîtes", sectionHorsAld, "paracetamol"),
    L("l12", "Chondroïtine 400 mg", "Ligne barrée", "", sectionHorsAld),
    L("l13", "Dutastéride 0,5 mg", "1 capsule par jour, à avaler entière", "", sectionHorsAld),
    L("l14", "Diclofénac gel 1 %", "1 application 3 à 4 fois par jour", "1 flacon", sectionHorsAld)
  ],
  problemes: [
    PB({ id: "p1", titre: "Gliclazide explicitement arrêté", lignes: ["l5", "l2"], cle: ["l5"], niveau: "poso", priorite: 1, notion: "insuline", sfpc: ["10"], interv: ["6"],
      mecanisme: ["Le **gliclazide** est un sulfamide hypoglycémiant. Le poursuivre avec l’insuline accroît le risque d’hypoglycémie."],
      conduite: "Ne pas délivrer le gliclazide. Vérifier avec le patient qu’il a compris l’arrêt, retirer ce médicament du plan de prise et tracer la consigne.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["support7c", "hasInsuline"] }),
    PB({ id: "p2", titre: "Metformine à 2 550 mg/j : fonction rénale à vérifier", lignes: ["l3"], cle: ["l3"], niveau: "poso", priorite: 1, notion: "dose-calcul", sfpc: ["2", "10"], interv: ["1", "4"],
      mecanisme: ["**850 × 3 = 2 550 mg/j**. Le plafond est **2 000 mg/j** si DFG 45–59 mL/min et **1 000 mg/j** si DFG 30–44. Contre-indication sous 30."],
      conduite: "Retrouver un DFG récent. Si le résultat est indisponible ou que la dose dépasse le plafond du palier, contacter le prescripteur avant de valider la posologie.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["support7c", "rcpMet850Ed"] }),
    PB({ id: "p3", titre: "28 unités de basale : juger la dose sur le suivi", lignes: ["l2", "l8"], cle: ["l2"], niveau: "apec", notion: "insuline", sfpc: ["10"], interv: ["3", "4"],
      mecanisme: ["En entretien, la dose dépend des glycémies au réveil, des objectifs individualisés et des hypoglycémies. Le liraglutide et la glargine ont des doses et appareils différents."],
      conduite: "Vérifier les glycémies au réveil, les épisodes d’hypoglycémie, le protocole d’ajustement, la distinction des deux stylos et le matériel d’injection et de contrôle.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["support7c", "hasInsuline"] })
  ],
  sansProbleme: ["La chondroïtine est barrée sur le document. Clarifier la durée exacte si l’annotation manuscrite ou le renouvellement prête à confusion."],
  patientDire: "Montrez-moi vos deux stylos et dites-moi combien vous injectez avec chacun. On vérifie ensemble quels médicaments vous continuez et ce que vous faites si votre glycémie baisse.",
  retenir: "Repérer les mentions d’arrêt, calculer la dose quotidienne, puis vérifier les données nécessaires pour valider.",
  rappels: []
},
{
  id: "o52", titre: "ED 1 · personne âgée, ordonnance bizone", domaines: ["geriatrie", "cardio", "endocrino"], niveau: 2, resume: "Neuf lignes · anticoagulant, psychotropes et posologies",
  patient: { nom: "Patient anonymisé", details: "Environ 80 ans, 86 kg", chips: ["Ordonnance bizone"], contexte: "Indication de l’apixaban et fonction rénale à rechercher. Renouvellement sur les deux zones." },
  lignes: [
    L("l1", "Metformine 1 000 mg + sitagliptine 50 mg", "1 comprimé matin et soir", "", sectionAld),
    L("l2", "Hydrochlorothiazide 25 mg", "1 comprimé le matin", "", sectionAld),
    L("l3", "Périndopril arginine 10 mg + amlodipine 5 mg", "1 comprimé le matin", "", sectionAld),
    L("l4", "Apixaban 5 mg", "1 comprimé matin et soir", "", sectionAld, "apixaban"),
    L("l5", "Métoprolol tartrate 100 mg", "1/2 comprimé le matin", "", sectionAld),
    L("l6", "Fluoxétine 20 mg", "2 comprimés le matin", "", sectionHorsAld),
    L("l7", "Paracétamol 1 g", "1 comprimé toutes les 6 heures", "", sectionHorsAld, "paracetamol"),
    L("l8", "Daridorexant 25 mg", "1 comprimé au coucher", "", sectionHorsAld),
    L("l9", "Solifénacine 10 mg", "1 comprimé le soir", "", sectionHorsAld)
  ],
  problemes: [
    PB({ id: "p1", titre: "Apixaban + fluoxétine : risque de saignement", lignes: ["l4", "l6"], cle: ["l4", "l6"], niveau: "pe", notion: "aod-isrs", sfpc: ["3.3"], interv: ["3", "4"],
      mecanisme: ["L’ISRS peut altérer l’agrégation plaquettaire. L’effet s’ajoute à celui de l’anticoagulant."],
      conduite: "Rechercher des saignements et l’automédication par AINS. Conseiller de signaler tout saignement inhabituel et réévaluer avec le médecin si des facteurs de risque ou des symptômes sont présents.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["supportEd126", "eliquis"] }),
    PB({ id: "p2", titre: "Paracétamol : la fréquence permet 4 g/j", lignes: ["l7"], cle: ["l7"], niveau: "poso", priorite: 1, notion: "dose-calcul", sfpc: ["2"], interv: ["1"],
      mecanisme: ["Une prise toutes les six heures permet **quatre prises par 24 h**. La dose maximale usuelle du RCP est **3 g/j**. Une augmentation à 4 g/j nécessite un avis médical et l’absence de facteurs de risque."],
      conduite: "Vérifier la dose maximale voulue, la durée et les autres sources de paracétamol. Clarifier avant de conseiller quatre comprimés par jour.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["supportEd126", "rcpDoliprane1gEd"] })
  ],
  sansProbleme: ["Vérifier l’indication et la fonction rénale pour interpréter l’apixaban 5 mg matin et soir. L’âge seul ne suffit pas pour décider d’une réduction dans la fibrillation atriale.", "Rechercher somnolence, chutes, constipation ou gêne mictionnelle et réévaluer selon les symptômes et le bilan."],
  patientDire: "Prenez-vous un antalgique ou un anti-inflammatoire en plus ? Avez-vous remarqué des saignements, des selles noires ou une chute récente ?",
  retenir: "Convertir le rythme en dose sur 24 h et repérer le risque pharmacodynamique ISRS + anticoagulant.",
  rappels: []
},
{
  id: "o53", titre: "ED 1 · deux lignes chez un enfant de 7 ans", domaines: ["pediatrie", "douleur"], niveau: 1, resume: "Douleurs abdominales · poids inconnu et deux présentations adultes",
  patient: { nom: "Enfant anonymisé", details: "7 ans", chips: ["Poids absent"], contexte: "La prescription est présentée au comptoir pour des douleurs. Le contexte clinique est à préciser." },
  lignes: [
    L("l1", "Phloroglucinol 160 mg (Spasfon Lyoc)", "1 lyophilisat lors de la crise, renouveler si besoin après 2 h", "", "Prescription"),
    L("l2", "Paracétamol 1 g", "1 comprimé matin, midi et soir si douleur", "", "Prescription", "paracetamol")
  ],
  problemes: [
    PB({ id: "p1", titre: "Phloroglucinol 160 mg : présentation réservée à l’adulte", lignes: ["l1"], cle: ["l1"], niveau: "poso", priorite: 1, notion: "dose-calcul", sfpc: ["2"], interv: ["1", "7"],
      mecanisme: ["La présentation **160 mg** est réservée à l’adulte. Le dosage et la présentation doivent être revus dans ce contexte pédiatrique."],
      conduite: "Ne pas délivrer cette présentation en l’état. Faire clarifier si un traitement antispasmodique est indiqué et sous quelle présentation.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["supportEd126", "rcpSpasfon160Ed"] }),
    PB({ id: "p2", titre: "Paracétamol 1 g par prise : obtenir le poids", lignes: ["l2"], cle: ["l2"], niveau: "poso", priorite: 1, notion: "dose-calcul", sfpc: ["2"], interv: ["1"],
      mecanisme: ["Le dosage **1 g** est réservé aux personnes d’au moins **50 kg**. Chez l’enfant, choisir la présentation et la dose adaptées au poids."],
      conduite: "Demander un poids récent, vérifier les doses déjà reçues et contacter le prescripteur pour adapter avant délivrance.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["supportEd126", "rcpDoliprane1gEd"] })
  ],
  sansProbleme: [],
  patientDire: "Combien pèse votre enfant ? Depuis quand a-t-il mal, et quels médicaments a-t-il déjà reçus ?",
  retenir: "En pédiatrie, regarder le poids et la présentation dès la première lecture.",
  rappels: []
},
{
  id: "o54", titre: "ED 2 · traitements de crise de la migraine", domaines: ["neuro", "douleur"], niveau: 2, resume: "Deux triptans, deux sources de paracétamol et fréquence de prise",
  patient: { nom: "Patient anonymisé", details: "Adulte, 75 kg", chips: ["Traitements de crise"], contexte: "Faire préciser les prises réellement utilisées et le nombre de jours de céphalées par mois." },
  lignes: [
    L("l1", "Irbésartan 150 mg", "1 comprimé le soir", "3 mois", "Prescription"),
    L("l2", "Paracétamol 500 mg + codéine 30 mg", "1 comprimé, 3 fois par semaine", "", "Prescription"),
    L("l3", "Paracétamol 500 mg + caféine 50 mg", "3 fois par semaine. Nombre de comprimés à confirmer.", "", "Prescription"),
    L("l4", "Acétylsalicylate de lysine équivalent aspirine 900 mg + métoclopramide 10 mg", "1 sachet 2 fois par jour si migraine avec vomissements", "1 jour", "Prescription"),
    L("l5", "Sumatriptan nasal 20 mg", "1 pulvérisation nasale 2 fois par semaine", "2 mois", "Prescription"),
    L("l6", "Élétriptan 20 mg", "1 comprimé 2 fois dans la journée", "1 jour", "Prescription")
  ],
  problemes: [
    PB({ id: "p1", titre: "Deux triptans : préciser lequel utiliser, sans les associer", lignes: ["l5", "l6"], cle: ["l5", "l6"], niveau: "ci", priorite: 1, notion: "migraine", sfpc: ["3.4"], interv: ["1", "7"],
      mecanisme: ["Le RCP de l’élétriptan contre-indique l’administration concomitante avec un autre agoniste 5-HT₁. Un triptan traite la **phase céphalalgique de la crise**."],
      conduite: "Faire préciser si l’élétriptan remplace le sumatriptan et obtenir un schéma de crise univoque avant délivrance. Vérifier la fréquence réelle des prises et proposer un agenda des crises.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["supportEd226", "rcpRelpaxEd"] }),
    PB({ id: "p2", titre: "Paracétamol présent dans deux associations", lignes: ["l2", "l3"], cle: ["l2", "l3"], niveau: "poso", priorite: 1, notion: "dose-calcul", sfpc: ["2", "10"], interv: ["1", "3"],
      mecanisme: ["Le cumul se calcule en **mg de paracétamol par jour**, tous produits confondus. La fréquence hebdomadaire ne suffit pas à vérifier le cumul."],
      conduite: "Clarifier le nombre de comprimés et les jours de prise. Faire préciser quel traitement prendre en première intention selon la crise.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["supportEd226", "rcpDoliprane1gEd"] })
  ],
  sansProbleme: ["À l’entretien, distinguer jours de céphalées, jours de prise de traitement de crise et éventuelle indication d’un traitement de fond."],
  patientDire: "Quand la douleur démarre, qu’est-ce que vous prenez en premier ? Et combien de jours par mois prenez-vous quelque chose contre la migraine ?",
  retenir: "Construire un plan de crise utilisable et repérer les doublons en DCI.",
  rappels: []
},
{
  id: "o55", titre: "Psychotropes · deux antidépresseurs et deux benzodiazépines", domaines: ["psy"], niveau: 2, resume: "Ordonnance manuscrite · vérifier les relais et le cumul sédatif",
  patient: { nom: "Patient anonymisé", details: "Adulte", chips: ["Ordonnance manuscrite"], contexte: "Les indications et les changements thérapeutiques récents sont à vérifier. Les éléments illisibles sont signalés." },
  lignes: [
    L("l1", "Sertraline 50 mg", "1 le matin", "", sectionAld),
    L("l2", "Duloxétine 60 mg", "1 le matin", "", sectionAld),
    L("l3", "Lormétazépam 2 mg", "1 au coucher", "", sectionAld),
    L("l4", "Psychotrope du coucher", "1 au coucher. Dénomination manuscrite à confirmer.", "", sectionAld),
    L("l5", "Bromazépam (Lexomil)", "1/2 comprimé matin et soir", "", sectionAld)
  ],
  problemes: [
    PB({ id: "p1", titre: "Sertraline + duloxétine : association ou relais ?", lignes: ["l1", "l2"], cle: ["l1", "l2"], niveau: "pe", priorite: 1, notion: "relais-antidepresseur", sfpc: ["3.3", "10"], interv: ["4", "7"],
      mecanisme: ["Addition d’effets sérotoninergiques, avec risque de syndrome sérotoninergique. Une transition nécessite des consignes explicites."],
      conduite: "Vérifier les prises réelles, les dates de modification et le plan du prescripteur. Obtenir des consignes écrites si un relais est prévu.",
      statut: "verifie", note: noteExerciceTransmis, sources: ["supportPsyScan", "rcpDuloxetineEd"] }),
    PB({ id: "p2", titre: "Lormétazépam + bromazépam : cumul sédatif", lignes: ["l3", "l5"], cle: ["l3", "l5"], niveau: "apec", priorite: 1, notion: "beers-psy", sfpc: ["3.1", "10"], interv: ["4", "7"],
      mecanisme: ["Deux benzodiazépines augmentent la somnolence et le risque de chute. L’exposition réelle dépend des prises, de la durée et des autres sédatifs."],
      conduite: "Confirmer l’intention du prescripteur et le traitement réellement pris, notamment la ligne manuscrite du soir. Éviter les modifications brutales d’un traitement chronique.",
      statut: "partiel", note: noteExerciceTransmis, sources: ["supportPsyScan", "rcpDuloxetineEd"] })
  ],
  sansProbleme: [],
  patientDire: "Qu’est-ce qui a changé depuis la dernière ordonnance ? Pouvez-vous me montrer les boîtes que vous utilisez le matin et au coucher ?",
  retenir: "Une ordonnance peut reproduire des lignes d’un traitement en cours de remplacement. Vérifier le calendrier réel des prises.",
  rappels: []
}
);

Object.assign(DOMAINES, { uro: { label: "Urologie" }, hemato: { label: "Hématologie" } });
Object.assign(NOTIONS, {
  "aod-isrs": "Anticoagulant oral et antidépresseur sérotoninergique",
  "relais-antidepresseur": "Clarifier un relais entre antidépresseurs",
  "pec-hbp": "Troubles mictionnels et alpha-bloquants",
  "pec-bipolaire": "Trouble bipolaire : sécuriser le traitement",
  "pec-anemie": "Anémie : interpréter le bilan martial",
  "pec-muco": "Mucoviscidose : organiser les prises"
});

CAS.push(
{
  id: "c43", titre: "HBP · première délivrance de silodosine et dutastéride", domaines: ["uro", "cardio"], niveau: 2, type: "Prise en charge",
  resume: "Cas Boulin · vertiges, fonction rénale et délais d’action",
  demande: "Je viens chercher mes deux traitements pour uriner plus facilement. À quoi dois-je faire attention ?",
  patient: "Homme de 77 ans, antécédent coronarien et traitement antihypertenseur.",
  questions: [
    Q("q1", "Quels traitements sont prescrits pour les symptômes urinaires ?", "Silodosine 8 mg et dutastéride. Le document prévoit trois mois.", true, "Identifier les deux classes et leurs objectifs."),
    Q("q2", "Avez-vous un résultat rénal récent et connaissez-vous votre poids ?", "Créatinine de 80 µmol/L. Le poids n’est pas indiqué sur le support.", true, "La dose de silodosine s’évalue selon la clairance, pas sur la créatininémie seule."),
    Q("q3", "Que prenez-vous pour la tension ? Avez-vous des vertiges au lever ou des chutes ?", "Périndopril/amlodipine, acébutolol et rilménidine. Les symptômes orthostatiques sont à interroger.", true, "L’alpha-bloquant s’ajoute à des médicaments qui peuvent abaisser la pression artérielle."),
    Q("q4", "Pouvez-vous uriner actuellement ? Avez-vous du sang dans les urines ou de la fièvre ?", "Le support ne le précise pas. Ce sont des points à vérifier avant le conseil.", true, "Une impossibilité d’uriner ou des signes infectieux imposent une orientation rapide.")
  ],
  hypothese: { attendu: "Symptômes urinaires compatibles avec le cas d’HBP du cours. Sécuriser la mise en route de l’alpha-bloquant chez un patient sous antihypertenseurs.", mecanisme: ["La silodosine relâche le muscle lisse prostatique et du col vésical.", "Le dutastéride agit plus lentement en inhibant la 5-alpha-réductase."] },
  options: [
    O("a", "Vérifier la clairance et la tolérance orthostatique, expliquer la prise de silodosine au repas et le délai d’action du dutastéride.", true, "La silodosine se prend avec un repas. Si la clairance est de 30 à moins de 50 mL/min, la dose initiale du RCP est de 4 mg/j."),
    O("b", "Valider automatiquement 8 mg sur la seule créatinine à 80 µmol/L.", false, "La créatinine est à interpréter avec la clairance."),
    O("c", "Arrêter le dutastéride si aucune amélioration après quelques jours.", false, "Le bénéfice du dutastéride s’évalue à plus long terme.")
  ],
  statut: "partiel", note: noteExerciceTransmis, sources: ["supportHbp26", "rcpUrorecEd"],
  synthese: ["**Silodosine** : vérifier les vertiges au lever et la fonction rénale, prendre au repas.", "**Dutastéride** : effet progressif sur plusieurs mois.", "**Impossibilité d’uriner** : orientation urgente."],
  drugs: [], notion: "pec-hbp"
},
{
  id: "c44", titre: "Trouble bipolaire · somnolence et traitements associés", domaines: ["psy", "endocrino"], niveau: 2, type: "Prise en charge",
  resume: "Cas Boulin · deux antipsychotiques, oxazépam et risque de chute",
  demande: "Plusieurs traitements figurent sur ma dernière ordonnance. Comment vérifier que j’ai bien compris ce que je dois prendre ?",
  patient: "Homme de 68 ans, hospitalisé pour troubles du comportement. Diabète traité par insuline, HTA et symptômes mictionnels.",
  questions: [
    Q("q1", "Quels médicaments du soir sont notés sur l’ordonnance ?", "Rispéridone 1 mg et quétiapine LP 400 mg, deux comprimés le soir.", true, "Vérifier la stratégie prévue et la durée de l’éventuel chevauchement."),
    Q("q2", "Quels médicaments prenez-vous en plus si besoin ?", "Oxazépam si agitation ou anxiété. La fréquence réelle des prises est à confirmer.", true, "Chercher un cumul sédatif au-delà du traitement programmé."),
    Q("q3", "Avez-vous des vertiges au lever, une somnolence ou des chutes ?", "Le dossier décrit un contact visuel fluctuant pendant l’entretien. Les vertiges et les chutes ne sont pas documentés.", true, "Vérifier la tolérance et les médicaments susceptibles de contribuer."),
    Q("q4", "Quels médicaments prenez-vous pour les symptômes urinaires et la tension ?", "Alfuzosine LP, amlodipine et irbésartan.", true, "Le risque orthostatique doit s’apprécier sur l’ensemble de la prescription.")
  ],
  hypothese: { attendu: "Réconciliation et clarification de la stratégie antipsychotique. Vigilance sur sédation, hypotension orthostatique et risque de chute.", mecanisme: ["La quétiapine peut donner somnolence et hypotension orthostatique.", "L’oxazépam peut majorer la sédation, tandis que l’alfuzosine et les antihypertenseurs peuvent contribuer à une baisse de tension."] },
  options: [
    O("a", "Faire préciser par l’équipe le rôle et la durée de chaque antipsychotique, vérifier les prises d’oxazépam et organiser la surveillance.", true, "Le schéma doit être réconcilié avant de conseiller au patient une modification."),
    O("b", "Arrêter la quétiapine dès ce soir sur la seule lecture de la dose.", false, "La dose et le contexte justifient une vérification clinique, pas un arrêt autonome."),
    O("c", "Conseiller de prendre systématiquement l’oxazépam au coucher.", false, "Il est prescrit si besoin. Systématiser la prise accroît le risque sédatif.")
  ],
  statut: "partiel", note: noteExerciceTransmis, sources: ["supportBipolaire26", "rcpQuetiapineEd"],
  synthese: ["Identifier **traitement de fond**, **relais éventuel** et **prises si besoin**.", "Rechercher **somnolence**, **vertiges au lever** et **chutes**.", "Vérifier que le patient possède aussi un plan d’administration clair de ses insulines."],
  drugs: ["insuline-glargine", "insuline-asparte"], notion: "pec-bipolaire"
},
{
  id: "c45", titre: "Anémie · ferritine à 91 et saturation à 15 %", domaines: ["hemato", "onco"], niveau: 2, type: "Prise en charge",
  resume: "Cas du cours · interpréter un bilan discordant chez une patiente anticoagulée",
  demande: "Mon hémoglobine reste basse. Qu’est-ce que les autres résultats apportent ?",
  patient: "Patiente de plus de 75 ans, suivie après un cancer et sous apixaban.",
  questions: [
    Q("q1", "Quelle est l’évolution de l’hémoglobine et du VGM ?", "Hb 10,5 puis 10,6 g/dL. VGM 102,7 puis 95,6 fL.", true, "Une variation du VGM n’explique pas à elle seule une anémie persistante."),
    Q("q2", "Quels résultats renseignent la disponibilité du fer ?", "Ferritine 91 µg/L et coefficient de saturation de la transferrine à 15 %.", true, "Interpréter conjointement ferritine, saturation et contexte inflammatoire."),
    Q("q3", "Quelles autres données biologiques avez-vous ?", "Créatinine 70 µmol/L avec DFG rapporté à 73 mL/min. B12 353 pg/mL et folates 19,6 ng/mL au contrôle.", true, "Le bilan oriente l’enquête étiologique. Il doit être lu dans son contexte."),
    Q("q4", "Avez-vous des saignements, des selles noires, une dyspnée nouvelle ou un malaise ?", "La dyspnée d’effort est décrite comme ancienne et stable. Les signes de saignement doivent être recherchés.", true, "Prioriser la tolérance et le risque hémorragique sous anticoagulant.")
  ],
  hypothese: { attendu: "Anémie persistante avec disponibilité du fer diminuée. Préciser le mécanisme et rechercher une cause, notamment hémorragique selon l’interrogatoire.", mecanisme: ["Une saturation basse indique que peu de fer est disponible pour l’érythropoïèse.", "La ferritine peut être influencée par l’inflammation. On ne déduit pas le mécanisme de ces deux valeurs seules."] },
  options: [
    O("a", "Interpréter ferritine et saturation ensemble, rechercher des signes de saignement ou de mauvaise tolérance et transmettre au médecin.", true, "Le bilan mérite une évaluation étiologique, tenant compte du contexte oncologique et de l’anticoagulant."),
    O("b", "Écarter une limitation du fer puisque la ferritine n’est pas effondrée.", false, "La saturation à 15 % justifie une interprétation conjointe."),
    O("c", "Attribuer l’anémie à l’apixaban et l’arrêter d’emblée.", false, "Une cause hémorragique doit être recherchée et l’anticoagulation réévaluée par le médecin.")
  ],
  statut: "partiel", note: noteExerciceTransmis, sources: ["supportAnemie26", "hasFerEd", "eliquis"],
  synthese: ["Lire l’**Hb et son évolution**, puis le **VGM** et le **bilan martial**.", "Rechercher **saignements et mauvaise tolérance** chez la personne anticoagulée.", "Une saturation basse peut coexister avec une ferritine dans l’intervalle du laboratoire."],
  drugs: ["apixaban"], notion: "pec-anemie"
},
{
  id: "c46", titre: "Mucoviscidose · organiser les traitements du matin", domaines: ["pneumo"], niveau: 2, type: "Prise en charge",
  resume: "Cas Cransac · repas, enzymes pancréatiques et traitements inhalés",
  demande: "J’ai plusieurs traitements au petit-déjeuner et des inhalations. Comment puis-je m’organiser ?",
  patient: "Adulte atteinte de mucoviscidose avec insuffisance pancréatique et colonisation respiratoire chronique.",
  questions: [
    Q("q1", "Quels sont les deux médicaments liés à l’alimentation ?", "Ivacaftor et pancréatine. Le support place l’ivacaftor à 8 h et à 20 h.", true, "Associer chaque médicament à la bonne modalité alimentaire."),
    Q("q2", "Quels traitements inhalés avez-vous ?", "Dornase alfa, colistiméthate en poudre à inhaler et traitements bronchodilatateurs, notamment selon le plan du centre.", true, "Le plan coordonne désencombrement et inhalations."),
    Q("q3", "Avez-vous un ordre d’administration écrit du centre ?", "À vérifier avec la patiente. Le cas de cours propose de raisonner le plan de prise.", true, "L’ordre dépend du plan personnalisé et de la technique d’inhalation."),
    Q("q4", "Avez-vous eu un changement récent dans vos antibiotiques ?", "L’azithromycine a été arrêtée dans le dossier. Vérifier tout nouveau traitement avec le centre.", true, "Un nouvel anti-infectieux peut imposer de vérifier les interactions avec l’ivacaftor.")
  ],
  hypothese: { attendu: "Entretien d’organisation des prises et de vérification des techniques, en lien avec le centre de mucoviscidose.", mecanisme: ["Les repas ou collations contenant des graisses améliorent l’exposition à l’ivacaftor.", "Les enzymes pancréatiques accompagnent les repas et collations selon la prescription."] },
  options: [
    O("a", "Construire le plan autour des repas, vérifier les enzymes et reprendre la séquence des inhalations validée par le centre.", true, "Le patient doit pouvoir reformuler ce qu’il fait les jours ordinaires et en cas de changement d’horaire."),
    O("b", "Déplacer l’ivacaftor à jeun et regrouper les enzymes une seule fois par jour.", false, "Ces médicaments ont des modalités de prise liées aux repas."),
    O("c", "Avaler la gélule de colistiméthate pour simplifier le traitement.", false, "Cette présentation est destinée à l’inhalation avec le dispositif prévu.")
  ],
  statut: "partiel", note: noteExerciceTransmis, sources: ["supportMuco26", "rcpKalydecoEd"],
  synthese: ["**Ivacaftor** : repas ou collation contenant des graisses, selon les horaires prescrits.", "**Pancréatine** : avec les repas et collations concernés.", "**Inhalations** : faire montrer la technique et confirmer la séquence avec le centre."],
  drugs: ["ivacaftor"], notion: "pec-muco"
}
);

CARDS.push(
  { id: "reflexe-ordo-7c-arret", miniOrdo: true, notion: "insuline", drug: "insuline-glargine",
    recto: "Ordo 7c. Glargine 28 unités le soir. Gliclazide LM 30 mg : « à stopper ». Que vérifies-tu à la délivrance ?",
    cle: "**Ne pas délivrer le gliclazide**. Faire reformuler l’arrêt et vérifier le plan de prise réel.",
    points: [["À repérer", "L’arrêt est explicite. Poursuivre le gliclazide avec l’insuline accroîtrait le risque d’hypoglycémie."]], sources: ["support7c", "hasInsuline"] },
  { id: "reflexe-ordo-ed1-enfant", miniOrdo: true, notion: "dose-calcul", drug: "paracetamol",
    recto: "ED 1. Enfant de 7 ans, poids absent. Paracétamol 1 g matin, midi et soir si douleur. Quel réflexe avant délivrance ?",
    cle: "**Demander le poids, les doses déjà reçues et clarifier la posologie.** La présentation 1 g est réservée à partir de 50 kg.",
    points: [["À repérer", "En pédiatrie, contrôler la présentation avant de calculer la dose et le cumul quotidien."]], sources: ["supportEd126", "rcpDoliprane1gEd"] },
  { id: "reflexe-ordo-ed2-triptans", miniOrdo: true, notion: "migraine",
    recto: "ED 2. Sumatriptan nasal et élétriptan sur la même prescription. Quel est le point à régler avant délivrance ?",
    cle: "**Faire préciser lequel utiliser et si l’un remplace l’autre.** L’administration concomitante est contre-indiquée.",
    points: [["Au comptoir", "Obtenir des consignes de crise claires. Demander combien de jours par mois le patient prend un traitement de crise."]], sources: ["supportEd226", "rcpRelpaxEd"] },
  { id: "reflexe-pec-hbp-urorec", miniOrdo: true, notion: "pec-hbp",
    recto: "Cas HBP. Silodosine 8 mg chez un homme de 77 ans déjà sous plusieurs antihypertenseurs. Quelles vérifications sont prioritaires ?",
    cle: "**Clairance rénale et tolérance orthostatique.** Demander les vertiges au lever et les chutes.",
    points: [["Conseil", "Prendre la silodosine au repas. Le RCP prévoit une dose initiale de 4 mg/j si la clairance est de 30 à moins de 50 mL/min."]], sources: ["supportHbp26", "rcpUrorecEd"] },
  { id: "reflexe-pec-bipolaire-relais", miniOrdo: true, notion: "pec-bipolaire",
    recto: "Cas trouble bipolaire. Quétiapine LP et rispéridone le soir, oxazépam si besoin. Que clarifies-tu et que demandes-tu au patient ?",
    cle: "**Vérifier le plan pour les deux antipsychotiques**, dont la durée d’un éventuel relais. Rechercher la fréquence de l’oxazépam, la somnolence et les chutes.",
    points: [["À repérer", "L’addition de traitements sédatifs rend l’entretien sur les prises réelles indispensable."]], sources: ["supportBipolaire26", "rcpQuetiapineEd"] },
  { id: "reflexe-pec-anemie-bilan", miniOrdo: true, notion: "pec-anemie",
    recto: "Cas anémies. Hb 10,6 g/dL, ferritine 91 µg/L et saturation de la transferrine à 15 %. La patiente prend de l’apixaban. Quel détail change ton interrogatoire ?",
    cle: "**Rechercher des saignements ou une mauvaise tolérance et transmettre au médecin.** Une ferritine non effondrée peut coexister avec une faible disponibilité du fer.",
    points: [["À vérifier", "Évolution de l’hémoglobine, dyspnée nouvelle, selles noires, autres saignements et contexte inflammatoire."]], sources: ["supportAnemie26", "hasFerEd"] },
  { id: "reflexe-pec-muco-alimentation", miniOrdo: true, notion: "pec-muco",
    recto: "Cas mucoviscidose. Kalydeco matin et soir et Créon autour des repas. Comment places-tu ces médicaments sur le plan de prise ?",
    cle: "**Ivacaftor avec un repas ou une collation contenant des graisses.** Pancréatine avec les repas et collations selon la prescription.",
    points: [["Entretien", "Faire reformuler le plan et vérifier comment la patiente s’organise si ses horaires de repas changent."]], sources: ["supportMuco26", "rcpKalydecoEd"] }
);
