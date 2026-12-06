/* Cours PH5 : parcours d’apprentissage, cas de comptoir, et produits vérifiés. */
Object.assign(SRC, {
  chalumeau26: { label: "S. Delemasure-Chalumeau · Conseils pharmaceutiques sur la ménopause · PH5, 25/11 et 02/12/2026", url: "" },
  ameliMeno: { label: "Assurance Maladie · Traitements et conseils à la ménopause", url: "https://www.ameli.fr/assure/sante/themes/menopause/traitement" },
  ameliSaignement: { label: "Assurance Maladie · Saignements gynécologiques anormaux", url: "https://www.ameli.fr/assure/sante/themes/saignements-gynecologiques-anormaux/saignements-entre-les-regles-ou-regles-tres-abondantes-longues-le-bilan" },
  ameliCystiteOff: { label: "Assurance Maladie · Cystite à l’officine", url: "https://www.ameli.fr/assure/sante/themes/cystite/cystite-pharmacie-depistage-antibiotique" },
  ameliCystiteUrg: { label: "Assurance Maladie · Cystite, signes d’alerte", url: "https://www.ameli.fr/assure/sante/themes/cystite/que-faire-cystite" },
  ameliOeilRouge: { label: "Assurance Maladie · Œil rouge", url: "https://www.ameli.fr/assure/sante/themes/oeil-rouge/que-faire-quand-consulter" },
  ameliTns: { label: "Assurance Maladie · Substituts nicotiniques", url: "https://www.ameli.fr/assure/remboursements/rembourse/medicaments-vaccins-dispositifs-medicaux/prise-charge-substituts-nicotiniques" },
  ameliEntorse: { label: "Assurance Maladie · Entorse et évaluation", url: "https://www.ameli.fr/assure/sante/themes/entorse-cheville/consultation-traitement" },
  ameliFatigue: { label: "Assurance Maladie · Fatigue, quand consulter", url: "https://www.ameli.fr/assure/sante/themes/asthenie-fatigue/consultation-medicale-traitement" },
  ameliMycose: { label: "Assurance Maladie · Mycose cutanée", url: "https://www.ameli.fr/assure/sante/themes/mycose-cutanee-peau/bons-reflexes-que-faire" },
  ameliThorax: { label: "Assurance Maladie · Douleur thoracique et urgence", url: "https://www.ameli.fr/assure/sante/themes/douleur-thoracique/reconnaitre-agit-urgence" },
  pasteurVoyage: { label: "Institut Pasteur · Conseils aux voyageurs", url: "https://www.pasteur.fr/fr/votre-sante/un-centre-medical-votre-service/conseils-sante-aux-voyageurs-avant-pendant-et-apres-le-sejour" },
  ameliSono: { label: "Assurance Maladie · Somnolence dans la journée", url: "https://www.ameli.fr/assure/sante/themes/somnolence-diurne/que-faire-quand-consulter" },
  hasDt2Off: { label: "HAS · Stratégie thérapeutique du diabète de type 2", url: "https://www.has-sante.fr/upload/docs/application/pdf/2024-06/strategie_therapeutique_du_patient_vivant_avec_un_diabete_de_type_2_-_fiche_de_synthese.pdf" },
  fabricantReplens: { label: "Replens · Mode d’emploi et photo de la boîte", url: "https://www.replens.eu/fr/replens-lhydratant-vaginal-longue-duree/" },
  fabricantMucogyne: { label: "Saforelle · Mucogyne, notice et présentation", url: "https://fr.saforelle.com/products/mucogyne-gel-hydratant-intime-dm" },
  fabricantSaforelle: { label: "Saforelle · Mode d’emploi du lubrifiant", url: "https://fr.saforelle.com/products/lubrifiant-intime-confort-plaisir" },
  noticeVeozaFr: { label: "RCP européen · Veoza 45 mg", url: "https://ec.europa.eu/health/documents/community-register/2026/20260212168626/anx_168626_fr.pdf" },
  fagnoniAsthme26: { label: "P. Fagnoni · Asthme, bases pharmaco-thérapeutiques, traitement et suivi · 2025–2026", url: "" },
  fagnoniHTA26: { label: "P. Fagnoni · Hypertension artérielle · 2025–2026", url: "" },
  fagnoniDiabete26: { label: "P. Fagnoni · Diabète de type 1 et 2 · 2025–2026", url: "" },
  fagnoniOnco26: { label: "P. Fagnoni · Toxicités des traitements anticancéreux · 2025–2026", url: "" },
  fagnoniRespi26: { label: "P. Fagnoni · Bronchite et pneumonie, BPCO dans le ronéo · 2025–2026", url: "" },
  fagnoniOsteite26: { label: "P. Fagnoni · Infections ostéo-articulaires · 2025–2026", url: "" },
  fagnoniED26: { label: "P. Fagnoni · ED Dispensation 2 et ronéos fusionnés · 2026", url: "" }
});

DATA.PRODUITS_COMPTOIR = {
  replens: {
    nom: "Replens Hydratation vaginale", type: "Hydratant vaginal non hormonal · application régulière",
    usage: "Pour une sécheresse qui gêne aussi au quotidien.",
    posologie: "Une application intravaginale tous les trois jours. Suivre la technique de la notice du conditionnement choisi.",
    source: "fabricantReplens",
    image: "https://www.replens.eu/fr/wp-content/themes/wp-adveris/images/packshot.png"
  },
  mucogyne: {
    nom: "Saforelle Mucogyne Gel Intime", type: "Gel hydratant non hormonal · acide hyaluronique",
    usage: "Autre option pour une sécheresse vulvo-vaginale persistante sans signe d’alerte.",
    posologie: "Par voie vaginale, une application 2 à 3 fois par semaine. Maximum cinq semaines pour le tube, quatre semaines pour les unidoses. Si renouvellement selon la notice, respecter au moins une semaine d’intervalle.",
    source: "fabricantMucogyne"
  },
  saforelle: {
    nom: "Saforelle Lubrifiant Intime Confort & Plaisir", type: "Lubrifiant · gêne pendant les rapports",
    usage: "Pour limiter le frottement au moment du rapport.",
    posologie: "Appliquer la quantité nécessaire à l’entrée du vagin et sur la muqueuse externe, avant ou pendant le rapport.",
    source: "fabricantSaforelle"
  },
  veoza: {
    nom: "Veoza 45 mg · fézolinétant", type: "Médicament sur ordonnance · repère de dispensation",
    usage: "Indiqué dans les symptômes vasomoteurs modérés à sévères associés à la ménopause. Le suivi hépatique relève du prescripteur.",
    posologie: "Selon le RCP, 45 mg une fois par jour. Vérifier le bilan hépatique avant traitement et le suivi mensuel pendant les trois premiers mois. Vérifier les inhibiteurs modérés ou puissants du CYP1A2 et orienter sans délai si des symptômes évocateurs d’une atteinte hépatique apparaissent.",
    source: "noticeVeozaFr"
  }
};

