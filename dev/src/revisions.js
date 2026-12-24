// Les situations sont des exercices originaux. Les liens documentent le point travaillé.
const CAS_SANS_ANOMALIE = [
  {
    id: "o56", titre: "Renouvellement en ville", domaines: ["cardio"], niveau: 1,
    resume: "Consultation de suivi à 58 ans", sources: ["rami"],
    patient: { nom: "M. L.", details: "58 ans · 78 kg", chips: ["HTA", "DFG 87 mL/min", "K⁺ 4,2 mmol/L"],
      contexte: "Ramipril seul depuis six mois. TA à domicile 128/78 mmHg. Bonne tolérance, fonction rénale stable, aucune automédication, aucun antécédent d’angio-œdème." },
    lignes: [{id:"l1", drug:"ramipril", libelle:"Ramipril Krka 5 mg", poso:"1 comprimé le matin", duree:"30 jours", origine:"Médecin traitant"}],
    problemes: [],
    sansProbleme: ["HTA contrôlée sous traitement bien toléré. À 5 mg une fois par jour après titration, le schéma est compatible avec le RCP. Pas de doublon ou d’interaction identifiée dans les traitements déclarés."],
    patientDire: "Gardez une heure de prise régulière. Avant de prendre un anti-inflammatoire, demandez-nous conseil. Poursuivez les contrôles de tension et les bilans prévus.",
    retenir: "Distinguer surveillance habituelle de la créatinine et de la kaliémie et anomalie justifiant une intervention."
  },
  {
    id: "o57", titre: "Consultation pour douleur dentaire", domaines: ["douleur"], niveau: 1,
    resume: "Traitement de courte durée", sources: ["para"],
    patient: { nom: "Mme V.", details: "36 ans · 64 kg", chips: ["Après soins dentaires", "Fonctions hépatique et rénale normales"],
      contexte: "Douleur modérée après les soins, insuffisamment soulagée par 500 mg. Dernière prise hier. Aucun autre traitement, ni alcoolisation chronique, ni dénutrition ou déshydratation. Pas d’allergie connue, de fièvre ou de gonflement." },
    lignes: [{id:"l1", drug:"paracetamol", libelle:"Paracétamol EG 1 g", poso:"1 comprimé si douleur, espacer de 8 h minimum, maximum 3 comprimés par 24 h", duree:"2 jours", origine:"Chirurgien-dentiste"}],
    problemes: [],
    sansProbleme: ["Chez cette adulte de plus de 50 kg sans facteur de risque signalé, 1 g par prise et 3 g par jour respectent les limites usuelles. L’intervalle prescrit de 8 h respecte le minimum du RCP."],
    patientDire: "Prenez-le seulement si nécessaire, en espaçant les prises de huit heures. Vérifiez avec moi qu’aucun autre produit ne contient de paracétamol. Recontactez le dentiste si la douleur persiste ou s’aggrave.",
    retenir: "Un intervalle minimal indiqué dans le RCP ne fixe pas la fréquence de prise de cette ordonnance."
  }
];

const CONSEILS_DOSSIERS = {
  c43: "Prenez la silodosine au cours du repas. Levez-vous progressivement et asseyez-vous si vous avez des vertiges.",
  c44: "Je vais vérifier avec votre équipe quels traitements doivent être poursuivis et combien de temps. Prenons aussi le temps de revoir ce que vous prenez réellement.",
  c45: "Pour comprendre votre anémie, on regarde aussi les réserves de fer et le fer disponible. Avez-vous constaté un saignement ou un essoufflement inhabituel ?",
  c46: "Reprenons ensemble une journée type, repas par repas, puis vérifions l’ordre des inhalations avec le plan du centre.",
  "petit-orthese": "Essayons la chevillière prescrite et vérifions ensemble la taille et la façon de la mettre.",
  "petit-commentaire": "Je dois vérifier avec le médecin que le nouveau traitement est compatible avec les médicaments que vous prenez déjà."
};

