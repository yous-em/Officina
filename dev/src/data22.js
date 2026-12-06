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