DATA.COURS_COMPTOIR = {
  menopause: {
    title: "Conseils pharmaceutiques sur la ménopause", source: SRC.chalumeau26.label,
    sections: [
      { title: "Repérer la périménopause et la ménopause · diapos 4–13", items: [
        "Reconstituer la chronologie des règles, les symptômes et le retentissement. Après douze mois d’aménorrhée sans autre cause, l’apparition d’un saignement appelle une évaluation médicale.",
        "Conseils transversaux : activité physique, sommeil régulier, arrêt du tabac et alimentation équilibrée. En consultation, faire le point sur les risques osseux et cardiovasculaires selon les antécédents."
      ] },
      { title: "Bouffées de chaleur · diapos 14–40", items: [
        "Demander fréquence, durée, sueurs nocturnes, qualité du sommeil, déclencheurs et traitements. Essayer de rafraîchir la chambre, de superposer des couches faciles à enlever et de réduire les déclencheurs repérés.",
        "En cas de symptômes gênants ou atypiques, orienter pour évaluation et choix du traitement. Le THM se discute avec le prescripteur en fonction du bénéfice, du risque et des antécédents. Les compléments et phytoestrogènes du cours exigent une vérification des interactions, du terrain et du niveau de preuve."
      ], produits: ["veoza"] },
      { title: "Sécheresse vulvo-vaginale · diapos 41–49", items: [
        "Demander si la gêne est présente au quotidien ou seulement lors des rapports. Rechercher pertes inhabituelles, saignement, douleur pelvienne, signes urinaires et antécédents.",
        "Sécheresse régulière : proposer un hydratant vaginal sans hormone. Gêne ponctuelle lors des rapports : proposer un lubrifiant. Des symptômes persistants, un saignement ou une douleur inexpliquée justifient un avis médical. Le traitement œstrogénique local se discute avec le prescripteur."
      ], produits: ["replens", "mucogyne", "saforelle"] },
      { title: "Cystite, fuites et périnée · diapos 50–65", items: [
        "Devant des brûlures urinaires, demander fièvre, douleur lombaire, grossesse possible, durée et récidives. En France, chez une femme de 16 à 65 ans et selon les autres critères d’éligibilité, l’officine peut proposer le parcours de dépistage. Fièvre, frissons ou douleur du flanc imposent une orientation rapide.",
        "Différencier fuite à la toux ou à l’effort, urgence mictionnelle et forme mixte. Expliquer le rôle de l’évaluation et de la rééducation périnéale. Une protection peut dépanner pendant le bilan."
      ] },
      { title: "Humeur et sommeil · diapos 66–87", items: [
        "Identifier l’ancienneté, le retentissement, le lien avec les sueurs nocturnes, les autres causes possibles et les traitements déjà utilisés. Rechercher les interactions avant de conseiller un produit du sommeil ou de l’humeur, en particulier le millepertuis.",
        "Tenir des horaires réguliers et agir sur les facteurs déclenchants. Des symptômes persistants, des pauses respiratoires nocturnes ou une somnolence diurne importante méritent une évaluation."
      ] }
    ],
    references: ["chalumeau26", "ameliMeno", "ameliSaignement", "ameliCystiteOff"]
  },
  "asthme-fagnoni": {
    title: "Asthme — Bases pharmaco-thérapeutiques, traitement & suivi", source: SRC.fagnoniAsthme26.label,
    sections: [
      { title: "Évaluer le contrôle", items: ["Demander gêne diurne et nocturne, limitation de l’activité, fréquence du traitement de secours et exacerbations. Vérifier observance et technique avant de conclure à l’inefficacité.", "Faire expliquer le plan d’action. Une gêne respiratoire importante ou un secours inefficace exige une évaluation urgente."] },
      { title: "Distinguer fond, secours et dispositif", items: ["Identifier la présence d’un corticoïde inhalé et le rôle de chaque inhalateur selon le plan prescrit. L’association utilisée en traitement de fond et de secours dépend du produit et de la prescription.", "Demander une démonstration ; adapter les gestes au dispositif. Après le corticoïde inhalé, expliquer le rinçage de la bouche."] }
    ], references: ["fagnoniAsthme26", "fagnoniED26"]
  },
  "hta-fagnoni": {
    title: "Hypertension artérielle", source: SRC.fagnoniHTA26.label,
    sections: [
      { title: "Mesurer correctement", items: ["Vérifier la validation de l’appareil, la taille du brassard, la position assise, le repos et le bras soutenu. Le carnet d’automesures sert au suivi avec le prescripteur."] },
      { title: "Distinguer manque de contrôle et mauvaise tolérance", items: ["Reconstituer les prises réelles, les oublis, les vertiges et les changements récents. Vérifier notamment AINS et médicaments susceptibles de modifier la pression artérielle. Ne pas modifier le traitement sur une valeur isolée.", "Reconnaître les enjeux de surveillance selon la classe : fonction rénale et kaliémie, hypotension orthostatique ou œdèmes."] }
    ], references: ["fagnoniHTA26", "fagnoniED26"]
  },
  "diabete-fagnoni": {
    title: "Diabète sucré de type 1 & 2 — Sémio-pathologie, traitements, stratégies de prise en charge", source: SRC.fagnoniDiabete26.label,
    sections: [
      { title: "Identifier le traitement réel", items: ["Distinguer insuline basale, prandiale ou mélange ; vérifier la concentration, le dispositif et les unités. En type 2, identifier le rôle de chaque classe, la fonction rénale, le risque d’hypoglycémie et les comorbidités.", "Lors d’un renouvellement, comparer ligne par ligne les médicaments poursuivis, arrêtés ou remplacés. Vérifier le matériel et le plan de surveillance."] },
      { title: "Préparer les situations à risque", items: ["Faire reformuler la conduite prévue en cas d’hypoglycémie et vérifier qu’elle est connue de l’entourage si pertinent. Adapter avec l’équipe le plan de prise lors d’une maladie intercurrente.", "Inspecter régulièrement les pieds et faire évaluer rapidement toute plaie. Revoir les mesures hygiéno-diététiques et le suivi avec l’équipe."] }
    ], references: ["fagnoniDiabete26", "hasDt2Off", "fagnoniED26"]
  },
  "bpco-fagnoni": {
    title: "Bronchite / Pneumonie", source: SRC.fagnoniRespi26.label,
    sections: [
      { title: "Interroger la dyspnée et la toux", items: ["Comparer à l’état habituel. Rechercher fièvre, fréquence, modification des expectorations et retentissement respiratoire. Une bronchite aiguë simple et une aggravation de BPCO ne relèvent pas de la même décision.", "Une dyspnée qui s’aggrave, une altération de l’état général ou une pneumonie suspectée nécessitent une évaluation médicale."] },
      { title: "Sécuriser le traitement inhalé", items: ["Identifier fond et secours, vérifier le geste et la capacité à utiliser le dispositif. Réaborder le tabac, l’activité adaptée et le suivi. En cas d’aggravation, utiliser le plan prescrit et demander un avis."] }
    ], references: ["fagnoniRespi26", "fagnoniED26"]
  },
  "iatrogenie-onco": {
    title: "Prise en charge de l’iatropathologie des traitements anti-cancéreux", source: SRC.fagnoniOnco26.label,
    sections: [
      { title: "Questionner en fonction du cycle", items: ["Identifier le traitement, la dernière prise ou cure, le protocole et les consignes de l’équipe. Demander température, saignement, alimentation, hydratation et fréquence des symptômes."] },
      { title: "Prévenir et orienter", items: ["Distinguer nausées précoces et retardées, mucite, diarrhée et constipation. Vérifier l’antiémétique prescrit et sa compatibilité avec les autres traitements.", "Une fièvre sous chimiothérapie ou des troubles digestifs avec impossibilité de boire doivent être signalés rapidement selon les consignes de l’oncologie."] }
    ], references: ["fagnoniOnco26", "fagnoniED26"]
  },
  "osteite-fagnoni": {
    title: "Infections ostéo-articulaires", source: SRC.fagnoniOsteite26.label,
    sections: [
      { title: "Reconnaître le contexte", items: ["Différencier atteinte de l’os, de l’articulation et du matériel. Rechercher chirurgie récente, prothèse, pied diabétique, fièvre, évolution locale et diminution de la fonction.", "Un tableau évocateur sur prothèse ou avec une plaie du pied diabétique appelle un avis médical. Pour un traitement déjà prescrit, vérifier la formulation, la durée et les consignes de suivi spécialisées."] }
    ], references: ["fagnoniOsteite26", "fagnoniED26"]
  }
};

