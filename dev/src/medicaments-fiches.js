/* Fiches de révision rédigées à partir des RCP des présentations indiquées. */
const FICHES_INDIVIDUELLES = Object.fromEntries([
  ["macrogol", "Laxatif osmotique", "69298346", [
    ["Indications", "Forlax 10 g traite la constipation symptomatique à partir de 8 ans."],
    ["Posologie et administration", "1 à 2 sachets par jour, de préférence le matin. Dissoudre chaque sachet dans de l’eau. Adapter la prise à l’effet, généralement obtenu en 24 à 48 h."],
    ["Contre-indications et vigilance", "Rechercher une occlusion, une perforation, une maladie inflammatoire intestinale sévère ou une douleur abdominale inexpliquée."],
    ["Conseils de délivrance", "La présentation à 10 g n’est pas celle du jeune enfant. Chez l’enfant, réévaluer si le traitement devait dépasser trois mois."],
  ]],
  ["baclofene", "Antispastique", "60304050", [
    ["Indications", "Spasticité d’origine médullaire ou cérébrale, notamment dans la sclérose en plaques."],
    ["Posologie", "Pour Lioresal oral, la dose est augmentée progressivement et ajustée à l’effet et à la tolérance. Vérifier la fonction rénale et le schéma indiqué sur l’ordonnance."],
    ["Vigilance et délivrance", "Somnolence, faiblesse et chutes. Alcool et autres sédatifs peuvent majorer la dépression centrale. Sauf situation d’urgence gérée médicalement, éviter l’arrêt brutal."],
  ]],
  ["mycophenolate mofetil", "Immunosuppresseur antipurine", "https://www.ema.europa.eu/en/medicines/human/EPAR/cellcept", [
    ["Indications", "Prévention du rejet après transplantation rénale, cardiaque ou hépatique, avec les autres immunosuppresseurs du protocole."],
    ["Posologie", "La dose dépend du greffon, de l’âge et de la présentation. Valider le schéma du centre greffeur, notamment lors du passage gélules–suspension."],
    ["Vigilance", "Risque d’infection grave, toxicité hématologique et risque tératogène majeur. Vérifier le suivi biologique et les mesures de prévention de la grossesse."],
    ["Conseils de délivrance", "Recontacter l’équipe de greffe avant toute modification du traitement. Une grossesse ou un projet de grossesse nécessite un avis spécialisé sans délai."],
  ]],
  ["tacrolimus", "Immunosuppresseur inhibiteur de la calcineurine", "68330403", [
    ["Indications", "Après greffe, Prograf prévient le rejet et peut traiter un rejet résistant à d’autres immunosuppresseurs."],
    ["Posologie", "Adapter au type de greffe, au protocole et aux concentrations sanguines. Les formes immédiates et prolongées suivent des schémas distincts."],
    ["Interactions et vigilance", "Vérifier notamment les inhibiteurs ou inducteurs du CYP3A, le pamplemousse, la fonction rénale et la kaliémie."],
    ["Conseils de délivrance", "Vérifier le nom, le dosage et le type de libération sur chaque boîte. Une substitution entre formes immédiate et prolongée doit être encadrée par l’équipe de greffe."],
  ]],
  ["adapalene", "Rétinoïde topique", "69718483", [
    ["Indications", "Differine 0,1 % crème traite l’acné, notamment la composante comédonienne."],
    ["Posologie et administration", "Une fine application le soir sur les lésions, après nettoyage doux et séchage. Éviter les yeux et les lèvres."],
    ["Contre-indications", "Grossesse ou projet de grossesse, hypersensibilité au produit."],
    ["Conseils de délivrance", "Prévenir d’une irritation initiale et du délai de plusieurs semaines avant amélioration. Espacer si l’irritation l’exige, selon le conseil du prescripteur ou du pharmacien."],
  ]],
  ["adapalene + peroxyde de benzoyle", "Rétinoïde et peroxyde topiques", "60972530", [
    ["Indications", "Epiduo 0,1 %/2,5 % traite l’acné avec comédons, papules ou pustules à partir de 9 ans."],
    ["Posologie", "Une fine couche le soir sur l’ensemble de la zone acnéique, peau propre et sèche."],
    ["Contre-indications", "Grossesse ou projet de grossesse, hypersensibilité."],
    ["Conseils de délivrance", "Éviter yeux et lèvres. Le peroxyde peut décolorer les tissus. En cas d’irritation, envisager une crème non comédogène et un espacement des applications."],
  ]],
  ["amorolfine", "Antifongique local", "66895425", [
    ["Indications", "Loceryl 5 % est utilisé pour les mycoses de l’ongle sans atteinte de sa matrice."],
    ["Posologie", "Appliquer le vernis une à deux fois par semaine sur l’ongle atteint et poursuivre selon le RCP jusqu’à la repousse saine."],
    ["Conseils de délivrance", "Montrer comment limer et nettoyer l’ongle, puis appliquer le vernis. Garder les limes utilisées sur les ongles atteints à part."],
    ["Vigilance", "Orienter pour une atteinte matricielle ou étendue. Contre-indiqué en cas d’hypersensibilité au produit."],
  ]],
  ["benzoate de benzyle", "Antiparasitaire local", "69516026", [
    ["Indications", "Ascabiol 10 % traite la gale et la trombidiose à partir de 1 mois."],
    ["Posologie", "Gale : deux traitements à J0 et J8. Le nombre de couches et le temps de contact dépendent notamment de l’âge. Utiliser le tableau du RCP pour l’enfant."],
    ["Conseils de délivrance", "Expliquer le traitement du linge et la prise en charge coordonnée des contacts. Tenir le produit à l’écart des muqueuses."],
    ["Contre-indications", "Hypersensibilité au benzoate de benzyle, à l’un des excipients, à l’acide benzoïque ou à l’alcool benzylique."],
  ]],
  ["permethrine", "Antiparasitaire local", "61712553", [
    ["Indications", "Topiscab 5 % traite la gale à partir de l’âge de 2 mois."],
    ["Posologie", "Deux applications, la seconde en général une semaine après la première. Quantité adaptée à l’âge. Suivre le RCP pour les zones à couvrir et le temps de contact."],
    ["Contre-indications", "Hypersensibilité à la perméthrine, aux pyréthrines ou aux excipients."],
    ["Conseils de délivrance", "Expliquer le traitement des contacts et du linge. Vérifier la formulation, car les produits pour la gale et pour les poux ont des modalités différentes."],
  ]],
  ["ciclopirox", "Antifongique local", "62628179", [
    ["Indications", "Myconail 80 mg/g traite certaines mycoses unguéales légères à modérées sans atteinte matricielle, chez l’adulte."],
    ["Posologie", "Appliquer le vernis en couche mince une fois par jour après lavage et séchage, sur l’ongle et la peau immédiatement adjacente selon la notice."],
    ["Vigilance et conseils", "Ce vernis n’est pas utilisé avant 18 ans selon ce RCP. Orienter en cas d’atteinte matricielle ou de doute diagnostique."],
  ]],
  ["chlorhexidine", "Antiseptique local", "67960413", [
    ["Indications", "Eludrilperio 0,20 % est un bain de bouche d’appoint en odontostomatologie. Les solutions cutanées comme Diaseptyl 0,5 % ont d’autres usages."],
    ["Posologie pour le bain de bouche", "10 mL deux fois par jour. Le traitement dure habituellement sept jours. Demander un avis si les symptômes persistent au-delà de cinq jours."],
    ["Contre-indications et conseils", "Eludrilperio est contre-indiqué avant 6 ans. Utiliser localement et recracher. Vérifier la concentration et la voie exactes à chaque délivrance."],
  ]],
  ["paracetamol + codeine", "Antalgique associant un opioïde et du paracétamol", "66003374", [
    ["Indications", "Dafalgan Codéine 500 mg/30 mg traite certaines douleurs aiguës modérées insuffisamment soulagées par un antalgique non opioïde seul."],
    ["Posologie", "Adapter au poids et à l’âge selon le tableau du RCP, avec au moins six heures entre les prises dans le schéma usuel. Compter la totalité du paracétamol pris, y compris les autres spécialités."],
    ["Contre-indications et interactions", "Avant 12 ans, pendant l’allaitement et en cas d’insuffisance respiratoire, notamment. Vérifier le cumul d’opioïdes, de sédatifs et d’alcool."],
    ["Conseils de délivrance", "Expliquer la durée courte, la somnolence, la constipation et les signes de dépression respiratoire. Vérifier les conditions de prescription de cette présentation."],
  ]],
  ["lidocaine prilocaine", "Anesthésiques locaux de type amide", "63396602", [
    ["Indications", "Emla 5 % crème anesthésie localement la peau avant un geste superficiel, notamment une ponction. Le RCP prévoit d’autres indications avec des modalités propres."],
    ["Posologie", "Quantité, zone et temps de pose dépendent du geste et de l’âge. Pour une petite intervention cutanée à partir de 12 ans, le RCP indique 2 g ou environ 1,5 g/10 cm² pour 1 à 5 h."],
    ["Contre-indications et vigilance", "Rechercher une allergie aux anesthésiques locaux de type amide. Chez le nourrisson, contrôler les restrictions d’âge, l’exposition aux médicaments méthémoglobinisants et les limites de dose."],
  ]],
  ["nefopam", "Antalgique non opioïde", "62580656", [
    ["Indications", "Acupan 20 mg/2 mL traite les douleurs aiguës, notamment postopératoires."],
    ["Posologie et administration", "Pour cette ampoule, le RCP prévoit 20 mg en IM profonde ou en perfusion IV lente. Les intervalles diffèrent selon la voie. Plafond de 120 mg sur 24 h."],
    ["Contre-indications", "Moins de 15 ans, antécédents convulsifs, risque de rétention urinaire ou de glaucome par fermeture de l’angle, hypersensibilité."],
    ["Conseils de délivrance", "Vérifier la voie prescrite. Rechercher notamment nausées, vertiges et sueurs. L’ampoule est une solution injectable."],
  ]],
  ["acide folique", "Vitamine B9", "64732689", [
    ["Indications", "Spéciafoldine 0,4 mg est utilisée en prévention primaire des anomalies de fermeture du tube neural lors d’un projet de grossesse."],
    ["Posologie", "0,4 mg chaque jour, en commençant dès le désir de grossesse pour couvrir au moins quatre semaines avant la conception et huit semaines après."],
    ["Conseils de délivrance", "Vérifier la force du comprimé. Les antécédents d’anomalie de fermeture du tube neural ou certains antiépileptiques appellent un schéma différent évalué médicalement."],
  ]],
  ["sacubitril + valsartan", "Inhibiteur de la néprilysine et antagoniste de l’angiotensine II", "https://www.ema.europa.eu/fr/medicines/human/EPAR/entresto", [
    ["Indications", "Chez l’adulte, Entresto traite l’insuffisance cardiaque chronique symptomatique à fraction d’éjection réduite."],
    ["Posologie", "Deux prises quotidiennes. La dose de départ et sa titration dépendent notamment de la tension, de la fonction rénale et du traitement antérieur."],
    ["Contre-indications et interactions", "Association avec un IEC contre-indiquée. Attendre au moins 36 h après l’arrêt de l’IEC avant de débuter Entresto. Éviter le cumul avec un autre antagoniste de l’angiotensine II."],
    ["Surveillance et conseils", "Revoir tension, fonction rénale et kaliémie. Un gonflement de la face ou de la gorge nécessite une prise en charge urgente."],
  ]],
  ["valerate d estradiol + dienogest", "Contraceptif hormonal combiné multiphasique", "67361246", [
    ["Indications", "Qlaira est une contraception orale qui peut aussi traiter les règles abondantes sans cause organique lorsque la patiente souhaite cette contraception."],
    ["Posologie", "Un comprimé par jour dans l’ordre de la plaquette de 28 jours. Enchaîner la plaquette suivante sans pause."],
    ["Contre-indications et interactions", "Vérifier le risque thromboembolique et les inducteurs enzymatiques éventuellement associés."],
    ["Conseils de délivrance", "Pour un oubli, identifier le jour et la couleur du comprimé, puis appliquer le tableau propre à Qlaira. Vérifier les signes thromboemboliques à expliquer."],
  ]],
  ["fluticasone + salmeterol", "Corticoïde inhalé et bêta-2 agoniste de longue durée", "60569419", [
    ["Indications", "Seretide Diskus est un traitement de fond lorsque cette association est indiquée. Vérifier la pathologie et le dosage, qui ne couvrent pas tous les mêmes indications."],
    ["Posologie et administration", "Le schéma dépend du dosage et de la pathologie. Prendre aux horaires prescrits même si les symptômes s’améliorent. Le Diskus et l’aérosol-doseur s’utilisent différemment."],
    ["Conseils de délivrance", "Faire une démonstration du dispositif et rincer la bouche après chaque prise. Prévoir le médicament de secours prescrit pour la crise."],
  ]],
  ["acide azelaique", "Traitement dermatologique topique", "62749394", [
    ["Indications", "Finacea 15 % traite l’acné papulo-pustuleuse légère à modérée du visage et la rosacée papulo-pustuleuse."],
    ["Posologie", "Appliquer le gel sur les zones touchées matin et soir. Environ 0,5 g suffit pour le visage entier."],
    ["Contre-indications et conseils", "Hypersensibilité au produit. Éviter le contact avec les yeux et les muqueuses. Réévaluer en cas d’irritation persistante."],
  ]],
  ["cefixime", "Céphalosporine orale", "67393849", [
    ["Indications", "Oroken 200 mg est utilisé pour certaines infections à germes sensibles chez l’adulte et l’enfant de plus de 12 ans, selon les recommandations d’antibiothérapie."],
    ["Posologie", "Schéma habituel du comprimé : 200 mg toutes les 12 h. Vérifier l’indication et la fonction rénale, ainsi que la forme prescrite en pédiatrie."],
    ["Contre-indications et conseils", "Allergie au céfixime ou aux céphalosporines. Rechercher les antécédents de réaction aux bêta-lactamines et vérifier dose, durée et indication à la délivrance."],
  ]],
  ["docosanol", "Antiviral local", "66326694", [
    ["Indications", "Erazaban 100 mg/g traite les premiers signes d’une récidive d’herpès labial chez le patient immunocompétent de plus de 12 ans."],
    ["Posologie", "Appliquer une fine couche cinq fois par jour, en débutant dès les premiers signes. Poursuivre jusqu’à la guérison, au maximum dix jours."],
    ["Conseils de délivrance", "Consulter si l’épisode est atypique ou persiste. Éviter les yeux et vérifier l’absence d’hypersensibilité."],
  ]],
  ["ezetimibe + atorvastatine", "Inhibiteur de l’absorption du cholestérol et statine", "69289176", [
    ["Indications", "Liptruzet est utilisé dans certaines dyslipidémies lorsque l’association est appropriée et en prévention cardiovasculaire après syndrome coronarien aigu dans les conditions du RCP."],
    ["Posologie", "Une prise par jour. Le dosage d’atorvastatine est choisi selon le LDL, le risque cardiovasculaire et la tolérance."],
    ["Contre-indications et interactions", "Grossesse, allaitement, atteinte hépatique évolutive et association glécaprévir/pibrentasvir. Vérifier les autres médicaments qui augmentent l’exposition à l’atorvastatine."],
    ["Conseils de délivrance", "Rechercher les doublons avec une statine ou l’ézétimibe déjà délivré. Signaler des douleurs musculaires inexpliquées."],
  ]],
  ["metformine + sitagliptine", "Biguanide et inhibiteur de la DPP-4", "https://www.ema.europa.eu/en/medicines/human/EPAR/janumet", [
    ["Indications", "Janumet est utilisé dans le diabète de type 2 lorsque la metformine seule ne suffit pas ou en relais des deux substances déjà prises ensemble, selon le RCP."],
    ["Posologie et administration", "En général deux prises avec les repas. Vérifier la fonction rénale et le dosage de metformine déjà utilisé avant de choisir la présentation."],
    ["Vigilance et interactions", "Rechercher une déshydratation, un contexte d’acidose lactique ou une injection de contraste iodé prévue. Vérifier la fonction rénale et le risque d’hypoglycémie si une insuline ou un sulfamide est associé."],
  ]],
  ["fludrocortisone", "Minéralocorticoïde", "64199305", [
    ["Indications", "Flucortac est utilisé en substitution dans l’insuffisance corticosurrénale avec un glucocorticoïde, ou dans certaines hypotensions orthostatiques neurogènes."],
    ["Posologie", "En substitution, 50 à 200 microgrammes par jour chez l’adulte selon le RCP. Le schéma d’hypotension neurogène et les schémas pédiatriques ont leurs propres modalités."],
    ["Surveillance et conseils", "Vérifier tension, kaliémie, natrémie et œdèmes. Confirmer le dosage en microgrammes et l’indication sur l’ordonnance."],
  ]],
  ["oxomemazine", "Antihistaminique H1 sédatif", "62982231", [
    ["Indications", "Toplexil sirop traite brièvement certaines toux sèches gênantes. Vérifier le caractère non productif de la toux."],
    ["Posologie", "Pour le sirop à 0,33 mg/mL chez l’adulte : 10 mL par prise, jusqu’à quatre prises par jour, avec au moins quatre heures d’intervalle. Chez l’enfant, se reporter au tableau par poids."],
    ["Contre-indications", "Avant 2 ans, antécédent d’agranulocytose, risque de glaucome par fermeture de l’angle ou de rétention urinaire, notamment."],
    ["Interactions et conseils", "Vérifier les sédatifs, l’alcool, la cabergoline et le quinagolide. Prévenir d’une somnolence et éviter les doublons antitussifs."],
  ]],
  ["biseptine", "Antiseptique cutané", "61837560", [
    ["Indications", "Biseptine est notamment utilisée pour l’antisepsie de plaies peu profondes."],
    ["Posologie et administration", "Sur peau lésée, le schéma habituel est une application deux fois par jour. Pour la préparation de la peau saine, le RCP décrit deux applications successives."],
    ["Contre-indications et conseils", "Rechercher une allergie notamment à la chlorhexidine. Éviter les yeux et les muqueuses et ne pas introduire dans une oreille avec perforation tympanique."],
  ]],
  ["diclofenac gel", "Anti-inflammatoire non stéroïdien local", "63855240", [
    ["Indications", "Voltarène Emulgel 1 % traite notamment un traumatisme bénin à partir de 15 ans. L’arthrose douloureuse nécessite un avis médical préalable."],
    ["Posologie", "Pour une contusion ou entorse bénigne : 2 à 3 applications par jour, pendant quatre jours au plus en automédication. La fréquence diffère dans d’autres indications."],
    ["Contre-indications et conseils", "Ne pas appliquer sur peau lésée. Contre-indiqué dès 24 semaines d’aménorrhée, en cas d’allergie ou de réaction asthmatique aux AINS, et avant 15 ans pour cette présentation."],
  ]],
  ["alginates + bicarbonate carbonate de calcium", "Traitement local du reflux", "66116589", [
    ["Indications", "Gaviscon en sachet traite les symptômes du reflux gastro-œsophagien."],
    ["Posologie et administration", "Schéma habituel au-delà de 12 ans : un sachet après chacun des trois repas principaux, éventuellement un au coucher."],
    ["Interactions et conseils", "Espacer des autres médicaments oraux selon la notice. Vérifier la teneur en sodium en cas de régime hyposodé et orienter si les symptômes persistent."],
  ]],
  ["fer + acide folique", "Supplémentation en fer et vitamine B9", "64875192", [
    ["Indications", "Tardyferon B9 prévient les carences en fer et en acide folique pendant la grossesse lorsque l’alimentation ne suffit pas. Pour prévenir les anomalies du tube neural, utiliser le schéma d’acide folique prévu à cet effet."],
    ["Posologie", "Un comprimé par jour pendant les deux derniers trimestres, soit 50 mg de fer élément et 350 µg d’acide folique."],
    ["Contre-indications et conseils", "Surcharge en fer. Avaler entier avec de l’eau. Vérifier les interactions du fer avec les médicaments oraux, notamment la lévothyroxine."],
  ]],
  ["ethinylestradiol + levonorgestrel 2e generation", "Contraceptif hormonal combiné", "66819566", [
    ["Indication", "Contraception orale. Leeloo est une association d’éthinylestradiol et de lévonorgestrel."],
    ["Posologie", "Pour la plaquette Leeloo de 21 comprimés : un comprimé par jour puis sept jours d’arrêt. La version Leeloo Continu suit le calendrier de sa propre plaquette."],
    ["Vigilance et délivrance", "Vérifier risque thromboembolique et inducteurs enzymatiques. En cas d’oubli, identifier la présentation et la semaine de la plaquette avant d’expliquer la conduite à tenir."],
  ]],
  ["euphytose", "Médicament traditionnel à base de plantes", "68171068", [
    ["Indications", "Stress léger et aide au sommeil à partir de 12 ans, sur la base de l’usage traditionnel."],
    ["Posologie", "Pour le sommeil : un comprimé au dîner et un au coucher chez l’adulte, ou un seul au dîner chez l’adolescent à partir de 12 ans. Le schéma du stress léger est différent."],
    ["Vigilance et conseils", "Vérifier hypersensibilité et somnolence. Demander un avis si les symptômes persistent après deux semaines."],
  ]],
  ["guronsan", "Traitement d’appoint de l’asthénie fonctionnelle", "61889660", [
    ["Indications", "Traitement d’appoint de la fatigue fonctionnelle de l’adulte."],
    ["Posologie", "Dissoudre un comprimé le matin et un à midi dans l’eau. Éviter la prise après 16 h. Traitement limité à deux semaines."],
    ["Vigilance et conseils", "Prendre en compte les autres sources de caféine. Vérifier les antécédents de lithiase et les interactions, notamment avec l’énoxacine."],
  ]],
  ["septeal", "Antiseptique cutané", "66795478", [
    ["Indications", "Antisepsie des plaies, traitement d’appoint de certaines affections cutanées, ou antisepsie avant un petit geste chirurgical selon le RCP."],
    ["Posologie et administration", "Appliquer pur deux fois par jour par badigeonnage, sans rinçage."],
    ["Contre-indications et conseils", "Éviter notamment yeux, oreilles et muqueuses. Utiliser uniquement sur la peau."],
  ]],
  ["ginkor fort", "Veinotonique", "66043002", [
    ["Indications", "Soulagement des symptômes de l’insuffisance veino-lymphatique et de la crise hémorroïdaire."],
    ["Posologie", "Jambes lourdes : une gélule matin et soir chez l’adulte. Crise hémorroïdaire : 3 à 4 gélules par jour pendant sept jours, réparties avec les repas."],
    ["Contre-indications et conseils", "Hyperthyroïdie et IMAO en raison de l’heptaminol. Orienter en cas de symptômes persistants ou de saignement inexpliqué."],
  ]],
  ["finerenone", "Antagoniste non stéroïdien du récepteur minéralocorticoïde", "https://www.ema.europa.eu/en/medicines/human/EPAR/kerendia", [
    ["Indications", "Chez l’adulte, maladie rénale chronique avec albuminurie associée au diabète de type 2. Le RCP européen inclut aussi l’insuffisance cardiaque chronique avec **FEVG ≥ 40 %**."],
    ["Posologie et surveillance", "Une prise par jour. La dose dépend de l’indication, du **DFG et de la kaliémie**. Vérifier ces paramètres à l’initiation et au suivi."],
    ["Vigilance", "Rechercher une hyperkaliémie, la maladie d’Addison et les inhibiteurs puissants du CYP3A4."],
  ]],
  ["ivabradine", "Inhibiteur du courant If", "https://www.ema.europa.eu/en/medicines/human/EPAR/procoralan", [
    ["Indications", "Certains angors stables et certaines insuffisances cardiaques chroniques. Vérifier le **rythme sinusal** et le seuil de fréquence propre à l’indication."],
    ["Posologie", "Habituellement 5 mg deux fois par jour au repas à l’initiation chez l’adulte. Selon l’âge et la fréquence, le RCP prévoit d’autres schémas."],
    ["Vigilance", "Rechercher les bradycardisants associés et les interactions CYP3A4. Réévaluer en cas de bradycardie symptomatique."],
  ]],
  ["alirocumab", "Anticorps anti-PCSK9", "https://www.ema.europa.eu/en/documents/product-information/praluent-epar-product-information_en.pdf", [
    ["Indications", "Réduction du LDL dans certaines hypercholestérolémies et du risque cardiovasculaire dans l’athérosclérose établie, selon l’indication."],
    ["Posologie", "Selon la décision médicale et le dosage choisi : 75 ou 150 mg toutes les deux semaines, ou 300 mg toutes les quatre semaines, par voie sous-cutanée."],
    ["Délivrance", "Vérifier **dose, intervalle**, dispositif d’injection et conservation selon la notice."],
  ]],
  ["evolocumab", "Anticorps anti-PCSK9", "https://www.ema.europa.eu/fr/documents/product-information/repatha-epar-product-information_fr.pdf", [
    ["Indications", "Certaines hypercholestérolémies et maladies cardiovasculaires athéroscléreuses."],
    ["Posologie", "Dans l’hypercholestérolémie primaire, 140 mg toutes les deux semaines ou 420 mg chaque mois, en sous-cutané. Le schéma de la forme familiale homozygote est distinct."],
    ["Délivrance", "Vérifier **indication, dispositif et intervalle** et expliquer la conservation."],
  ]],
  ["inclisiran", "ARN interférent réduisant la synthèse de PCSK9", "https://www.ema.europa.eu/fr/documents/product-information/leqvio-epar-product-information_fr.pdf", [
    ["Indications", "Hypercholestérolémie primaire ou dyslipidémie mixte chez l’adulte selon le RCP. L’indication pédiatrique concerne l’hypercholestérolémie familiale hétérozygote à partir de 12 ans."],
    ["Posologie", "**284 mg sous-cutanés**, puis deuxième dose à trois mois, puis tous les six mois. Administration par un professionnel de santé."],
    ["Conseils", "Vérifier le calendrier et la conduite prévue par le RCP en cas de retard."],
  ]],
  ["acide bempedoique", "Inhibiteur de l’ATP-citrate lyase", "https://www.ema.europa.eu/en/medicines/human/EPAR/nilemdo", [
    ["Indications", "Certaines hypercholestérolémies et dyslipidémies mixtes de l’adulte, ou réduction du risque cardiovasculaire dans les populations prévues par le RCP."],
    ["Posologie", "Une prise orale quotidienne. Vérifier le schéma associé aux autres hypolipémiants."],
    ["Vigilance", "Vérifier les interactions avec les statines, en particulier la simvastatine. Surveiller **hyperuricémie et goutte**."],
  ]],
  ["icosapent ethyl", "Dérivé purifié de l’acide eicosapentaénoïque", "https://www.ema.europa.eu/en/medicines/human/EPAR/vazkepa", [
    ["Indications", "En complément d’une statine chez certains adultes à risque cardiovasculaire avec des triglycérides élevés."],
    ["Posologie", "Vazkepa : deux capsules de 998 mg deux fois par jour, pendant ou après un repas."],
    ["Vigilance", "Rechercher **risque de saignement et fibrillation atriale**. Vérifier l’allergie au soja."],
  ]],
  ["thiocolchicoside", "Myorelaxant", "68086109", [
    ["Contre-indication et projet de conception", "**Éviter toute conception pendant le traitement par voie orale ou intramusculaire.** Une contraception efficace est indispensable pendant le traitement et doit être poursuivie après la dernière dose : **1 mois chez la femme** et **3 mois chez l’homme**. En cas de projet de conception pendant ce délai, faire revoir le traitement avec le prescripteur."],
    ["Contre-indications pendant la grossesse et l’allaitement", "**Grossesse et allaitement.** Le traitement est aussi contre-indiqué chez la femme ou l’homme en âge de procréer sans contraception efficace, ainsi qu’en cas d’hypersensibilité au produit ou à la colchicine."],
  ]],
].map(([key, classe, source, points]) => [key, {
  classe,
  url: /^\d+$/.test(source) ? `https://base-donnees-publique.medicaments.gouv.fr/medicament/${source}/extrait` : source,
  points,
}]));
