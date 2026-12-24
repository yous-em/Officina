// Situations pédagogiques originales. Les références ne valident que ces points.
const VIGILANCES = {
  methotrexate: {
    sources: [["EMA · Prévenir les erreurs de fréquence", "https://www.ema.europa.eu/en/medicines/human/referrals/methotrexate-containing-medicinal-products"]],
    situations: [
      ["« Pour mon psoriasis, je prends les comprimés tous les matins ? »",
       "Non. Dans les maladies inflammatoires (psoriasis, polyarthrite rhumatoïde, maladie de Crohn), la prise est **hebdomadaire**. Vérifier l’indication et la prescription. En cas de discordance, clarifier avec le prescripteur avant délivrance. En oncologie, vérifier le protocole spécifique.",
       "À chaque délivrance, faire reformuler le jour choisi et la dose. Inscrire le jour en toutes lettres sur la boîte et rappeler de présenter la carte patient."],
      ["« J’en ai pris hier et aujourd’hui au lieu d’une fois par semaine. Je me sens bien. »",
       "**Faire évaluer immédiatement le surdosage suspecté**, même sans symptôme. Ne pas attendre la prochaine prise. Préciser le dosage, les quantités et les horaires.",
       "Ulcérations buccales, mal de gorge, fièvre, vomissements, diarrhée, éruption, saignement ou faiblesse inhabituelle nécessitent un avis médical immédiat."]
    ]
  },
  fluoropyr: {
    sources: [["ANSM · Uracilémie et délivrance", DATA.SRC.ansmDpd.url],
      ["EMA · Déficit en DPD et voies concernées", "https://www.ema.europa.eu/en/news/ema-recommendations-dpd-testing-prior-treatment-fluorouracil-capecitabine-tegafur-flucytosine"]],
    situations: [
      ["« La prise de sang est faite. Je peux commencer la capécitabine ? »",
       "Vérifier sur l’ordonnance la mention **« résultats uracilémie pris en compte »**. Un prélèvement seul ne suffit pas. Si la mention manque, suspendre la délivrance et joindre le prescripteur.",
       "Un déficit en DPD expose à une toxicité grave. Déficit complet connu : capécitabine et 5-FU systémique contre-indiqués. Déficit partiel : l’équipe d’oncologie évalue une réduction de la dose initiale et renforce la surveillance."],
      ["Une crème au fluorouracile exige-t-elle le même dépistage ?",
       "**Non**, les recommandations de dépistage avant 5-FU systémique ne s’appliquent pas à la voie cutanée, dont l’absorption systémique est très faible.",
       "Distinguer voie et indication avant d’appliquer la règle. Vérifier les précautions du RCP de la crème."]
    ]
  },
  fq: {
    sources: [["EMA · Restrictions et effets indésirables persistants", "https://www.ema.europa.eu/en/medicines/human/referrals/quinolone-fluoroquinolone-containing-medicinal-products"]],
    situations: [
      ["« Depuis la lévofloxacine, mon tendon d’Achille me fait mal. Je termine la boîte ? »",
       "**Arrêter la fluoroquinolone**, mettre la zone douloureuse au repos et contacter immédiatement le médecin pour évaluation et éventuel relais.",
       "Une atteinte tendineuse peut survenir dès les deux premiers jours ou plusieurs mois après l’arrêt. Risque accru avec l’âge, une insuffisance rénale, une greffe d’organe solide ou une corticothérapie. Éviter l’association aux corticoïdes."],
      ["« J’ai des brûlures et fourmillements nouveaux dans les pieds sous ciprofloxacine orale. »",
       "Évoquer une **neuropathie**. Arrêter la fluoroquinolone et joindre immédiatement le médecin pour limiter le risque de séquelles.",
       "Rechercher aussi un engourdissement, une douleur ou une faiblesse. Signaler tout antécédent d’effet grave sous quinolone ou fluoroquinolone avant une nouvelle prescription."]
    ]
  }
};

// Chaque source porte sur la spécialité et la situation citées.
for (const [classe,source,q,decision,conseil] of [
  ["macrolides","clari","« Je prends la simvastatine le soir. Si je prends la clarithromycine le matin, ça va ? »",
   "Non, décaler les prises ne lève pas la **contre-indication**. Risque de myopathie, voire de rhabdomyolyse.",
   "Contacter le prescripteur avant délivrance. Si la clarithromycine est indispensable, le RCP prévoit la suspension de la simvastatine pendant le traitement. Faire préciser au patient les dates d’arrêt et de reprise."],
  ["bb","biso","« Je suis fatigué depuis que je prends Cardensiel. Je l’arrête ce soir ? »",
   "Ne pas interrompre brutalement le bisoprolol sans indication médicale. L’insuffisance cardiaque peut s’aggraver.",
   "Préciser le début de la fatigue et la dernière augmentation de dose. Vérifier la fréquence cardiaque, la tension et les signes de décompensation. Faire réévaluer la tolérance par le prescripteur."],
  ["iec","rami","« Mes lèvres et ma langue gonflent depuis ce matin. Je prends du ramipril depuis des mois. »",
   "Évoquer un **angio-œdème** sous IEC. La bonne tolérance antérieure ne l’exclut pas. Appeler immédiatement le 15 ou le 112.",
   "Arrêter le ramipril, signaler le traitement aux secours et surveiller la respiration en attendant leur arrivée."],
  ["paracetamol","para","« J’ai pris des sachets contre le rhume et mes comprimés habituels. Je me sens bien. »",
   "Identifier les spécialités, dosages, horaires et quantités réellement prises. Rechercher un cumul de paracétamol.",
   "En cas de surdosage possible, demander immédiatement un avis médical urgent, même sans symptôme. Ne pas reprendre de paracétamol et garder les emballages."]
]) {
  const {label,url}=DATA.SRC[source];
  VIGILANCES[classe]={sources:[[label,url]], situations:[[q,decision,conseil]]};
}
