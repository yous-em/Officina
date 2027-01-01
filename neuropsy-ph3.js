/* Officina — données de révision PH3, compléments de dispensation et RCP. */
const NEUROPSY_PH3 = (() => {
  const bdpm = "https://base-donnees-publique.medicaments.gouv.fr/";
  const ema = slug => "https://www.ema.europa.eu/fr/documents/product-information/" + slug + "-epar-product-information_fr.pdf";
  const ref = id => id ? (id.startsWith("http") ? id : bdpm + "medicament/" + id + "/extrait") : bdpm;

  // DCI, spécialité repère, classe, indications/doses adultes, vigilance, référence, effet du sevrage.
  const drugs = [
    ["Clozapine", "Leponex", "Antipsychotique atypique", "Schizophrénie résistante · début 12,5 mg 1 à 2 fois à J1, titration spécialisée, souvent 200–450 mg/j.", "Suivi des PNN · chaque semaine les 18 premières semaines, puis chaque mois pendant les 34 suivantes. Sans neutropénie · toutes les 12 semaines après un an, puis une fois/an après deux ans. Fièvre, angine ou stomatite → avis médical immédiat et contrôle des PNN. Réagir aussi à une constipation sévère, à une douleur thoracique ou à un malaise. Interruption >48 h → reprise avec nouvelle titration médicale.", "62552920", "Contacter rapidement le psychiatre dès une réduction importante, un arrêt ou une reprise. La clozapinémie et la tolérance guident l’adaptation. Rechercher somnolence, confusion, hypersalivation et constipation."],
    ["Olanzapine", "Zyprexa", "Antipsychotique atypique", "Schizophrénie · 10 mg/j au départ. Manie · 15 mg/j en monothérapie ou 10 mg/j en association. Intervalle 5–20 mg/j selon la réponse.", "Suivre poids, glycémie et lipides. Repérer sédation, hypotension orthostatique et risque de chute.", ema("zyprexa"), "Après arrêt, surveiller somnolence, vertiges et hypotension. Contacter le prescripteur si ces signes apparaissent."],
    ["Clomipramine", "Anafranil", "Antidépresseur tricyclique", "Dépression et TOC · 75–150 mg/j usuels. TOC · départ souvent 25 mg/j. Douleur neuropathique · départ 10–25 mg/j.", "Charge anticholinergique, orthostatisme, troubles de conduction. Vérifier les associations sérotoninergiques et le risque de QT long.", "61426025", "Exposition potentiellement plus forte après arrêt. Chercher somnolence, rétention urinaire, constipation et vertiges."],
    ["Imipramine", "Tofranil", "Antidépresseur tricyclique", "Dépression · 75–150 mg/j usuels, dose adaptée au terrain.", "Surveiller signes anticholinergiques, chute, hypotension orthostatique et troubles de conduction.", "68574699", "Après arrêt, rechercher surtout vertiges, confusion, constipation ou rétention urinaire."],
    ["Duloxétine", "Cymbalta", "IRSNa", "Dépression et douleur neuropathique diabétique · 60 mg/j. Anxiété généralisée · départ 30 mg/j, généralement 60 mg/j.", "CYP1A2 et CYP2D6. Contre-indication avec fluvoxamine ou ciprofloxacine. Contrôler la TA selon le terrain et diminuer progressivement lors d’un arrêt du médicament.", ema("cymbalta"), "L’exposition peut augmenter. Rechercher nausées, sueurs et vertiges. Réévaluer selon la tolérance."],
    ["Miansérine", "", "Antidépresseur antagoniste α₂", "Dépression · 30–90 mg/j, dose adaptée progressivement.", "Sédation, orthostatisme, rare agranulocytose. Fièvre, angine ou stomatite → avis rapide et NFS. NORSET correspond à la mirtazapine.", "68632693", "Les données disponibles ne permettent pas de fixer un ajustement lié à l’arrêt du tabac."],
    ["Mirtazapine", "Norset", "Antidépresseur antagoniste α₂", "Dépression · début 15 ou 30 mg/j, habituellement 15–45 mg/j, souvent le soir.", "Somnolence et prise de poids. Fièvre, angine ou stomatite → avis rapide et NFS.", "65124914", "Les études suggèrent une exposition plus faible chez les fumeurs. Après arrêt, réévaluer si la sédation change."],
    ["Ropinirole", "Requip", "Agoniste dopaminergique D₂/D₃", "Parkinson · immédiat 0,25 mg × 3/j au départ. LP · 2 mg une fois/j au départ. Jambes sans repos · schéma propre à la spécialité et à l’indication.", "Vérifier la forme et l’indication. Demander endormissements soudains, hallucinations et troubles des impulsions. Un arrêt du traitement se prépare avec le prescripteur.", "61206381", "Substrat CYP1A2. À l’arrêt ou à la reprise des cigarettes, signaler le changement. Surveiller somnolence, hypotension et hallucinations."],
    ["Flécaïnide", "Flécaïne", "Antiarythmique Ic", "Prévention des récidives supraventriculaires (début usuel en comprimé immédiat 50 mg × 2/j). Traitement possible de certaines extrasystoles ventriculaires documentées, symptomatiques et invalidantes, sans coronaropathie ni dysfonction ventriculaire gauche.", "Marge étroite. Vérifier la forme immédiate ou LP, l’ECG (QRS) et les inhibiteurs du CYP2D6. Élimination surtout urinaire, risque d’accumulation si insuffisance rénale. Un effet pro-arythmique est un trouble du rythme nouveau ou aggravé. Bradycardie et tachycardie sont toutes deux possibles. Syncope ou palpitations avec malaise → 15 ou 112.", "61264178", "Signaler un changement marqué au prescripteur. L’ECG et la tolérance guident la réévaluation."],
    ["Vérapamil", "Isoptine", "Inhibiteur calcique non dihydropyridinique", "Indication selon forme · angor, HTA, troubles du rythme. Prévention de l’algie vasculaire de la face · début 240 mg/j en 2 ou 3 prises sous surveillance ECG.", "Bradycardie, bloc AV, hypotension, constipation. Contre-indication avec l’ivabradine. Vérifier les autres bradycardisants.", "69865024", "L’impact du sevrage est moins établi. Si vertiges ou malaise, contrôler pouls et TA."],
    ["Propranolol", "Avlocardyl", "Bêtabloquant non sélectif β₁/β₂", "Prévention de la migraine, tremblement essentiel ou indications cardiovasculaires selon RCP. 40 mg est un dosage de comprimé. Vérifier indication et forme avant de valider la posologie.", "Asthme ou antécédent de bronchospasme → vérifier la CI. Peut masquer des signes d’hypoglycémie. Surveiller pouls et pression artérielle.", "67954061", "Tolérance parfois modifiée après arrêt. Fatigue, vertiges ou malaise → contrôler pouls et TA."],
    ["Warfarine", "Coumadine", "Antivitamine K", "Anticoagulation · dose individualisée selon INR. Cible souvent 2–3, avec cibles spécifiques selon l’indication.", "Distinguer 2 et 5 mg, confirmer le calendrier des prises et vérifier le dernier INR. Éviter les AINS en automédication.", "63245753", "L’INR peut monter après arrêt. Coordonner un INR rapproché. Adapter selon le résultat et rechercher des saignements."],
    ["Acénocoumarol", "Sintrom / Mini-Sintrom", "Antivitamine K", "Anticoagulation · dose individualisée selon INR. Sintrom 4 mg, Mini-Sintrom 1 mg. Un quart de 4 mg = 1 mg.", "Faire reformuler la dose en mg et la fraction du comprimé. Contrôler les nouvelles associations et le dernier INR.", "61510352", "Les données sont moins solides que pour la warfarine. Discuter un INR avancé si le tabagisme change nettement."],
    ["Théophylline", "Dilatrane LP", "Bronchodilatateur méthylxanthine", "Traitement de fond sélectionné · dose selon la forme LP, le poids, les facteurs de risque et la théophyllinémie.", "Marge étroite. Nausées, vomissements, tremblements et tachycardie évoquent un surdosage. Convulsions et troubles du rythme sont des signes graves.", "62481804", "Prévenir le prescripteur et organiser une théophyllinémie après changement important. Vérifier aussi une éventuelle ciprofloxacine."],
    ["Ondansétron", "Zophren", "Antagoniste 5-HT₃", "Nausées/vomissements liés à la chimiothérapie ou radiothérapie et, selon la forme, en postopératoire. En chimiothérapie, 8 mg oral est un repère adulte. Vérifier le protocole.", "QT long, électrolytes, autres médicaments allongeant le QT. Contre-indication avec l’apomorphine. Constipation fréquente.", "65991171", "Pas de règle d’ajustement au sevrage établie dans les sources consultées."],
    ["Terbinafine", "Lamisil / Fungster", "Antifongique allylamine", "Orale · 250 mg/j chez l’adulte pour les indications du RCP. Ongles · souvent 6 semaines aux mains, 12 semaines aux pieds. Les formes cutanées ont leurs propres schémas.", "Orale · bilan hépatique avant traitement, contrôle à 4–6 semaines. Ictère ou urines foncées → avis rapide. Inhibiteur du CYP2D6 · vérifier flécaïnide et tricycliques.", "66387487", "Pas d’ajustement standard au sevrage dans les sources consultées. Identifier en priorité la voie et la présentation."],
    ["Zolmitriptan", "Zomig", "Triptan", "Crise de migraine · 2,5 mg/prise. Si la douleur revient après soulagement, espacer de ≥2 h. Plafond général 10 mg/24 h, réduit dans certains cas.", "Vérifier terrain cardiovasculaire, autres triptans, dérivés de l’ergot, fonction hépatique et fréquence des prises.", "68232350", "Métabolisme via CYP1A2. Le RCP ne prévoit pas d’adaptation propre au sevrage."],
    ["Méthadone", "Méthadone AP-HP", "Agoniste opioïde µ", "Substitution aux opioïdes · sirop, première dose en initiation spécialisée habituellement 20–40 mg selon évaluation. Entretien individualisé, généralement une prise/j.", "Vérifier interruptions, dose et fractionnement. Accumulation, QT long et sédatifs. Patient difficile à réveiller ou respiration lente → 15/112.", "61687452", "Évaluer vigilance et respiration si la tolérance change et contacter l’équipe d’addictologie."],
    ["Erlotinib", "Tarceva", "Inhibiteur de tyrosine kinase de l’EGFR", "CBNPC selon indication · 150 mg/j. Pancréas métastatique avec gemcitabine · 100 mg/j. À prendre ≥1 h avant ou ≥2 h après un repas.", "Vérifier les IPP. Surveiller rash et diarrhée. Dyspnée nouvelle ou aggravée → évaluation rapide.", ema("tarceva"), "Informer l’oncologue à l’arrêt ou à la reprise, surtout si la posologie avait été adaptée au tabagisme."],
    ["Paroxétine", "Deroxat", "ISRS · inhibiteur puissant du CYP2D6", "Dépression · 20 mg/j. TOC · début 20 mg/j, cible 40 mg/j. Trouble panique · début 10 mg/j, cible 40 mg/j.", "Vérifier notamment le tamoxifène et les substrats CYP2D6 à marge étroite. Symptômes de discontinuation si arrêt brutal.", "60160707"],
    ["Fluoxétine", "Prozac", "ISRS · inhibiteur puissant du CYP2D6", "Dépression et TOC · début 20 mg/j. Boulimie · 60 mg/j en complément de la psychothérapie.", "Demi-vie longue · interactions prolongées après arrêt. Laisser au moins 5 semaines avant l’instauration d’un IMAO irréversible non sélectif.", "60935279"],
    ["Sertraline", "Zoloft", "ISRS", "Dépression et TOC · départ 50 mg/j. Trouble panique, anxiété sociale ou ESPT · 25 mg/j puis 50 mg/j après une semaine. Max. 200 mg/j selon réponse.", "Repérer effets digestifs, hyponatrémie et risque hémorragique si AINS ou anticoagulant.", "60155788"],
    ["Escitalopram", "Seroplex", "ISRS", "Dépression · 10 mg/j, max. 20 mg/j selon réponse. Trouble panique · 5 mg/j la première semaine, puis 10 mg/j.", "Vérifier le risque de QT long et les limites de dose chez la personne âgée ou en cas d’atteinte hépatique.", "67219535"],
    ["Venlafaxine", "Effexor LP", "IRSNa", "Dépression, anxiété généralisée ou anxiété sociale · départ usuel 75 mg/j en LP. Trouble panique · 37,5 mg/j pendant 7 jours puis 75 mg/j.", "Contrôler la TA et le pouls en cas d’augmentation. Diminution progressive à l’arrêt.", "61403425"],
    ["Rispéridone", "Risperdal", "Antipsychotique atypique", "Schizophrénie adulte · 2 mg/j à J1 puis possibilité de 4 mg/j à J2, adaptation ultérieure sur la tolérance.", "Effets extrapyramidaux, hyperprolactinémie et orthostatisme. Vérifier le terrain rénal et les inhibiteurs du CYP2D6.", "60260497"],
    ["Aripiprazole", "Abilify", "Antipsychotique atypique · agoniste partiel D₂", "Schizophrénie adulte · 10 ou 15 mg/j au départ et 15 mg/j en entretien. Épisode maniaque · départ 15 mg/j en monothérapie.", "Rechercher akathisie et troubles du contrôle des impulsions. Vérifier CYP2D6/CYP3A4 et distinguer formes orales et injectables.", ema("abilify")],
    ["Quétiapine", "Xeroquel LP", "Antipsychotique atypique", "LP · schizophrénie ou manie, 300 mg à J1 puis 600 mg à J2. Dépression bipolaire · 50, 100, 200 puis 300 mg de J1 à J4. Les schémas des autres formes diffèrent.", "LP en une prise, comprimé entier, vérifier les consignes de repas du RCP. Somnolence, orthostatisme et bilan métabolique. Contre-indication avec inhibiteurs puissants du CYP3A4.", "67101782"],
    ["Lévodopa + bensérazide", "Modopar", "Dopathérapie + inhibiteur périphérique de la DDC", "Parkinson · initiation et titration individualisées. Vérifier les mg de lévodopa ET de bensérazide, la forme et l’horaire de chaque prise.", "Fluctuations, dyskinésies, orthostatisme. Demander comment les repas influencent la prise et vérifier la consigne de la forme. Éviter l’arrêt brutal.", "65122219"],
    ["Lévodopa + carbidopa", "Sinemet", "Dopathérapie + inhibiteur périphérique de la DDC", "Parkinson · titration selon l’effet. Vérifier les deux dosages et distinguer immédiat et LP.", "Respecter les horaires. Repérer fins de dose et dyskinésies. Réévaluer avant tout changement de forme.", "69606865"],
    ["Rotigotine", "Neupro", "Agoniste dopaminergique transdermique", "Parkinson · début habituel 2 mg/24 h au stade précoce ou 4 mg/24 h au stade avancé. Une application quotidienne.", "Retirer l’ancien patch, alterner les sites et éviter une source de chaleur sur le dispositif. Vérifier somnolence et troubles des impulsions.", ema("neupro")],
    ["Rasagiline", "Azilect", "IMAO-B", "Parkinson · 1 mg/j, seule ou associée à la lévodopa.", "Vérifier les interactions, notamment autres IMAO et péthidine (CI), ainsi que toute nouvelle automédication.", ema("azilect")],
  ].map(([name, brand, family, dose, reflex, source, tobacco]) => ({ name, brand, family, dose, reflex, source: ref(source), tobacco }));

  // Rectangles repérés sur les images originales ramenées à 1 100 px de large.
  const maps = [
    {
      id: "ph3-antidepresseurs", asset: "antidepresseurs", title: "Antidépresseurs · carte PH3",
      source: "UE Neuropsy · Dépression / Bipolaire 2025, p. 1 · Traitement de la dépression",
      width: 1100, height: 435,
      spots: [
        ["Duloxétine", 259, 1, 81, 39], ["Venlafaxine", 252, 86, 88, 42],
        ["Clomipramine", 0, 192, 120, 42], ["Imipramine", 84, 349, 83, 43],
        ["Escitalopram", 424, 316, 82, 41], ["Fluoxétine", 471, 393, 72, 42],
        ["Paroxétine", 635, 315, 80, 42], ["Sertraline", 660, 247, 71, 41],
        ["Miansérine", 1015, 159, 83, 26], ["Mirtazapine", 1021, 200, 74, 44],
      ],
      prompts: [
        ["Deux ISRS sont de puissants inhibiteurs du CYP2D6. Où sont-ils sur la carte ?", "Dans la branche violette des ISRS · fluoxétine (Prozac) et paroxétine (Deroxat). Vérifier l’association avec le tamoxifène et les autres substrats sensibles."],
        ["Cymbalta apparaît sur une ordonnance à 60 mg/j. Quelles indications peux-tu évoquer ?", "Dépression, douleur neuropathique diabétique ou anxiété généralisée. Vérifier l’indication et chercher notamment une association avec la ciprofloxacine ou la fluvoxamine."],
        ["Sur la branche verte, quelle DCI correspond à Norset ?", "Mirtazapine. La miansérine occupe une case distincte. Relier la mirtazapine à la somnolence et à la prise de poids."],
      ],
    },
    {
      id: "ph3-antipsychotiques", asset: "antipsychotiques", title: "Antipsychotiques · carte PH3",
      source: "UE Neuropsychiatrie · Schizophrénie 2025, p. 10",
      width: 1100, height: 462,
      spots: [
        ["Olanzapine", 729, 15, 103, 45], ["Olanzapine", 633, 68, 131, 47], ["Olanzapine", 843, 24, 84, 47],
        ["Clozapine", 960, 174, 85, 47], ["Quétiapine", 937, 47, 108, 46],
        ["Rispéridone", 921, 285, 96, 48], ["Aripiprazole", 795, 372, 96, 46],
      ],
      prompts: [
        ["Une personne sous Leponex passe de 20 cigarettes par jour aux patchs. Que fais-tu ?", "Dater l’arrêt, chercher somnolence, confusion et constipation. Contacter rapidement l’équipe de psychiatrie pour la surveillance et la clozapinémie. Le patch ne maintient pas l’induction liée à la fumée."],
        ["Quel suivi cherches-tu sous olanzapine ? Et sous clozapine ?", "Olanzapine · poids, glycémie et lipides. Clozapine · ajouter le suivi des PNN, et vérifier notamment constipation et symptômes d’infection."],
      ],
    },
    {
      id: "ph3-antiparkinsoniens", asset: "antiparkinsoniens", title: "Parkinson · carte PH3",
      source: "UE Neuropsy · Parkinson 2025, p. 2 · Traitement",
      width: 1100, height: 593,
      spots: [
        ["Lévodopa + bensérazide", 120, 0, 132, 47], ["Lévodopa + carbidopa", 124, 160, 123, 47],
        ["Ropinirole", 417, 425, 78, 47], ["Rotigotine", 425, 350, 93, 47], ["Rasagiline", 961, 330, 81, 47],
      ],
      prompts: [
        ["Requip et Neupro sont sur la même branche. Quelle question poses-tu sur leur tolérance ?", "Rechercher endormissements soudains, hallucinations, orthostatisme et changements de comportement (jeu, achats, hypersexualité). Vérifier aussi la forme pour Requip et la technique de pose pour Neupro."],
        ["Une ordonnance remplace Modopar par Sinemet. Que compares-tu ?", "Précurseur commun, inhibiteurs périphériques différents. Vérifier présentation, dose de lévodopa, dose du second composant et horaires, puis clarifier le changement en cas de doute."],
      ],
    },
  ];

  return { drugs, maps };
})();