function casCours(id, chapitre, domaines, titre, demande, patient, entretien, decision, distracteurs, sources, produits = []) {
  const cours = DATA.COURS_COMPTOIR[chapitre];
  const notion = "cours-" + chapitre;
  NOTIONS[notion] ??= cours?.title || {
    dermato: "Dermatologie au comptoir", ophtalmo: "Ophtalmologie et otologie", anxiete: "Anxiété, insomnie et fatigue",
    urgence: "Premiers soins et urgences", sevrage: "Sevrage tabagique", voyage: "Conseil aux voyageurs",
    sport: "Conseil au sportif", attelles: "Attelles et orthèses", commentaire: "Commentaire d’ordonnance"
  }[chapitre];
  const options = distracteurs.map(([texte, pourquoi]) => ({ texte, pourquoi, correct: false }));
  const position = [...id].reduce((total, lettre) => total + lettre.charCodeAt(0), 0) % (options.length + 1);
  options.splice(position, 0, { texte: decision[1], pourquoi: decision[2], correct: true });
  CAS.push({
    id, chapitre, titre, domaines, niveau: 2, type: "Comptoir", resume: "Cas d’entraînement · " + NOTIONS[notion],
    demande, patient,
    questions: entretien.map(([q, r, pourquoi], i) => Q("q" + (i + 1), q, r, true, pourquoi)),
    hypothese: { attendu: decision[0], mecanisme: [decision[2]] },
    options: options.map(({ texte, correct, pourquoi }, i) => O(String.fromCharCode(97 + i), texte, correct, pourquoi)),
    statut: "partiel", note: "Cas pédagogique construit à partir du cours. Les présentations et modes d’emploi sont précisés par produit.",
    synthese: [decision[2]], sources, produits, drugs: [], notion
  });
}

casCours("chalumeau-secheresse", "menopause", ["gyn"], "Une gêne intime qui dure",
  "Depuis quelques semaines je suis sèche et gênée, même en dehors des rapports. Qu’est-ce que je peux utiliser ?",
  "Femme de 55 ans, ménopausée, à recevoir dans un espace confidentiel.",
  [["Depuis quand, et uniquement au moment des rapports ?", "Depuis deux mois, aussi la journée.", "Distinguer hydratant régulier et lubrifiant ponctuel."],
   ["Avez-vous des saignements ou une douleur pelvienne ?", "Non.", "Rechercher un motif d’orientation."],
   ["Avez-vous des pertes inhabituelles, des brûlures urinaires ou de la fièvre ?", "Non.", "Vérifier si d’autres symptômes demandent un bilan."],
   ["Quel soin utilisez-vous et quel est votre suivi actuel ?", "Un savon parfumé, aucun soin vaginal ni traitement en cours.", "Repérer les irritants et proposer un produit adapté."]],
  ["Sécheresse vulvo-vaginale sans signe d’alerte dans ce cas", "Proposer un hydratant non hormonal, expliquer son application et convenir d’une réévaluation.",
   "Pour une gêne présente au quotidien, proposer par exemple Replens tous les trois jours ou suivre le schéma de Mucogyne. Simplifier la toilette intime et demander un avis si la gêne persiste."],
  [["Donner seulement un gel à utiliser avant les rapports.", "Le symptôme survient aussi en dehors des rapports."],
   ["Proposer d’emblée un antifongique.", "Aucun élément de l’entretien ne justifie ce choix."]],
  ["chalumeau26", "ameliMeno", "fabricantReplens", "fabricantMucogyne"], ["replens", "mucogyne"]);

casCours("chalumeau-rapports", "menopause", ["gyn"], "Une gêne uniquement lors des rapports",
  "Est-ce qu’il existe quelque chose à mettre au moment du rapport ?", "Femme de 52 ans, demande de conseil confidentiel.",
  [["À quel moment la gêne apparaît-elle ?", "Au début des rapports seulement, avec une sensation de frottement.", "Identifier un besoin ponctuel."],
   ["Y a-t-il saignement ou douleur profonde ?", "Non.", "Écarter les signes qui changeraient l’orientation."],
   ["Gêne, démangeaisons ou pertes en dehors des rapports ?", "Non.", "Préciser le profil de la gêne."],
   ["Utilisez-vous un préservatif ou un produit local ?", "Nous utilisons parfois un préservatif ; aucun gel actuellement.", "Vérifier la compatibilité dans la notice."]],
  ["Gêne liée au frottement pendant les rapports", "Proposer un lubrifiant compatible avec la situation et expliquer à quel moment l’utiliser.",
   "Le lubrifiant Saforelle s’applique en quantité nécessaire à l’entrée du vagin ou sur la muqueuse externe avant ou pendant le rapport. Vérifier la compatibilité sur l’emballage et orienter si les symptômes persistent."],
  [["Conseiller un antiseptique en toilette interne.", "Ce geste ne traite pas la sécheresse et peut accentuer l’irritation."],
   ["Conseiller de prendre un antifongique par voie orale.", "La situation ne correspond pas à un tableau infectieux."]],
  ["chalumeau26", "ameliMeno", "fabricantSaforelle"], ["saforelle"]);

casCours("chalumeau-saignement", "menopause", ["gyn"], "Je voudrais une crème pour une irritation",
  "Je pense que c’est seulement de la sécheresse, vous n’auriez pas un gel ?", "Femme de 61 ans.",
  [["Depuis combien de temps les règles se sont-elles arrêtées ?", "Depuis environ neuf ans.", "Un saignement nouveau après la ménopause doit être exploré."],
   ["Avez-vous remarqué du sang ?", "Deux traces rosées cette semaine.", "Même un saignement peu abondant modifie la conduite."],
   ["Avez-vous une douleur importante, un malaise ou un saignement abondant ?", "Non.", "Déterminer le degré d’urgence."],
   ["Prenez-vous un traitement hormonal ou anticoagulant ?", "Aucun.", "Transmettre le contexte lors de l’orientation."]],
  ["Saignement après la ménopause à faire évaluer", "Conseiller de prendre rapidement un rendez-vous médical pour explorer le saignement.",
   "Ne pas attribuer automatiquement le saignement à la sécheresse. En cas de saignement abondant ou de malaise, faire demander une aide médicale urgente."],
  [["Conseiller un hydratant seul et attendre un mois.", "Le saignement demande un bilan."],
   ["Rassurer parce que les traces sont légères.", "La faible quantité ne dispense pas de consulter."]],
  ["chalumeau26", "ameliSaignement"]);

casCours("chalumeau-cystite", "menopause", ["gyn", "uro"], "Des brûlures urinaires depuis hier",
  "On peut faire un test ici ? J’ai des brûlures quand j’urine.", "Femme de 57 ans.",
  [["Y a-t-il une fièvre, des frissons ou une douleur dans le dos ?", "38,5 °C avec des frissons et une douleur du côté droit.", "Rechercher une atteinte qui dépasse la cystite simple."],
   ["Depuis quand et comment les symptômes ont-ils évolué ?", "Brûlures depuis hier. La fièvre est apparue ce matin.", "Décrire l’évolution lors de l’orientation."],
   ["Avez-vous eu des cystites, un traitement récent ou une maladie rénale ?", "Pas d’épisode récent ni d’antibiotique.", "Préciser les facteurs liés au terrain."],
   ["Pouvez-vous boire normalement et vous sentez-vous mal ?", "Je peux boire, mais je suis très fatiguée.", "Vérifier l’état général."]],
  ["Suspicion d’infection urinaire haute", "Orienter pour un avis médical rapide le jour même.",
   "L’âge peut être compatible avec le parcours officinal de cystite simple, mais les signes généraux et la douleur du flanc en excluent cette situation."],
  [["Faire le test de cystite simple et attendre son résultat avant d’orienter.", "Le tableau comporte des signes d’alerte."],
   ["Conseiller seulement de la canneberge.", "Le complément ne remplace pas l’évaluation de cet épisode."]],
  ["chalumeau26", "ameliCystiteOff", "ameliCystiteUrg"]);

casCours("chalumeau-fuites", "menopause", ["gyn", "uro"], "Des fuites pendant mon cours de sport",
  "Je perds quelques gouttes quand je saute ou si je tousse.", "Femme de 58 ans, symptômes depuis plusieurs mois.",
  [["Quand la fuite survient-elle ?", "Quand je saute, tousse ou éternue.", "Repérer les circonstances déclenchantes."],
   ["Avez-vous une urgence irrépressible avant la fuite ?", "Non.", "Différencier fuite d’effort et urgenturie."],
   ["Y a-t-il du sang, une douleur ou une brûlure urinaire ?", "Non.", "Rechercher d’autres causes nécessitant un avis."],
   ["Quel est le retentissement sur vos activités ?", "J’ai arrêté le sport pour éviter les accidents.", "Proposer une réponse adaptée et un bilan."]],
  ["Fuites compatibles avec une incontinence d’effort", "Orienter vers un bilan et aborder la rééducation périnéale ; proposer une protection adaptée si besoin.",
   "Une protection peut aider en attendant. Expliquer que l’incontinence d’effort se distingue de l’urgenturie et que la rééducation mérite d’être discutée."],
  [["Conseiller un traitement de l’hyperactivité vésicale en autonomie.", "Le tableau évoque des fuites à l’effort et nécessite une évaluation."],
   ["Conseiller de boire le moins possible pour éviter les fuites.", "La restriction excessive est inadaptée."]],
  ["chalumeau26", "ameliMeno"]);

