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

// Synthèses originales. Aucun fichier de cours ni suivi personnel dans la PWA.
if (typeof DATA !== "undefined" && DATA.COURS_COMPTOIR) {
  const bdm = n => "https://base-donnees-publique.medicaments.gouv.fr/medicament/"+n+"/extrait";
  DATA.COURS_COMPTOIR["grossesse-freppel"] = {
    title:"Médicaments à risque et grossesse", group:"commentaire",
    source:"R. Freppel · ED 1 du 01/10/2026 · Diaporama 1–37 et ronéo PH5",
    priority:"**Et si elle était enceinte ?** Une contraception figure dans l’historique. Vérifier la prise réelle, les oublis, le projet de grossesse, un éventuel retard de règles et, si la grossesse est connue, son terme et les dates d’exposition.",
    atelier:[
      "**Terrain et lignes.** Indication, mécanisme, effets indésirables, cinétique particulière, dose et horaires. Quelles pathologies reconnais-tu ?",
      "**Interactions.** Quel médicament expose l’enfant ? Le traitement diminue-t-il l’efficacité contraceptive ? La pilule modifie-t-elle le traitement ? Penser aussi à l’automédication et au millepertuis.",
      "**Décision.** Justifier la délivrance ou l’appel au prescripteur. Vérifier les conditions propres au produit dans Meddispar. Donner le plan de prise, trois conseils, le suivi et les médicaments à éviter."
    ],
    sections:[
      {title:"SEP et acné · Deux calendriers à distinguer",items:[
        "**Tériflunomide (Aubagio, O29)** · Contre-indiqué pendant la grossesse. Écarter une grossesse avant traitement. Maintenir une contraception efficace après arrêt tant que l’élimination n’est pas confirmée. Projet ou suspicion de grossesse → joindre rapidement le neurologue.",
        "**Élimination** · Jusqu’à deux ans spontanément. Une procédure accélérée est possible. Avant conception, deux dosages < 0,02 mg/L espacés d’au moins 14 jours et délai de 1,5 mois à compter du premier résultat sous le seuil. Pendant la procédure accélérée, une pilule seule peut être insuffisante.",
        "**Isotrétinoïne orale** · Grossesse contre-indiquée. Programme de prévention si grossesse possible. Contraception efficace un mois avant, pendant et un mois après. Contrôler accord, carte patiente et tests de grossesse. En suivi, vérifier le test du jour ou des trois jours précédant la prescription, puis le dernier test un mois après la fin. Prescription de 30 jours maximum, délivrance dans les 7 jours suivant la prescription. Ne jamais partager les capsules."
      ]},
      {title:"MICI, Basedow et diabète · O30 à O32",items:[
        "**Mésalazine (Pentasa)** · Distinguer le traitement de la MICI de la corticothérapie associée. Vérifier fonction rénale et modalités de décroissance prescrites. Mettre en balance le risque d’une poussée et celui de l’exposition.",
        "**Carbimazole (Néo-Mercazole)** · Risque malformatif surtout au premier trimestre. Contraception efficace et réévaluation endocrinologique avant conception ou dès suspicion. Fièvre, angine ou ulcérations buccales → arrêter le carbimazole et faire contrôler immédiatement la NFS (agranulocytose).",
        "**DT1** · Glargine = basale, asparte = repas. Vérifier glycémies, hypoglycémies, rotation des sites et conservation de chaque stylo. Les objectifs usuels de la diapo 12 ne sont pas les cibles spécifiques de la grossesse."
      ]},
      {title:"Épilepsie, bipolarité et migraine · O33 à O35",items:[
        "**Lamotrigine + pilule estroprogestative** · L’éthinylestradiol augmente l’élimination de la lamotrigine. Sa concentration peut diminuer de moitié sous pilule active et remonter pendant la pause. Signaler tout changement au neurologue. Lacosamide et lamotrigine ont des niveaux de recul différents.",
        "**Lithium (Téralithe) + venlafaxine** · Repérer risque cardiaque fœtal au premier trimestre, marge étroite et risque de virage maniaque. Le RCP nuance la ronéo. Éviter le lithium en grossesse sauf nécessité évaluée par le spécialiste. Pas d’arrêt brutal de sa propre initiative. Vérifier lithémie, rein, TSH, hydratation et absence d’AINS en automédication.",
        "**Migraine** · Zolmitriptan au début de la céphalée, sans anticiper pendant l’aura seule. Vérifier grossesse, facteurs cardiovasculaires et fréquence des prises. Ibuprofène et autres AINS antalgiques contre-indiqués dès 24 SA, même en prise unique ou en gel. Avant ce terme, uniquement si nécessaire sur avis médical."
      ]},
      {title:"Respiration et gynécologie · Diapos 22 à 27",items:[
        "**Asthme** · Distinguer traitement de secours et de fond. Contrôler technique, fréquence du salbutamol et rinçage après corticoïde inhalé. Ne pas interrompre le traitement de fond sans avis.",
        "**Mucoviscidose** · Faire réévaluer les modulateurs de CFTR par le centre spécialisé. **Endométriose** · Identifier la molécule et vérifier les précautions propres au progestatif, notamment le risque de méningiome. Thème signalé comme non traité à l’oral dans la ronéo."
      ]},
      {title:"Vaccination · Diapos 31 à 37",items:[
        "**Coqueluche** · À chaque grossesse dès le deuxième trimestre, de préférence de 20 à 36 SA. L’objectif est de transmettre des anticorps avant les premières doses du nourrisson. Le cocooning est un recours si la protection maternelle est insuffisante.",
        "**Grippe et Covid-19** · Vaccination possible à tout trimestre selon la campagne. **VRS** · Abrysvo chez la mère de 32 à 36 SA en période de campagne. Beyfortus est un anticorps monoclonal destiné au nourrisson.",
        "**Vivants atténués** · ROR, varicelle et BCG à différer. Fièvre jaune en cas d’exposition inévitable → évaluation spécialisée."
      ]}
    ],
    publicSources:[
      ["EMA · Aubagio, rubriques 4.4 et 4.6","https://www.ema.europa.eu/fr/documents/product-information/aubagio-epar-product-information_fr.pdf"],
      ["RCP · Isotrétinoïne orale",bdm("60265569")],["Meddispar · Isotrétinoïne orale","https://www.meddispar.fr/Medicaments-a-prescription-restreinte/Medicaments-necessitant-une-surveillance-particuliere-pendant-le-traitement/ISOTRETINOINE-ACNETRAIT-40-B-30"],
      ["RCP · Néo-Mercazole",bdm("61451683")],["RCP · Lamictal",bdm("68058063")],["RCP · Téralithe LP",bdm("67292476")],
      ["Calendrier vaccinal 2026 · Grossesse","https://www.assurance-maladie.ameli.fr/sites/default/files/Documents/calendrier_vaccinal-2026.pdf#page=71"]
    ]
  };
  REPERES_COURS["grossesse-freppel"]=["Freppel · S’entraîner sur O29 à O35","La pilule est présente sur O33. Quelle interaction faut-il expliquer ?","L’estrogène accélère l’élimination de la lamotrigine. Une introduction, une pause ou un arrêt de la pilule peut déséquilibrer le traitement. Prévoir une réévaluation avec le neurologue.",[],["o29","o30","o31","o32","o33","o34","o35"]];
  DATA.COURS_COMPTOIR.menopause.sections.unshift({
    title:"Fiche express du CM1 · Bouffées de chaleur",
    items:["**Périménopause** · Les cycles deviennent irréguliers et les taux hormonaux fluctuent. **Ménopause naturelle** · 12 mois sans règles en l’absence d’autre cause. Un saignement ultérieur exige un bilan.",
      "**Pourquoi les sueurs ?** La baisse des estrogènes perturbe la thermorégulation hypothalamique. La zone de confort thermique se rétrécit. Une faible hausse de température suffit à déclencher vasodilatation puis transpiration, parfois suivies de frissons.",
      "**Au comptoir** · Quantifier les réveils et la gêne, repérer alcool, chaleur et épices. Proposer des mesures adaptées. Vérifier les antécédents de cancer hormonodépendant avant tout conseil de phytothérapie. Si retentissement important, discuter les options médicales, dont le THM après évaluation individuelle."]
  });
  DATA.COURS_COMPTOIR.sgum={
    title:"Syndrome génito-urinaire de la ménopause", group:"pec", source:"Delemasure-Chalumeau · CM2 du 02/12/2026 · PH5",
    priority:"**Gêne quotidienne ou seulement pendant les rapports ?** La diminution des estrogènes fragilise la muqueuse et réduit la lubrification. Demander aussi les symptômes urinaires.",
    sections:[
      {title:"Sécheresse et douleur",items:["**Au quotidien** · Hydratant vaginal non hormonal régulièrement, par exemple à l’acide hyaluronique. Toilette externe douce, éviter les produits irritants et les douches vaginales.","**Lors des rapports** · Lubrifiant au moment du rapport. Vérifier la compatibilité avec le préservatif. Si gêne persistante, consultation pour bilan et discussion éventuelle d’estrogènes locaux."]},
      {title:"Brûlures et fuites",items:["**Brûlures urinaires** · Rechercher pollakiurie, fièvre, douleur lombaire et récidives. Évaluer une infection avant de conclure à la sécheresse. Fièvre ou douleur lombaire → avis médical rapide.","**Fuites** · Toux ou effort, envie irrépressible ou les deux ? Orienter vers un bilan et discuter la rééducation périnéale."]},
      {title:"Quand orienter ?",items:["Saignement après la ménopause, pertes inhabituelles, douleur pelvienne ou symptômes persistants → examen médical. Rechercher un antécédent de cancer hormonodépendant avant de discuter un traitement hormonal."]}
    ],references:["ameliMeno","ameliSaignement","ameliCystiteOff"]
  };
  REPERES_COURS.sgum=["Chalumeau · CM2","Sécheresse quotidienne et gêne lors des rapports, quel conseil différencier ?","Hydratant de fond et lubrifiant à la demande. Vérifier les signes d’alerte et réévaluer si la gêne persiste.",[],[]];
}