// Liens pédagogiques explicites, distincts des sujets originaux d’annales.
const REPERES_COURS = {
  anemies: ["Boulin · ED 1", "La ferritine suffit-elle pour interpréter le bilan martial ?", "Confronter ferritine, saturation de la transferrine, inflammation et hémogramme. Une ferritine isolée peut être trompeuse en contexte inflammatoire.", ["fer"], ["o13","o19"]],
  "avc-ait": ["Fagnoni · CM 1 et ED AVC", "Le trouble de la parole a disparu. Que demander en premier ?", "Faire préciser le début des signes ou la dernière heure connue sans symptôme. Appeler immédiatement le 15 ou le 112, même si les signes ont régressé.", ["aod","p2y12"], ["o10","o37","o38","o39"]],
  "glaucome-dmla": ["Cransac · ED Glaucome", "Comment limiter le passage systémique du collyre ?", "Après instillation, fermer doucement les paupières et comprimer le coin interne de l’œil. Vérifier la technique avec le patient et l’intervalle entre les produits dans les notices.", ["pg-collyres"], []],
  goutte: ["Cransac · ED Crise de goutte", "Une ordonnance précise « encore quatre jours ». Quelle erreur éviter ?", "Reconstituer les prises de colchicine déjà faites. Éviter de répéter la dose de début de crise. Rechercher troubles digestifs, insuffisance rénale et interactions.", ["colchicine","ixo"], ["o40","o41"]],
  hbp: ["Boulin · CM 3", "Que vérifier après des vertiges au lever sous alpha-bloquant ?", "Rechercher hypotension orthostatique et chutes. Vérifier les autres traitements hypotenseurs et la fonction rénale pour la silodosine.", ["alpha-bloquants","5ari"], []],
  "inf-gyn": ["Cransac · CM 4", "Faut-il systématiquement traiter le partenaire ?", "Préciser le diagnostic. Une candidose vulvovaginale simple et une infection sexuellement transmissible impliquent des conduites différentes. En cas d’IST, organiser le dépistage et la prise en charge des partenaires.", ["azoles","nitroimidazoles"], ["o45","o46","o47"]],
  "osteite-fagnoni": ["Fagnoni · CM 2", "Pourquoi vérifier le calendrier lors du relais oral ?", "Identifier les dates d’arrêt et de début de chaque antibiotique, les prises prévues et les interactions. Sur matériel, vérifier aussi le suivi chirurgical et infectiologique.", ["rifamycines","fq"], ["o12","o44"]],
  mucoviscidose: ["Cransac · ED Mucoviscidose", "Que manque-t-il parfois sur l’ordonnance présentée ?", "Demander les prescriptions du centre et les traitements pris au repas, notamment les enzymes pancréatiques. Reconstituer le plan réel avant de conclure à un oubli.", ["cftr","adnase"], ["o42","o43"]],
  osteoporose: ["Cransac · CM 2 et ED", "Pourquoi demander au patient de décrire son petit-déjeuner ?", "Pour l’alendronate oral, rechercher une prise avec le café, le calcium ou les aliments. Vérifier la prise à jeun avec de l’eau plate, le maintien en position verticale et les consignes de la spécialité.", ["bisphos","antirankl"], ["o9","o18"]],
  bipolaire: ["Boulin · CM Troubles bipolaires", "Pourquoi questionner un patient sous lithium sur une gastro-entérite ?", "Déshydratation et pertes de sodium peuvent augmenter la lithémie. Vérifier les prises récentes, en particulier les AINS en automédication. Demander rapidement un avis médical en cas de suspicion de toxicité.", ["lithium","valproate"], ["o34"]],
  commentaire: ["Petit · ED Personne âgée", "Une chute récente change-t-elle l’analyse ?", "Rechercher les ajouts récents, la charge sédative et anticholinergique et les médicaments hypotenseurs. Préciser le risque concret et l’intervention à proposer.", ["bzd","antih1"], ["o3","o15","o16","o48","o49"]],
  sevrage: ["Petit · CM 1", "Que rechercher si les envies persistent sous substituts ?", "Faire préciser le délai avant la première cigarette, la consommation, les prises réelles et la technique des formes orales avant d’évaluer le dosage.", ["nicotine"], []],
  voyage: ["Petit · CM 2", "Le voyageur a pris tous ses comprimés. Peut-on exclure le paludisme ?", "Non. Une fièvre au retour d’une zone à risque impose une évaluation médicale urgente. Préciser les dates, les lieux et le traitement pris.", ["atovaquone"], []],
  ophtalmo: ["Petit · CM Ophtalmologie", "Quelles questions poser avant de proposer un collyre ?", "Demander si le patient porte des lentilles et rechercher douleur, photophobie et baisse visuelle. Un œil rouge douloureux chez un porteur de lentilles impose un avis ophtalmologique urgent.", ["pg-collyres"], []],
  dermato: ["Petit · CM 4", "Pourquoi interroger l’entourage devant un prurit nocturne ?", "Des cas similaires chez les proches orientent vers une gale. Rechercher les localisations évocatrices et les contacts proches, y compris asymptomatiques.", [], []],
  sport: ["Petit · CM 6 et ED de prise en charge", "Quels éléments rechercher avant de proposer une chevillière ?", "Préciser le mécanisme, le siège de la douleur, les points osseux douloureux et la capacité à faire quatre pas. Une suspicion de fracture nécessite une évaluation médicale.", [], []],
  urgence: ["Petit · CM 7", "Après une piqûre, qu’est-ce qui change la priorité ?", "Une gêne respiratoire, un malaise ou un gonflement de la langue ou de la gorge font suspecter une réaction grave. Appeler immédiatement le 15 ou le 112 et utiliser l’auto-injecteur d’adrénaline s’il est indiqué et disponible.", ["adrenaline"], []]
};