casCours("chalumeau-chaleur", "menopause", ["gyn"], "Je me réveille trempée la nuit",
  "Les bouffées me réveillent presque chaque nuit. Je voudrais quelque chose d’efficace.", "Femme de 54 ans, treize mois sans règles.",
  [["Combien d’épisodes et quel retentissement ?", "Plusieurs nuits par semaine ; je suis épuisée au travail.", "Évaluer la gêne qui motive une discussion médicale."],
   ["Y a-t-il des symptômes inhabituels ou des saignements ?", "Non.", "Chercher des signes qui changent l’orientation."],
   ["Qu’avez-vous déjà essayé et quels déclencheurs avez-vous repérés ?", "L’alcool le soir et une chambre chaude aggravent les épisodes.", "Proposer des mesures concrètes."],
   ["Quels sont vos antécédents et traitements en cours ?", "Antécédent personnel de thrombose, pas de traitement de la ménopause.", "Le terrain compte dans le choix d’un traitement."]],
  ["Bouffées de chaleur avec retentissement important", "Donner des conseils de refroidissement et orienter pour une discussion thérapeutique individualisée.",
   "La fréquence et les troubles du sommeil justifient un avis. Signaler l’antécédent de thrombose. Le fézolinétant est un exemple de traitement prescrit demandant un contrôle des interactions et un suivi hépatique."],
  [["Conseiller un œstrogène systémique en autonomie.", "Le choix relève d’une consultation tenant compte du terrain."],
   ["Recommander un mélange de compléments sans interroger le terrain.", "Les interactions, les antécédents et la qualité des preuves comptent."]],
  ["chalumeau26", "ameliMeno", "noticeVeozaFr"], ["veoza"]);

Object.assign(DOMAINES, { gyn: { label: "Gynécologie", icone: "cas" } });
Object.assign(SRC, { petitComptoir: { label: "Thomas Petit · cours de conseil à l’officine, fiches de cours Officina", url: "" } });

DATA.DIAPORAMAS_PETIT = {
  anxiete: { title: "Anxiété, insomnie & fatigue", pages: 46, reference: "diapos 39 et 45" },
  dermato: { title: "Dermatologie", pages: 129, reference: "diapos 42–46" },
  ophtalmo: { title: "Ophtalmologie – Otologie", pages: 94, reference: "diapos 6, 21–22 et 54" },
  urgence: { title: "Premiers soins & Urgences", pages: 132, reference: "diapos 63–65" },
  sport: { title: "Pathologies du sportif", pages: 46, reference: "diapos 20–29" },
  sevrage: { title: "Sevrage Tabagique", pages: 54, reference: "diapos 18–23 et 34–35" },
  voyage: { title: "Le voyageur", pages: 45, reference: "diapos 4–7" }
};
for (const [chapitre, diapo] of Object.entries(DATA.DIAPORAMAS_PETIT)) {
  SRC["petit-2026-" + chapitre] = { label: "Thomas Petit · " + diapo.title + " · " + diapo.reference, url: "" };
}
SRC.petitAttelles = { label: "Thomas Petit · Pathologies du sportif · diapos 19 et 27–29", url: "" };

const petitCas = [
  ["petit-ongle", "dermato", ["dermato"], "Un vernis pour mon ongle",
    "Mon ongle a changé de couleur. Est-ce que je peux mettre un vernis antifongique ?", "Homme de 62 ans.",
    [["Combien d’ongles sont atteints et jusqu’où ?", "Deux. L’un est atteint jusqu’à sa base.", "Vérifier l’étendue et l’atteinte proximale."],
     ["Avez-vous du diabète ou un problème de circulation ?", "Diabète avec diminution de la sensibilité des pieds.", "Le terrain modifie le seuil d’orientation."],
     ["Y a-t-il douleur, plaie ou rougeur à proximité ?", "Pas de plaie visible ni fièvre.", "Chercher des signes de complication."],
     ["Depuis quand et le diagnostic a-t-il été confirmé ?", "Depuis plusieurs mois, sans avis.", "Un ongle altéré n’est pas toujours mycosique."]],
    ["Atteinte de l’ongle à faire évaluer sur pied à risque", "Orienter pour confirmer le diagnostic et éviter les gestes traumatisants.",
     "Identifier la localisation, la base de l’ongle et le terrain. Éviter de conclure à une mycose sur le seul aspect."],
    [["Donner un vernis comme unique prise en charge.", "L’extension et le terrain nécessitent un avis."],
     ["Faire limer profondément la zone atteinte.", "Les gestes traumatisants sont à éviter sur un pied à risque."]], ["ameliMycose"]],
  ["petit-lentilles", "ophtalmo", ["ophtalmo"], "Un œil douloureux avec mes lentilles",
    "Mon œil est rouge depuis ce matin. Donnez-moi un collyre.", "Étudiante de 23 ans.",
    [["Portez-vous des lentilles et les avez-vous retirées ?", "Oui, lentilles souples encore en place.", "Le port de lentilles augmente l’importance d’un examen si la gêne persiste."],
     ["La vision a-t-elle changé ?", "Je vois plus flou du côté rouge.", "La baisse d’acuité est un signe d’alerte."],
     ["Avez-vous mal ou êtes-vous gênée par la lumière ?", "Mal et la lumière me gêne.", "Distinguer irritation bénigne et situation urgente."],
     ["Y a-t-il eu un choc ou un produit dans l’œil ?", "Non.", "Écarter un mécanisme imposant des gestes immédiats spécifiques."]],
    ["Œil rouge douloureux avec baisse d’acuité chez une porteuse de lentilles", "Retirer les lentilles et orienter vers un avis ophtalmologique urgent.",
     "Une baisse d’acuité avec douleur ou photophobie nécessite une évaluation urgente. Aucun collyre de conseil ne suffit dans ce tableau."],
    [["Conseiller un collyre antiallergique et attendre.", "L’alerte visuelle et la douleur modifient la conduite."],
     ["Réutiliser un collyre corticoïde restant à domicile.", "Un tel traitement ne se reprend pas sans évaluation."]], ["ameliOeilRouge"]],
  ["petit-sommeil", "anxiete", ["psy"], "De quoi dormir sans être assommé ?",
    "Je dors huit heures mais je suis épuisé. Vous avez un somnifère léger ?", "Homme de 49 ans.",
    [["Que se passe-t-il la nuit ?", "Je ronfle et on me dit que je m’arrête parfois de respirer.", "Repérer des signes d’apnées."],
     ["Êtes-vous somnolent pendant la journée ?", "Oui, y compris au volant.", "Évaluer le danger immédiat."],
     ["Depuis quand et à quelle fréquence ?", "Quasiment chaque jour depuis plusieurs mois.", "La persistance motive un avis."],
     ["Prenez-vous alcool ou produits sédatifs ?", "Deux verres le soir et parfois un produit de sommeil.", "Les prises orientent le conseil."]],
    ["Somnolence diurne avec symptômes compatibles avec un trouble respiratoire du sommeil", "Orienter vers un médecin et conseiller d’éviter la conduite en cas de somnolence.",
     "Rechercher la cause d’un sommeil non réparateur. Éviter le conseil d’un sédatif qui pourrait aggraver la somnolence."],
    [["Donner de la doxylamine et réévaluer dans trois semaines.", "Le risque au volant et les pauses respiratoires priment."],
     ["Conseiller un stimulant pour continuer à conduire.", "Cela ne rend pas la conduite sûre."]], ["ameliFatigue"]],
  ["petit-thorax", "urgence", ["cardio"], "Une brûlure derrière la poitrine",
    "J’ai sûrement mal digéré. Je voudrais un antiacide.", "Homme de 59 ans, visiblement pâle.",
    [["Depuis quand, et comment décrivez-vous la douleur ?", "Depuis vingt minutes, comme un poids.", "Caractériser la douleur et sa durée."],
     ["La douleur se propage-t-elle ?", "J’ai mal jusque dans la mâchoire.", "Rechercher une irradiation."],
     ["Avez-vous sueurs, essoufflement ou malaise ?", "Je transpire et je me sens faible.", "Les signes associés renforcent l’urgence."],
     ["Quels antécédents ou traitements faut-il transmettre ?", "Diabète traité et hypertension.", "Préparer les informations pour le SAMU."]],
    ["Douleur thoracique avec signes d’alerte", "Appeler le 15 ou le 112 immédiatement et suivre les consignes du régulateur.",
     "Garder la personne au repos et ne pas la laisser repartir seule. Une demande d’antiacide peut masquer une urgence cardiovasculaire."],
    [["Donner un antiacide puis attendre à domicile.", "L’irradiation et le malaise demandent une réponse urgente."],
     ["Faire repartir le patient en voiture.", "Le patient doit être pris en charge selon la régulation des secours."]], ["ameliThorax"]],
  ["petit-tabac-envies", "sevrage", ["tabac"], "Ça va jusqu’à la pause de 16 heures",
    "Je ne fume presque plus, mais à la pause j’ai une envie très forte.", "Femme de 40 ans, première semaine d’arrêt.",
    [["Quel substitut utilisez-vous et comment ?", "Un patch chaque matin, correctement appliqué.", "Évaluer le traitement de fond."],
     ["Les envies durent-elles toute la journée ?", "Non, elles surviennent à la pause et après le café.", "Identifier les pics de manque."],
     ["Avez-vous nausées, palpitations ou maux de tête ?", "Non.", "Chercher mauvaise tolérance et signes de surdosage."],
     ["Quel soutien vous aide actuellement ?", "Je marche avec une collègue, mais je n’ai pas de suivi.", "Prévoir une aide et une réévaluation."]],
    ["Envies ponctuelles sous substitution de fond", "Revoir le dosage et la technique ; discuter d’une forme orale rapide en complément du patch.",
     "La forme rapide peut couvrir les pics d’envie. Choisir la présentation et expliquer sa technique après avoir réévalué la dépendance."],
    [["Arrêter le patch sans réévaluation.", "Il peut couvrir le manque de fond."],
     ["Ajouter plusieurs patchs au hasard.", "L’ajustement doit s’appuyer sur les symptômes et les doses déjà reçues."]], ["ameliTns"]],
  ["petit-diarrhee-voyage", "voyage", ["voyage"], "Une trousse pour un trek",
    "Je pars en trek. Si j’ai la diarrhée sur place, qu’est-ce que j’emporte ?", "Adulte en bonne santé, secteur éloigné des soins.",
    [["Quelle destination et quel accès aux soins ?", "Plusieurs jours de randonnée loin d’un cabinet.", "Adapter la préparation au voyage."],
     ["Avez-vous une maladie, un traitement ou un antécédent récent ?", "Non.", "Vérifier les contraintes individuelles."],
     ["Disposez-vous d’un moyen sûr de préparer une boisson ?", "Je peux emporter de l’eau potable et traiter l’eau si besoin.", "La réhydratation nécessite une eau sûre."],
     ["Quels symptômes vous feraient demander de l’aide ?", "Je ne sais pas distinguer une diarrhée banale d’une situation urgente.", "Expliquer les signes d’alerte."]],
    ["Préparation avant le départ et repérage des signes d’alerte", "Prévoir de quoi se réhydrater, rappeler les mesures alimentaires et donner des critères de recours aux soins.",
     "En voyage, prioriser la réhydratation. Fièvre, sang dans les selles, impossibilité de boire ou signes de déshydratation doivent faire demander un avis médical."],
    [["Conseiller de prendre un antibiotique tous les jours du séjour.", "La prévention ne repose pas sur une antibiothérapie systématique."],
     ["Dire qu’il suffit de bloquer le transit si la diarrhée est sanglante.", "Ce signe impose une évaluation."]], ["pasteurVoyage"]],
  ["petit-sport-retour", "sport", ["douleur"], "Une course prévue après ma torsion",
    "La cheville a tourné hier. Je peux courir dimanche si je la strappe ?", "Coureur amateur qui arrive avec une boiterie.",
    [["Comment la cheville a-t-elle tourné ?", "En retombant d’un saut, avec une douleur immédiate.", "Préciser le mécanisme."],
     ["Pouvez-vous faire quelques pas sans aide ?", "J’ai beaucoup de mal à poser le pied.", "Évaluer l’appui."],
     ["Où se trouve la douleur ?", "Très localisée sur le côté osseux de la cheville.", "Rechercher une douleur osseuse."],
     ["Comment a évolué le gonflement ?", "Il a augmenté depuis hier.", "Compléter le tri et les consignes."]],
    ["Traumatisme avec appui difficile et douleur osseuse", "Suspendre la course et orienter pour évaluation du traumatisme.",
     "Le strap ne permet pas de reprendre le sport avant évaluation. Expliquer le repos et les gestes d’attente adaptés."],
    [["Strapper serré et recommander la course.", "Une contention n’écarte pas une fracture ou une lésion importante."],
     ["Se fier uniquement à l’intensité du gonflement.", "Mécanisme, localisation et appui comptent aussi."]], ["ameliEntorse"]],
  ["petit-orthese", "attelles", ["douleur"], "On m’a prescrit une chevillière",
    "Je voudrais une botte comme celle de mon frère, c’est plus solide non ?", "Ordonnance de chevillière après examen médical.",
    [["Que demande précisément la prescription ?", "Chevillière stabilisatrice.", "Identifier le dispositif prescrit."],
     ["Pour quel côté et quelle période ?", "Cheville gauche, le médecin m’a expliqué quand la porter.", "Adapter le dispositif et rappeler le plan."],
     ["Avez-vous déjà essayé une taille ou pris les mesures ?", "Non.", "Choisir selon le tableau fabricant et essayer."],
     ["Existe-t-il engourdissement, changement de couleur ou douleur croissante ?", "Non.", "Expliquer les alertes sous contention."]],
    ["Besoin de stabilisation avec un dispositif prescrit", "Choisir la chevillière prescrite et vérifier taille, confort et pose.",
     "Faire essayer, faire reformuler l’usage, rappeler les signes de compression ou de mauvaise tolérance. Revoir la prescription avant tout changement de dispositif."],
    [["Remplacer automatiquement par une botte d’immobilisation.", "L’immobilisation répond à une indication différente."],
     ["Choisir la taille à vue sans essai.", "Le maintien et la sécurité dépendent de la taille et de la pose."]], ["ameliEntorse"]],
  ["petit-commentaire", "commentaire", ["cardio", "infectio"], "Deux ordonnances et un traitement habituel",
    "Le nouveau médecin m’a dit de commencer aujourd’hui. Vous connaissez mes médicaments habituels ?", "Patient sous simvastatine avec une nouvelle ordonnance de clarithromycine.",
    [["Quel est le médicament nouvellement prescrit ?", "Clarithromycine.", "Identifier la nouvelle ligne."],
     ["Quels traitements prenez-vous déjà ?", "Simvastatine tous les soirs.", "Inclure l’historique dans l’analyse."],
     ["Avez-vous déjà commencé l’antibiotique ?", "Non.", "Déterminer les actions possibles avant délivrance."],
     ["Le prescripteur connaissait-il le traitement habituel ?", "Je ne sais pas.", "Préparer un contact argumenté."]],
    ["Interaction entre clarithromycine et simvastatine", "Avant délivrance, contacter le prescripteur et expliquer l’interaction.",
     "Présenter le médicament en cause, le risque musculaire et la conduite à valider. Cet exercice reprend la méthode de commentaire d’ordonnance."],
    [["Délivrer en espaçant les deux prises.", "Le mécanisme métabolique ne se résout pas par l’espacement."],
     ["Mettre en cause la seule dose de la statine.", "L’association est le point à traiter."]], ["clari"]]
];
for (const [id, fiche, domaines, titre, demande, patient, entretien, decision, distracteurs, sources] of petitCas) {
  const sourceCours = DATA.DIAPORAMAS_PETIT[fiche] ? "petit-2026-" + fiche
    : fiche === "attelles" ? "petitAttelles" : "petitComptoir";
  casCours(id, fiche, domaines, titre, demande, patient, entretien, decision, distracteurs, [sourceCours, ...sources]);
}

DATA.CAS_COURS = {
  dermato: ["c10", "c11"], ophtalmo: ["c2", "c3", "c8", "c9"], anxiete: ["c14", "c15", "c16", "c17", "c18", "c19"],
  urgence: ["c20", "c21", "c25"], sevrage: ["c4", "c5"], voyage: ["c6", "c7"], sport: ["c12", "c13"],
  hbp: ["c43"], bipolaire: ["c44"], anemies: ["c45"], mucoviscidose: ["c46"]
};
Object.assign(DATA.CAS_COURS, Object.fromEntries([...new Set(CAS.map(c => c.chapitre).filter(Boolean))]
  .map(chapitre => [chapitre, [...(DATA.CAS_COURS[chapitre] || []), ...CAS.filter(c => c.chapitre === chapitre).map(c => c.id)]])));

/* Molécules des cours et des ordonnances, repères ajoutés aux classes existantes. */
const moleculesCours = [
  ["salbutamol", "Salbutamol", "b2-courte", "Ventoline 100 µg/dose", "64720167", "respi", "Bronchodilatateur rapide de secours selon le plan prescrit. Rechercher un recours plus fréquent et revoir la technique d’inhalation."],
  ["tiotropium", "Tiotropium", "lama", "Spiriva Respimat 2,5 µg/dose", "62828920", "respi", "Bronchodilatateur de fond. Montrer la technique sur le dispositif prescrit et le distinguer d’un inhalateur de secours."],
  ["sitagliptine", "Sitagliptine", "gliptines", "Januvia", "64889982", "endocrino", "Vérifier la fonction rénale et la dose adaptée. Identifier un éventuel doublon si la sitagliptine est aussi présente dans une association."],
  ["empagliflozine", "Empagliflozine", "gliflozines", "Jardiance 10 mg", "67947145", "endocrino", "Vérifier l’indication et la fonction rénale. Faire préciser la conduite prévue en cas de maladie aiguë, de jeûne ou d’intervention."],
  ["ondansetron", "Ondansétron", "setrons", "Zophren 4 mg, comprimé", "60530882", "onco", "Vérifier la forme et le schéma antiémétique du protocole. Faire le point sur le risque de QT long et les traitements associés."]
];
for (const [id, dci, classeId, specialite, cis, domaine, conseil] of moleculesCours) {
  const classe = FICHES.find(f => f.id === classeId);
  const source = "rcp-cours-" + id;
  SRC[source] = { label: "RCP · " + specialite, url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/" + cis + "/extrait" };
  DRUGS[id] = { dci, classe: classe.nom, domaine, statut: "partiel", note: "Repère ciblé. Vérifier la posologie dans le RCP de la présentation prescrite.",
    poso: [], alertes: [conseil], conseils: [], sources: [source] };
  classe.drugs.push(id);
}
DRUGS.fezolinetant = {
  dci: "Fézolinétant", classe: "Antagoniste des récepteurs de la neurokinine 3", domaine: "gyn",
  statut: "partiel", note: "Repères de dispensation pour la spécialité Veoza 45 mg.",
  poso: ["Veoza : 45 mg une fois par jour sur ordonnance."],
  alertes: ["Vérifier les interactions avec les inhibiteurs modérés ou puissants du CYP1A2 et la surveillance du bilan hépatique."],
  conseils: ["Une fatigue inhabituelle, des urines foncées ou un ictère demandent un avis médical sans délai."],
  sources: ["noticeVeozaFr"]
};

Object.assign(SRC, {
  rcpGommeNicotine: { label: "RCP · Nicorette Fruits 2 mg, gomme à mâcher", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/61683322/extrait" },
  rcpLoceryl: { label: "RCP · Loceryl 5 %, vernis", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/66895425/extrait" },
  rcpMyconail: { label: "RCP · Myconail 80 mg/g, vernis", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/62628179/extrait" }
});
Object.assign(DATA.PRODUITS_COMPTOIR, {
  gommeNicorette: {
    nom: "Nicorette Fruits 2 mg sans sucre", type: "Gomme médicamenteuse de nicotine",
    usage: "Exemple de forme rapide. Vérifier la dépendance et le dosage de nicotine déjà utilisé avant de choisir la présentation.",
    posologie: "Une gomme lors d’une envie de fumer, dans les limites du RCP. Mâcher lentement, puis garder la gomme entre joue et gencive quand le goût apparaît ; reprendre la mastication par intermittence. Le RCP détaille aussi l’association avec Nicoretteskin.",
    source: "rcpGommeNicotine"
  },
  loceryl: {
    nom: "Loceryl 5 % · amorolfine", type: "Vernis médicamenteux pour onychomycose",
    usage: "Repère de dispensation pour un ongle déjà évalué. Rechercher une atteinte étendue, proximale ou un terrain à risque avant conseil.",
    posologie: "Sur l’ongle atteint, une à deux applications par semaine. Suivre la notice pour la préparation de l’ongle et le nettoyage du matériel.",
    source: "rcpLoceryl"
  },
  myconail: {
    nom: "Myconail 80 mg/g · ciclopirox", type: "Vernis médicamenteux pour onychomycose",
    usage: "Repère pour la forme hydrosoluble. Vérifier l’étendue, le terrain et l’indication figurant dans le RCP.",
    posologie: "Appliquer une fois par jour en couche mince sur ongle lavé et bien sec. Ne pas laver l’ongle pendant au moins six heures après l’application.",
    source: "rcpMyconail"
  }
});
const casNicorette = CAS.find(cas => cas.id === "petit-tabac-envies");
casNicorette.produits = ["gommeNicorette"];
casNicorette.sources.push("rcpGommeNicotine");

/* Situations travaillées le 27 novembre 2026. Reformulation des comptes rendus de l’ED 1. */
Object.assign(SRC, {
  petitEd1A: { label: "Thomas Petit · ED 1 du 27/11/2026, partie 1 · compte rendu", url: "" },
  petitEd1B: { label: "Thomas Petit · ED 1 du 27/11/2026, partie 2 · compte rendu", url: "" },
  edOeilAllergique: { label: "Assurance Maladie · Conjonctivite, quand consulter", url: "https://www.ameli.fr/assure/sante/themes/conjonctivite/que-faire-quand-consulter" },
  edSommeil: { label: "Assurance Maladie · Traitement de l’insomnie", url: "https://www.ameli.fr/assure/sante/themes/insomnie-adulte/traitement-medical" },
  edContraception: { label: "Assurance Maladie · Méthodes de contraception d’urgence", url: "https://www.ameli.fr/assure/sante/themes/contraception-urgence/comprendre-contraception-urgence" },
  edApresContraception: { label: "Assurance Maladie · Après une contraception d’urgence", url: "https://www.ameli.fr/assure/sante/themes/contraception-urgence/bons-reflexes-contraception-urgence" },
  rcpCromabak: { label: "RCP · Cromabak 20 mg/mL", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/67898381/extrait" },
  rcpEllaone: { label: "Base publique · ellaOne 30 mg", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/62764909/extrait" },
  rcpNorlevo: { label: "RCP · NorLevo 1,5 mg", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/60812935/extrait" },
  edPoux: { label: "Assurance Maladie · Poux, les bons réflexes", url: "https://www.ameli.fr/assure/sante/themes/poux/bons-reflexes" }
});

Object.assign(DATA.PRODUITS_COMPTOIR, {
  cromabak: {
    nom: "Cromabak 20 mg/mL · cromoglicate de sodium", type: "Collyre antiallergique",
    usage: "Exemple si les signes sont compatibles avec une conjonctivite allergique sans signe de gravité et que le traitement local est approprié.",
    posologie: "Chez l’adulte, une goutte dans l’œil atteint deux à six fois par jour à intervalles réguliers, selon la sévérité. Expliquer le geste d’instillation et le retrait des lentilles en cas d’irritation.",
    source: "rcpCromabak"
  },
  ellaone: {
    nom: "ellaOne 30 mg · ulipristal", type: "Contraception d’urgence orale",
    usage: "Après vérification du délai, des interactions et de la situation contraceptive. Éviter en cas de prise récente d’un inducteur enzymatique.",
    posologie: "Un comprimé dès que possible, au plus tard dans les 120 heures. Reprendre un comprimé en cas de vomissement dans les trois heures. Vérifier les consignes de reprise de la contraception hormonale et expliquer la protection des rapports suivants.",
    source: "rcpEllaone"
  },
  norlevoInducteur: {
    nom: "NorLevo 1,5 mg · lévonorgestrel", type: "Contraception d’urgence · situation avec inducteur",
    usage: "En cas d’inducteur utilisé dans les quatre dernières semaines, proposer en priorité le DIU au cuivre. Cette option orale concerne la personne qui ne peut pas ou ne veut pas utiliser le DIU.",
    posologie: "Dans cette situation et dans les 72 heures suivant le rapport, le RCP prévoit 3 mg en une seule prise, soit deux comprimés de 1,5 mg.",
    source: "rcpNorlevo"
  }
});

DATA.COURS_COMPTOIR["contraception-urgence"] = {
  title: "Contraception d’urgence — application de l’ED 1", source: SRC.petitEd1A.label + " et partie 2",
  sections: [
    { title: "Préciser le délai et la contraception habituelle", items: [
      "Demander l’heure du rapport, le nom de la pilule, le retard, la semaine de la plaquette et les rapports précédents. Vérifier l’ensemble des traitements avant de choisir une option.",
      "Expliquer le délai de chaque méthode. Présenter le DIU au cuivre quand il est indiqué et organiser le recours avec le professionnel habilité."
    ], produits: ["ellaone"] },
    { title: "Rechercher un inducteur enzymatique", items: [
      "Un traitement tel que l’éfavirenz modifie le choix. Le DIU au cuivre est à privilégier ; vérifier l’option orale auprès du RCP quand le DIU n’est pas possible.",
      "Expliquer la protection pour les rapports suivants, le calendrier du test de grossesse et la conduite à tenir en cas de vomissement ou de retard de règles."
    ], produits: ["norlevoInducteur"] }
  ],
  references: ["petitEd1A", "petitEd1B", "edContraception", "edApresContraception"]
};

function applicationPetit(numero, partie, chapitre, domaines, titre, demande, patient, entretien, decision, distracteurs, sources, produits) {
  const id = "petit-ed1-" + numero;
  const source = partie === 1 ? "petitEd1A" : "petitEd1B";
  casCours(id, chapitre, domaines, titre, demande, patient, entretien, decision, distracteurs, [source, ...sources], produits);
  const cas = CAS[CAS.length - 1];
  cas.numeroED = numero;
  cas.resume = `ED 1 · M. Petit · cas n°${numero}`;
  cas.note = "Situation adaptée du compte rendu de l’ED 1 du 27 novembre 2026. Les conseils de dispensation renvoient aux références indiquées.";
  (DATA.CAS_COURS[chapitre] ??= []).push(id);
}

applicationPetit(1, 1, "ophtalmo", ["ophtalmo"], "Un œil douloureux après un séjour à la montagne",
  "Depuis ce matin, la lumière me gêne et j’ai mal à l’œil.", "Homme de 23 ans.",
  [["Votre vue a-t-elle diminué ?", "Oui, je vois moins net.", "Chercher un signe de gravité."],
   ["Quand la douleur est-elle apparue ?", "Ce matin, après mon séjour.", "Préciser la chronologie."],
   ["Avez-vous été exposé au soleil ou à une projection ?", "J’étais en montagne sans lunettes de soleil. Je n’ai pas reçu de projection.", "Évoquer une exposition aux UV sans la tenir pour certaine."],
   ["Portez-vous des lentilles ou avez-vous mis un produit ?", "Non.", "Écarter un facteur aggravant."]],
  ["Atteinte cornéenne possible après exposition aux UV", "Orienter pour un avis ophtalmologique urgent en raison de la baisse de vision, de la douleur et de la photophobie.",
   "L’orientation est acceptée dans l’ED pour ce tableau. À l’officine, la baisse d’acuité fait rechercher rapidement un avis spécialisé."],
  [["Donner seulement un collyre antiallergique.", "Le tableau comporte des signes de gravité."], ["Attendre une semaine avant de consulter.", "Le délai n’est pas adapté à une baisse de vision."]],
  ["ameliOeilRouge"]);

applicationPetit(6, 1, "ophtalmo", ["ophtalmo", "allergie"], "Un œil qui gratte au printemps",
  "Mon œil est rouge et j’ai aussi le nez qui coule.", "Femme de 19 ans, au printemps.",
  [["Avez-vous mal, une baisse de vision ou une vraie photophobie ?", "Non, ça gratte un peu.", "Écarter les signes qui changent l’orientation."],
   ["Depuis quand et y a-t-il eu un choc ?", "Une semaine, sans choc.", "Préciser la durée et les circonstances."],
   ["Avez-vous d’autres symptômes ?", "Nez qui coule et gorge qui gratte.", "L’ensemble oriente le choix des conseils."],
   ["Lentilles et traitements habituels ?", "Lentilles, lamotrigine et contraception orale.", "Adapter le conseil de port et vérifier les traitements."]],
  ["Tableau compatible avec une allergie, à réévaluer", "Conseiller de retirer les lentilles irritantes, faire un lavage au sérum physiologique et discuter d’un traitement antiallergique adapté.",
   "Expliquer le choix selon les symptômes. Orienter si l’irritation persiste malgré le retrait, ou si douleur, baisse visuelle ou photophobie apparaissent."],
  [["Conseiller de garder les lentilles malgré l’irritation.", "Le retrait aide à évaluer la gêne et évite de la prolonger."],
   ["Reprendre un collyre corticoïde ancien.", "Il nécessite une indication et un avis adaptés."]],
  ["edOeilAllergique", "rcpCromabak"], ["cromabak"]);

applicationPetit(10, 1, "ophtalmo", ["otologie"], "Des gouttes après plusieurs séances de natation",
  "Mon oreille gratte et me fait mal. Je voudrais des gouttes.", "Homme de 40 ans.",
  [["Douleur ou simple démangeaison ?", "Une vraie douleur, avec démangeaison.", "La douleur motive l’examen de l’oreille."],
   ["Depuis combien de temps ?", "Une semaine.", "Évaluer la durée."],
   ["Écoulement, fièvre ou baisse d’audition ?", "Rien de tout ça.", "Rechercher les signes associés."],
   ["Natation, coton-tige ou antécédent du tympan ?", "Je nage trois fois par semaine, pas d’autre antécédent connu.", "Identifier le contexte sans conclure au diagnostic."]],
  ["Otalgie chez un nageur, examen nécessaire", "Orienter pour examen de l’oreille et garder l’oreille au sec dans l’attente.",
   "Une douleur de l’oreille ne s’interprète pas comme un bouchon sans examen. Suspendre la baignade dans l’attente de l’avis."],
  [["Donner un céruménolytique par défaut.", "La douleur ne permet pas de conclure à un bouchon."], ["Conseiller de nettoyer profondément au coton-tige.", "Le geste peut aggraver l’irritation."]],
  []);

applicationPetit(13, 1, "anxiete", ["psy"], "Du mal à s’endormir depuis deux semaines",
  "Je mets longtemps à m’endormir et je me réveille tôt.", "Femme de 35 ans.",
  [["Depuis quand, et combien de soirs ?", "Deux semaines, presque chaque nuit.", "Qualifier l’ancienneté et la fréquence."],
   ["Quel impact dans la journée ?", "Je suis fatiguée, mais je poursuis mes activités.", "Évaluer le retentissement."],
   ["Écrans, stimulants et horaires ?", "Je regarde mon téléphone au lit et bois du café le soir.", "Trouver des mesures concrètes."],
   ["Quels traitements prenez-vous ?", "Une contraception et deux médicaments pour la tension dont je n’ai pas les noms.", "Vérifier les médicaments avant tout conseil de produit."]],
  ["Trouble récent avec retentissement limité", "Commencer par les mesures de sommeil et vérifier les traitements habituels avant d’envisager un produit.",
   "Fixer un point de réévaluation, demander un avis si les troubles persistent ou retentissent davantage. Le compte rendu évoque la mélatonine après les mesures d’hygiène et la vérification des interactions."],
  [["Conseiller un sédatif au long cours.", "Le cas ne le justifie pas."], ["Supposer que les médicaments sont sans rapport.", "La liste réelle doit être vérifiée."]],
  ["edSommeil"]);

applicationPetit(32, 1, "contraception-urgence", ["gyn"], "Un oubli de pilule et un rapport il y a quatre jours",
  "J’ai oublié mon comprimé hier soir. Est-ce qu’il faut une contraception d’urgence ?", "Patiente de 17 ans, vendredi après-midi.",
  [["Quel produit et à quelle heure le prenez-vous ?", "Leeloo, normalement à 20 heures.", "Identifier le type de pilule et le temps de retard."],
   ["Depuis quand la plaquette est-elle commencée ?", "Environ une semaine.", "Situer l’oubli dans la plaquette."],
   ["Quand a eu lieu le rapport non protégé ?", "Lundi soir.", "Choisir une méthode compatible avec le délai."],
   ["Avez-vous pris d’autres médicaments ou du millepertuis ?", "Non.", "Rechercher les interactions avant de délivrer."]],
  ["Demande de contraception d’urgence à plus de 72 heures et moins de 120 heures", "Aborder le DIU au cuivre et, en l’absence d’interaction ou de contre-indication, l’ulipristal dans le délai indiqué.",
   "Expliquer les consignes de reprise propres à la contraception utilisée, les préservatifs pour les rapports suivants et le test de grossesse de contrôle."],
  [["Donner du lévonorgestrel au quatrième jour.", "Le délai de 72 heures est dépassé."], ["Ignorer le rapport survenu avant l’oubli.", "Son délai fait partie de l’évaluation."]],
  ["edContraception", "edApresContraception", "rcpEllaone"], ["ellaone"]);

applicationPetit(33, 2, "contraception-urgence", ["gyn"], "Contraception d’urgence avec un inducteur enzymatique",
  "J’ai eu un rapport non protégé hier soir. Que puis-je faire ?", "Patiente de 36 ans.",
  [["Quand précisément le rapport a-t-il eu lieu ?", "Hier soir.", "Établir le délai réel."],
   ["Utilisez-vous une contraception régulière ?", "Non.", "Adapter les conseils ultérieurs."],
   ["Quel traitement prenez-vous ?", "Atripla, contenant de l’éfavirenz.", "Identifier l’induction enzymatique."],
   ["Une consultation pour un DIU est-elle envisageable rapidement ?", "Je souhaite connaître cette option et le recours si elle ne peut pas se faire.", "Organiser la solution la plus adaptée."]],
  ["Interaction de l’éfavirenz avec la contraception d’urgence orale", "Privilégier un accès rapide au DIU au cuivre. S’il est impossible ou refusé, vérifier l’option lévonorgestrel à dose adaptée au RCP.",
   "Dans ce cas, le délai est inférieur à 72 heures. L’ulipristal n’est pas le choix adapté avec l’inducteur. Prévoir protection et vérification de grossesse."],
  [["Délivrer l’ulipristal comme si l’éfavirenz n’était pas pris.", "L’inducteur peut diminuer l’exposition et l’efficacité."],
   ["Donner le lévonorgestrel à la dose standard sans évoquer l’interaction.", "La dose et le choix de méthode doivent tenir compte de l’inducteur."]],
  ["edContraception", "edApresContraception", "rcpNorlevo"], ["norlevoInducteur"]);

applicationPetit(37, 2, "sevrage", ["tabac"], "Premier arrêt du tabac et retour après une semaine",
  "Je veux arrêter d’un coup. Je fume environ un paquet et quelques cigarettes par jour.", "Homme de 32 ans.",
  [["Combien de cigarettes et quand fumez-vous la première ?", "Environ 25 cigarettes manufacturées par jour, dans la demi-heure après le réveil.", "Apprécier le manque de fond."],
   ["Première tentative, antécédents ou traitement ?", "Première tentative, pas de traitement ni d’antécédent signalé.", "Préciser les besoins d’accompagnement."],
   ["Quelle stratégie et quelle forme vous conviendraient ?", "Arrêt immédiat, je préfère essayer des comprimés à sucer en complément.", "Faire participer le patient."],
   ["Que rapporte-t-il après une semaine ?", "Les comprimés sont épuisés, le goût mentholé me gêne et j’ai encore des envies.", "Réévaluer usage, observance et tolérance."]],
  ["Dépendance avec manque de fond et envies ponctuelles", "Discuter d’un patch et d’une forme rapide adaptée, puis réévaluer les envies et la tolérance au suivi.",
   "Le retour à une semaine sert à ajuster le traitement : revoir les prises réelles, le manque ou les signes de surdosage, le confort nocturne et les alternatives de goût ou de forme."],
  [["Conserver exactement le même schéma sans réévaluation.", "Le retour décrit un problème d’usage et de tolérance."],
   ["Doubler les doses systématiquement.", "L’ajustement dépend du manque, de la tolérance et des prises réelles."]],
  ["ameliTns", "rcpGommeNicotine"], ["gommeNicorette"]);

applicationPetit(23, 2, "dermato", ["dermato"], "Des poux chez une seule enfant de la fratrie",
  "J’en ai trouvé sur ma fille. Il me faut un traitement pour les trois enfants.", "Un parent demande conseil pour trois enfants de 8 à 10 ans.",
  [["Avez-vous trouvé des poux vivants et chez qui ?", "Chez une seule de mes filles.", "Confirmer l’infestation avant de traiter."],
   ["Depuis quand et que montre le cuir chevelu ?", "Depuis hier, aucune plaie visible.", "Rechercher une complication ou une irritation."],
   ["L’enfant infestée est-elle asthmatique ?", "Oui.", "Adapter la présentation."],
   ["Avez-vous déjà appliqué quelque chose ?", "Non.", "Expliquer le mode d’emploi dès la première application."]],
  ["Pédiculose confirmée chez une seule enfant", "Traiter l’enfant infestée avec une présentation non pulvérisée adaptée et surveiller les autres enfants.",
   "Une lotion de diméticone est un exemple. Le temps de pose et le renouvellement se vérifient sur le produit choisi. Éviter les sprays chez l’enfant asthmatique et expliquer le peignage et les gestes simples pour le linge."],
  [["Traiter systématiquement toute la fratrie sans vérifier.", "On traite les personnes chez qui l’infestation est constatée."],
   ["Choisir un spray chez l’enfant asthmatique.", "Une forme non pulvérisée est préférable."]],
  ["edPoux"]);

applicationPetit(39, 2, "sport", ["sportif"], "Une cheville douloureuse après le basket",
  "Mon fils s’est fait mal à la cheville et il boite.", "Enfant de 11 ans, traumatisme la veille.",
  [["Comment la cheville s’est-elle tordue ?", "En jouant au basket.", "Identifier le mécanisme."],
   ["Peut-il marcher et où est localisée la douleur ?", "Il marche en boitant. Pas de point osseux clairement douloureux au toucher selon son parent.", "Documenter appui et localisation."],
   ["Craquement, bleu ou gonflement important ?", "Non.", "Chercher les signes associés."],
   ["Qu’avez-vous déjà fait ?", "Glace et jambe surélevée.", "Préciser les gestes d’attente."]],
  ["Traumatisme de cheville chez un enfant", "Conseiller un examen médical et expliquer les mesures d’attente adaptées.",
   "Dans l’ED, l’âge et la boiterie justifient l’orientation. Le pharmacien aide à protéger la cheville et ne conclut pas seul à l’absence de fracture."],
  [["Autoriser la reprise du sport puisqu’il marche.", "L’appui ne permet pas à lui seul d’écarter une lésion."],
   ["Poser un strap serré puis attendre sans évaluation.", "Le dispositif ne remplace pas l’examen et doit être adapté."]],
  ["ameliEntorse"]);
