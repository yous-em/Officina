/* Interface. Rendu par chaînes HTML, un seul écouteur de clics délégué. */
(() => {
  const D = DATA, C = CORE;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const pct = (v) => (v === null || v === undefined ? "–" : v + " %");
  /* **texte** = information clé, mise en valeur. */
  const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<mark>$1</mark>");

  /* ---------- Sauvegarde locale ---------- */
  const KEY = "officina.v1";
  const vide = () => ({ v: 1, cards: {}, reviews: [], attempts: [], days: {}, pecRecall: {}, simulations: { active: null, copies: {}, sujets: {} }, custom: [], edits: {}, susp: {}, exams: [], maj: 0 });
  let store = vide(), stockageOk = true;
  try { const raw = localStorage.getItem(KEY); if (raw) store = Object.assign(vide(), JSON.parse(raw)); } catch (e) { stockageOk = false; }
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { stockageOk = false; } };
  /* Sauvegarde durable : copie dans l'espace privé du compte (capacité db), une écriture à la fois. */
  let nuage = null, ecrit = false, sale = false, etatNuage = "attente";
  const pousser = () => {
    if (!nuage) return; if (ecrit) { sale = true; return; }
    ecrit = true; sale = false;
    nuage.set(JSON.parse(JSON.stringify(store))).then(() => { etatNuage = "ok"; }, () => { etatNuage = "erreur"; }).then(() => { ecrit = false; if (sale) pousser(); });
  };
  const save = () => { store.maj = Date.now(); saveLocal(); pousser(); };
  const aDuContenu = (o) => !!(o && ((o.reviews || []).length || (o.attempts || []).length || (o.custom || []).length || (o.exams || []).length || Object.keys(o.pecRecall || {}).length || o.simulations?.active || Object.keys(o.simulations?.copies || {}).length || Object.keys(o.simulations?.sujets || {}).length || Object.keys(o.edits || {}).length));
  const brancherNuage = async () => {
    try {
      const cl = window.claude; if (!cl || !cl.use) { etatNuage = "absent"; return; }
      const [db, user] = await Promise.all([cl.use("db"), cl.use("user")]);
      const id = db && user ? await user.id() : null;
      if (!id) { etatNuage = "absent"; return; }
      const ref = db.doc("data/users/" + id + "/progression"), snap = await ref.get();
      const dist = snap.exists ? snap.data() : null;
      nuage = ref; etatNuage = "ok";
      if (dist && (dist.maj || 0) > (store.maj || 0)) { store = Object.assign(vide(), JSON.parse(JSON.stringify(dist))); saveLocal(); render(); }
      else if (aDuContenu(store) && (!dist || (store.maj || 0) > (dist.maj || 0))) { if (!store.maj) store.maj = Date.now(); pousser(); }
    } catch (e) { etatNuage = nuage ? "erreur" : "absent"; }
    if (S.tab === "progres" && !S.rev) render();
  };
  /* Fichier de sauvegarde : seule copie indépendante du téléphone. */
  const KEY_EXP = "officina.export";
  const dernierExport = () => { try { return +localStorage.getItem(KEY_EXP) || 0; } catch (e) { return 0; } };
  const joursSansExport = () => aDuContenu(store) ? Math.floor((Date.now() - (dernierExport() || store.first0 || Date.now())) / 864e5) : 0;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  if (!store.first0) store.first0 = Date.now();
  const nomFichier = () => "officina-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json";
  const exporter = async () => {
    const txt = JSON.stringify(store), nom = nomFichier();
    const fini = () => { try { localStorage.setItem(KEY_EXP, String(Date.now())); } catch (e) {} S.outil = { msg: "Sauvegarde exportée : " + nom + ". Rangez-la dans Fichiers ou iCloud Drive." }; render(); };
    try {
      const f = new File([txt], nom, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "Sauvegarde Officina" }); fini(); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" })); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); fini(); }
    catch (e) { S.outil = { mode: "copie" }; render(); }
  };
  const restaurerTexte = (txt) => {
    const o = JSON.parse(txt || ""); if (!o || !o.cards || !Array.isArray(o.reviews) || !Array.isArray(o.attempts)) throw 0;
    store = Object.assign(vide(), o); if (!Array.isArray(store.custom)) store.custom = []; save();
  };
  const marquerJour = () => { const d = day(); store.days[d] = (store.days[d] || 0) + 1; };

  /* ---------- Icônes et formes ---------- */
  const I = {
    accueil: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    ordonnances: '<path d="M7 3h8l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M9 12h7M9 16h5M9 8h3"/>',
    cas: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    medicaments: '<rect x="3" y="9" width="18" height="7" rx="3.5" transform="rotate(-35 12 12.5)"/><path d="M9.6 8.2l4.6 6.6"/>',
    examens: '<path d="M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12h8M8 16h6"/>',
    fiches: '<path d="M4 5.5C7 4 10 4 12 6v14c-2-2-5-2-8-1zM12 6c2-2 5-2 8-.5V19c-3-1-6-1-8 1z"/>',
    cartes: '<rect x="4" y="6" width="13" height="14" rx="2"/><path d="M8 3h11a1 1 0 0 1 1 1v12"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    retour: '<path d="M15 6l-6 6 6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    flamme: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
    source: '<path d="M5 4h9a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M9 9h5M9 13h5"/>'
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;
  const FORME = {
    ci: '<polygon points="5,1 11,1 15,5 15,11 11,15 5,15 1,11 1,5"/>',
    asdec: '<polygon points="8,1.5 15,14.5 1,14.5"/>',
    pe: '<polygon points="8,1 15,8 8,15 1,8"/>',
    apec: '<circle cx="8" cy="8" r="7"/>',
    poso: '<rect x="2" y="2" width="12" height="12" rx="1"/>',
    inap: '<polygon points="8,1 15,6.5 12.5,15 3.5,15 1,6.5"/>',
    reg: '<path d="M3 1h7l3 3v11H3z"/>',
    ok: '<path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm3.6 5.3L7.3 10.9 4.5 8.2l1-1 1.8 1.7 3.3-3.6z"/>'
  };
  const forme = (n) => `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${FORME[n]}</svg>`;
  const grav = (n, long) => `<span class="grav ${n}">${forme(n)}${esc(long ? D.NIVEAUX[n].label : D.NIVEAUX[n].court)}</span>`;
  const STATUT = { verifie: "Vérifié", partiel: "Vérifié en partie", a_verifier: "À vérifier" };
  const statut = (s) => `<span class="statut ${s}">${STATUT[s]}</span>`;
  const sources = (ids) => (ids || []).map((k) => D.SRC[k].url ? `<a href="${D.SRC[k].url}" target="_blank" rel="noopener">${esc(D.SRC[k].label)}</a>` : esc(D.SRC[k].label)).join(" · ");
  const chaine = (steps) => `<div class="chaine">${steps.map((s) => `<div>${fmt(s)}</div>`).join("")}</div>`;
  const niv = (n) => `<span class="chip">Niveau ${n}</span>`;
  /* Libellés de la fiche SFPC et pastille d'un signalement. */
  const sfpcLabel = (code) => { const x = D.SFPC.inter.find((y) => y[0] === code) || D.SFPC.problemes.find((y) => y[0] === code); return x ? code + " · " + x[1] : code; };
  const lib = (liste, code) => { const x = liste.find((y) => y[0] === code); return x ? code + " · " + x[1] : code; };
  const flagChip = (f) => { const x = D.SFPC.inter.find((y) => y[0] === f.sfpc); return x && x[2] ? grav(x[2]) : `<span class="chip">${esc(sfpcLabel(f.sfpc))}</span>`; };
  const doms = (ds) => ds.map((d) => `<span class="chip">${esc(D.DOMAINES[d].label)}</span>`).join("");

  /* ---------- État ---------- */
  const FICHES_COURS = [{"id":"dermato","title":"Dermatologie","source":"Thomas Petit · Dermatologie PH6 (129 diapos) et ronéos CM4–CM5","sections":[{"title":"Dermatoses virales","items":["Verrues : lésions hyperkératosiques contagieuses, guérison spontanée possible ; traiter surtout si gêne/douleur ; attention diabète, neuropathie, artériopathie, grossesse, enfant jeune.","Condylomes : infection à HPV, atteinte génitale ; avis médical, dépistage/prévention et vaccination selon contexte.","Molluscum contagiosum : papules ombiliquées, contagion par contact ; éviter grattage et partage de linge.","Herpès labial : vésicules groupées puis croûtes ; antiviraux locaux précoces selon indication ; orientation si atteinte oculaire, immunodépression, forme étendue.","Varicelle : éruption vésiculeuse en poussées ; vigilance grossesse, nouveau-né et immunodépression ; éviter AINS et aspirine en automédication.","Zona : éruption douloureuse unilatérale métamérique ; consultation rapide, urgence si territoire ophtalmique."]},{"title":"Dermatoses parasitaires","items":["Pédiculose : rechercher poux vivants et lentes ; traitement mécanique/physique selon produit, contrôle et renouvellement selon notice ; peigne fin.","Gale : prurit nocturne, sillons et localisation évocatrice ; traitement du patient et des contacts selon protocole ; décontamination du linge/environnement.","Tiques : retrait rapide au tire-tique, désinfection et surveillance ; consulter en cas d’érythème migrant ou de symptômes généraux."]},{"title":"Dermatoses fongiques","items":["Onychomycose : confirmer le diagnostic si nécessaire ; traitement local prolongé pour atteintes limitées, prise en charge médicale si atteinte étendue/matrice.","Mycoses cutanées : pied d’athlète, intertrigos, teigne, dermatophytie circinée, pityriasis versicolor ; adapter l’antifongique à la localisation et à la gravité.","Mycoses génitales : distinguer candidose et diagnostics différentiels ; rechercher facteurs favorisants et critères d’orientation."]},{"title":"Dermatoses bactériennes — à apprendre","items":["Impétigo : contagiosité et mesures d’hygiène ; mupirocine locale selon situation ; formes graves : recours à l’antibiothérapie orale.","Érysipèle = dermohypodermite bactérienne non nécrosante (DHBNN) : consultation médicale ; **amoxicilline 50 mg/kg/j en 3 prises, max. 6 g/j, pendant 7 jours chez l’adulte**.","Allergie aux pénicillines : **pristinamycine 1 g × 3/j** ou **clindamycine 1,8 g/j en 3 prises** (jusqu’à 2,4 g/j si >100 kg), pendant **7 jours**.","Porte d’entrée par morsure : retenir **amoxicilline + acide clavulanique** (sans posologie supplémentaire exigée dans le CM4).","Furoncle et panaris : distinguer forme simple et signes de complication ; ne pas presser/inciser soi-même ; orientation si signes généraux, extension ou localisation à risque."]},{"title":"Dermatoses inflammatoires et autres","items":["Acné : distinguer comédons, papules/pustules et formes sévères ; traitement adapté à la gravité, tolérance et observance.","Rosacée : érythème centrofacial, flushs et papulopustules ; éviter facteurs déclenchants et corticoïdes locaux inadaptés.","Psoriasis : plaques érythémato-squameuses ; émollients et traitements locaux adaptés ; attention aux formes étendues et atteintes articulaires.","Eczéma atopique/de contact : émollients, éviction des irritants/allergènes, dermocorticoïdes en poussée selon prescription.","Autres thèmes du diaporama : hyperhidrose, gelures/engelures, tatouage/piercing, hyperkératoses, kératose actinique, chenilles processionnaires, urticaire, alopécies, lucite estivale bénigne."]},{"title":"Protection solaire et dermocorticoïdes","items":["Photoprotection : vêtements, ombre, application/réapplication adaptée de la protection solaire, attention aux phototypes et UV.","Dermocorticoïdes : choisir puissance, galénique, localisation, durée et fréquence ; risque d’atrophie et d’effets indésirables si mésusage ; prudence visage/plis."]}],"priority":"**Reconnaître les signes d’orientation, expliquer le geste et distinguer une infection locale d’une infection grave.**","informative":"Impétigo grave : **savoir qu’une antibiothérapie orale est indiquée** ; selon l’annotation orale signalée dans le ronéo, **ne pas apprendre le nom ni la posologie de l’antibiotique oral**.","exam":"L’analyse d’ordonnance exige de vérifier indication, dose, durée, terrain, allergies et conseils ; les ED sont des entraînements prioritaires.","status":"Synthèse ciblée"},{"id":"mucoviscidose","title":"Mucoviscidose","source":"Cransac · Prérequis mucoviscidose (56 p.) + cas clinique (14 p.)","sections":[{"title":"Comprendre le terrain","items":["Maladie génétique liée à CFTR ; sécrétions visqueuses, atteintes respiratoires et digestives, infections bronchiques répétées.","Repérer génotype et éligibilité aux modulateurs CFTR ; distinguer traitement de fond et traitement d’exacerbation."]},{"title":"Traitements rencontrés dans le cas","items":["Ivacaftor (Kalydeco) : modulateur CFTR ; vérifier prises, repas et interactions.","Colistiméthate inhalé (Colobreathe) : antibiothérapie inhalée contre Pseudomonas aeruginosa ; maîtrise du dispositif.","Dornase alfa (Pulmozyme) : fluidification des sécrétions bronchiques ; technique et conservation à vérifier.","Pancréatine (Créon) : substitution enzymatique en cas d’insuffisance pancréatique ; à prendre avec repas et collations selon prescription.","Supplémentation nutritionnelle et vitaminique, bronchodilatateurs et autres traitements associés selon patient."]},{"title":"Analyse d’ordonnance et conseil","items":["Vérifier l’ordre et la technique des inhalations, les dispositifs (Turbospin, Diskus, chambre d’inhalation), la tolérance et l’observance.","Distinguer dose d’entretien et doses de secours ; vérifier antibiotiques chroniques et traitements interrompus.","Surveiller interactions, atteinte hépatique, nutrition, selles, symptômes respiratoires et exacerbations selon prescription."]}],"priority":"Le cas clinique Cransac est un ED à reprendre médicament par médicament, surtout inhalation, enzymes pancréatiques et modulateur CFTR.","informative":"","exam":"Cas fourni : ordonnance polymédicamentée, historique des dispensations et technique des dispositifs.","status":"Synthèse ciblée"},{"id":"osteoporose","title":"Ostéoporose","source":"Cransac · Prérequis ostéoporose (42 p.)","sections":[{"title":"Diagnostic et risques","items":["Fragilité osseuse, fractures de faible énergie, facteurs de risque de chute ; interpréter DMO/T-score avec le contexte clinique.","Identifier antécédents de fractures, corticothérapie, âge, fonction rénale et apports calcium/vitamine D."]},{"title":"Traitements et conseils","items":["Bisphosphonates oraux : modalités strictes de prise (à jeun, eau, position debout/assise, délai avant alimentation/autres médicaments) selon molécule.","Dénosumab : injections programmées ; **ne pas interrompre sans relais adapté** du fait du rebond du remodelage et du risque de fractures vertébrales multiples.","Calcium/vitamine D : vérifier apports et indication ; attention aux interactions d’absorption avec d’autres médicaments.","Évaluer observance, durée, prévention des chutes, santé bucco-dentaire et réévaluation du risque fracturaire."]}],"priority":"Point majeur des diapositives : phénomène de rebond à l’arrêt du dénosumab ; modalités de prise des bisphosphonates.","informative":"","exam":"Pour une ordonnance : vérifier âge, fonction rénale, contre-indications, modalités de prise et continuité du traitement.","status":"Synthèse ciblée"},{"id":"goutte","title":"Goutte","source":"Cransac · Prérequis goutte (40 p.)","sections":[{"title":"Crise aiguë","items":["Reconnaître monoarthrite aiguë douloureuse, inflammatoire ; éliminer arthrite septique en cas de doute.","Traitement précoce selon ordonnance : colchicine, AINS ou corticoïde selon terrain et contre-indications."]},{"title":"Colchicine : sécurité","items":["**Marge thérapeutique étroite** ; vérifier interactions, insuffisance rénale/hépatique et erreurs de prise.","Diarrhée, nausées/vomissements : signes de toxicité possibles ; le cours insiste sur la réduction à 0,5 mg voire l’arrêt en cas de diarrhée.","Vigilance renforcée chez le patient âgé, notamment au-delà de 75 ans."]},{"title":"Traitement de fond","items":["Allopurinol/fébuxostat : hypo-uricémiants ; adapter à la fonction rénale, titrer selon uricémie et recommandations du cours.","Prévention des crises lors de l’introduction du traitement de fond, notamment colchicine à faible dose selon prescription.","Conseils : hydratation, facteurs déclenchants, observance et suivi de l’uricémie."]}],"priority":"Colchicine : toxicité, interactions, conduite à tenir devant une diarrhée ; adaptation rénale des hypo-uricémiants.","informative":"","exam":"","status":"Synthèse ciblée"},{"id":"inf-gyn","title":"Infections gynécologiques","source":"Cransac · Prérequis infections gynécologiques (44 p.)","sections":[{"title":"Reconnaissance","items":["Distinguer infections génitales basses (vulvovaginites) et hautes (salpingite, endométrite) ; les formes hautes sont plus à risque de complications.","Différencier candidose, vaginose bactérienne, trichomonase et IST selon symptômes et contexte ; orientation en cas de doute."]},{"title":"Traitements et sécurité","items":["Antifongiques locaux ou systémiques selon infection et terrain ; conseils d’application et d’hygiène.","Herpès génital : aciclovir, valaciclovir, famciclovir selon indication ; traitement primo-infection/récurrences et prévention selon contexte.","Infections hautes : prise en charge médicale, antibiothérapie adaptée et évaluation des partenaires/IST.","Grossesse, douleur pelvienne, fièvre ou récidives : critères d’orientation prioritaires."]}],"priority":"Savoir identifier les signes d’infection haute, les diagnostics différentiels et les précautions en grossesse.","informative":"","exam":"","status":"Synthèse ciblée"},{"id":"anemies","title":"Anémies","source":"Boulin · Anémies (34 p.) + support Anémies (12 p.)","sections":[{"title":"Raisonnement biologique","items":["Une anémie est une diminution de l’hémoglobine, pas un diagnostic étiologique.","Orienter selon VGM (microcytaire/normocytaire/macrocytaire), réticulocytes, ferritine et contexte clinique.","Anémie ferriprive : classiquement microcytaire, hypochrome et arégénérative ; rechercher la cause du déficit."]},{"title":"Fer oral : conseil officinal","items":["Le cours mentionne une supplémentation en fer de **100 à 200 mg/j** selon prescription ; vérifier sel, fer élément et tolérance.","Effets fréquents : troubles digestifs et selles noires ; interactions d’absorption avec thé/café, cyclines, fluoroquinolones, bisphosphonates, lévothyroxine, sels de calcium/magnésium.","Espacer les prises concernées selon recommandations ; garder le fer hors de portée des enfants."]},{"title":"Folates et vitamine B12","items":["Rechercher causes de carence B9/B12 et médicaments antifolates (méthotrexate, cotrimoxazole, etc.).","Anémie de Biermer : cours mentionnant un entretien par **cyanocobalamine 1 000 µg/mois IM** ; vérifier indication, phase initiale et voie d’administration."]}],"priority":"Interprétation VGM/réticulocytes, fer élément, interactions d’absorption, conseils au comptoir.","informative":"","exam":"Cas Boulin : vérifier le schéma de vitamine B12 et la cohérence de l’indication.","status":"Synthèse ciblée"},{"id":"hbp","title":"Hypertrophie bénigne de la prostate","source":"Boulin · HBP (30 p.) + cas HBP du 13/11/2026","sections":[{"title":"Reconnaissance","items":["Symptômes obstructifs : dysurie, retard au démarrage, jet faible ; symptômes irritatifs : pollakiurie, urgenturie.","Rechercher complications, hématurie, rétention, infections et retentissement sur qualité de vie."]},{"title":"Traitements","items":["Surveillance si symptômes minimes sans gêne ; traitement médical si retentissement ; chirurgie si complication/échec.","Alpha-bloquants : amélioration des symptômes ; vigilance hypotension orthostatique, chutes et association antihypertenseurs.","Inhibiteurs de la 5-alpha-réductase : plutôt si prostate volumineuse (>40 g selon diapo) ; baisse du PSA d’environ 50 %, à intégrer à l’interprétation."]},{"title":"Analyse d’ordonnance","items":["Vérifier terrain cardiovasculaire, hypotension, associations et chronologie de l’effet attendu.","Conseils : symptômes d’alerte, hydratation adaptée, éviter automédication aggravant la rétention."]}],"priority":"Alpha-bloquants : hypotension orthostatique ; inhibiteurs 5-alpha-réductase : effet sur PSA.","informative":"","exam":"Cas clinique Boulin du 13 novembre : appliquer l’analyse au patient âgé polymédiqué.","status":"Synthèse ciblée"},{"id":"bipolaire","title":"Troubles bipolaires","source":"Boulin · Troubles bipolaires (33 p.) + cas du 12/11/2026","sections":[{"title":"Reconnaissance et objectifs","items":["Alternance possible d’épisodes maniaques/hypomaniaques et dépressifs ; risque suicidaire important.","Distinguer traitement d’épisode et prévention des rechutes ; évaluer observance et signes de décompensation."]},{"title":"Médicaments et surveillance","items":["Lithium : marge thérapeutique étroite, lithémie, fonction rénale, thyroïde, hydratation et interactions ; attention aux modifications de consommation de sel et de caféine.","Valproate/valpromide/divalproate : risques tératogènes majeurs et restrictions de prescription ; vérifier programme de prévention de grossesse et réglementation applicable.","Quétiapine et autres antipsychotiques : sédation, métabolisme, hypotension, effets extrapyramidaux selon molécule."]},{"title":"Conseils","items":["Ne pas interrompre brutalement ; identifier symptômes d’alerte, troubles du sommeil et signes de toxicité.","Vérifier les co-prescriptions (AINS, diurétiques, IEC/ARA2 avec lithium notamment)."]}],"priority":"Sécurité du lithium, risques des dérivés valproïques et conseils de surveillance.","informative":"","exam":"Cas du 12/11 : analyse d’un patient hospitalisé de 68 ans.","status":"Synthèse ciblée"},{"id":"ophtalmo","title":"Ophtalmologie–Otologie","source":"Thomas Petit · Ophtalmologie–Otologie (94 diapos) et ronéo du 22/09/2026","sections":[{"title":"Signes d’urgence","items":["Œil rouge douloureux avec baisse visuelle, photophobie importante, traumatisme chimique, suspicion de glaucome aigu : orientation urgente.","Zona ophtalmique, baisse brutale de vision, décollement de rétine suspecté : ne pas banaliser."]},{"title":"Situations fréquentes","items":["Orgelet, chalazion, blépharite : distinguer et conseiller hygiène adaptée ; consultation si aggravation.","Sécheresse oculaire : larmes artificielles selon symptômes ; technique d’instillation et hygiène.","Otologie : distinguer otalgie, otorrhée, signes de complication et besoin d’examen médical."]},{"title":"Ordonnances","items":["Vérifier collyres, conservateurs, intervalle entre gouttes, durée d’utilisation après ouverture, lentilles et terrain.","Ne pas extrapoler une antibiothérapie pédiatrique : contrôler dose au poids, durée et formulation."]}],"priority":"**Œil rouge douloureux ou avec baisse d’acuité : urgence. Réviser le bouchon, l’otite externe, l’OMA et l’instillation.**","informative":"","exam":"Le ronéo demande de connaître les schémas de l’OMA de l’enfant et insiste sur bouchon, otite externe et OMA. Annales 2021–22 et 2022–23 : cas d’otite pédiatrique et contrôle des posologies.","status":"Synthèse ciblée"},{"id":"anxiete","title":"Anxiété, insomnie et fatigue","source":"Thomas Petit · Anxiété, insomnie et fatigue (46 diapos) et ronéo CM6 du 02/10/2026","sections":[{"title":"Interrogatoire","items":["Pour qui, depuis quand, type de plainte (endormissement, réveils, sommeil non réparateur), retentissement, médicaments et excitants.","Rechercher causes environnementales, douleur, syndrome des jambes sans repos et iatrogénie (corticoïdes, stimulants, certains antidépresseurs…)."]},{"title":"Traitements et conseil","items":["Mesures d’hygiène du sommeil en première intention selon situation ; distinguer insomnie transitoire et chronique.","Hypnotiques/BZD : risque sédation, chutes, dépendance et rebond ; prudence chez la personne âgée.","Déprescription progressive : évaluer indication, durée, risques, motivation et paliers individualisés ; ne pas imposer un protocole unique sans dossier."]}],"priority":"**Chercher la cause et mesurer le retentissement. Réviser les signes d’orientation, la doxylamine et la déprescription des hypnotiques.**","informative":"","exam":"Annales 2024–25, p. 3–4 : BZD inadaptée chez une patiente de 79 ans, paroxétine et protocole de réduction de zopiclone.","status":"Synthèse ciblée"},{"id":"urgence","title":"Premiers soins et urgences","source":"Thomas Petit · Premiers soins et urgences (132 diapos) et ronéo CM7 du 02/10/2026","sections":[{"title":"Triage officinal","items":["Évaluer gravité, conscience, respiration, saignement, signes neurologiques et nécessité d’appeler les secours.","Plaie : profondeur, contamination, localisation, risque infectieux, vaccination antitétanique ; distinguer soins simples et orientation."]},{"title":"Thèmes à connaître","items":["Brûlures, épistaxis, piqûres et morsures : premiers gestes et signes d’alerte.","Urgences, malaises, surdosage opioïdes, autotests et traçabilité : appliquer les protocoles vus au cours.","Ajustement des AVK : vérifier INR, indication, risque hémorragique et prescription ; ne pas improviser une adaptation sans protocole."]},{"title":"Trousse d’urgence officinale","items":["Le diaporama cite antihistaminiques H1, corticoïdes per os, bronchodilatateurs et dispositifs d’administration, stylos d’adrénaline adultes/enfants."]}],"priority":"**Sécuriser, vérifier conscience et respiration, puis alerter si gravité. Savoir utiliser le stylo d’adrénaline et expliquer les gestes de premiers soins.**","informative":"","exam":"Le ronéo souligne les trois réactions aux piqûres et le geste avec le stylo d’adrénaline. Pour la naloxone, retenir surtout la reconnaissance et l’alerte.","status":"Synthèse ciblée"},{"id":"sevrage","title":"Sevrage tabagique","source":"Thomas Petit · Sevrage tabagique (54 diapos) et ronéo CM1 du 18/09/2026","sections":[{"title":"Évaluation","items":["Motivation, consommation, dépendance nicotinique, tentatives antérieures, grossesse et comorbidités."]},{"title":"Prise en charge","items":["Substituts nicotiniques : formes transdermiques et orales ; adapter dose au besoin, symptômes de manque et tolérance.","Conseiller utilisation des dispositifs, stratégies contre envies impérieuses et suivi régulier.","Distinguer échec, sous-dosage et mauvaise technique ; prise en charge comportementale associée."]}],"priority":"**Évaluer la dépendance, montrer la technique des substituts, distinguer manque et surdosage, proposer un suivi.**","informative":"","exam":"Le ronéo conseille de savoir citer deux ou trois signes de manque et de surdosage, et de maîtriser la démarche complète au comptoir.","status":"Synthèse ciblée"},{"id":"voyage","title":"Le voyageur","source":"Thomas Petit · Diaporama Le voyageur (45 p.) et ronéo CM2 du 18/09/2026","sections":[{"title":"Diarrhée du voyageur","items":["Évaluer fréquence, déshydratation, fièvre, sang/glaires, terrain et durée.","**Réhydratation orale en première intention** ; conseil hygiéno-diététique et traitements symptomatiques selon contexte.","Orientation : déshydratation, altération de l’état général, vomissements incoercibles, selles sanglantes, fièvre, grossesse, jeune enfant, personne âgée, absence d’amélioration après 48 h."]},{"title":"Autres risques","items":["Vaccinations selon destination, prévention vectorielle, répulsifs et vêtements, trousse à pharmacie.","Mal des transports, chaleur et décalage horaire : adapter les conseils et prises de médicaments."]}],"priority":"**Fièvre après zone impaludée : urgence. Diarrhée : rechercher les signes de gravité et réhydrater. Hyperthermie brutale avec troubles neurologiques : appeler le 15/112.**","informative":"","exam":"","status":"Synthèse ciblée"},{"id":"sport","title":"Pathologies du sportif","source":"Thomas Petit · Pathologies du sportif (46 diapos) et ronéos CM5–CM6","sections":[{"title":"Conseil","items":["Interroger type/intensité d’activité, hydratation, alimentation, traitements et symptômes.","Hydratation avant, pendant et après l’effort ; attention chaleur, déshydratation et signes de gravité.","Repérer les douleurs ou blessures nécessitant une orientation ; éviter la banalisation de douleurs persistantes."]},{"title":"Produits et interactions","items":["Vérifier composition des compléments, risques de surdosage, dopage et interactions.","Différencier besoins nutritionnels usuels et situations particulières (effort prolongé, conditions extrêmes)."]}],"priority":"**Cheville : critères d’orientation et GREC. Lombalgie : drapeaux rouges et maintien de l’activité si douleur mécanique simple.**","informative":"","exam":"Le ronéo insiste sur l’entorse de cheville et les drapeaux rouges de lombalgie. Les orthèses détaillées du genou sont des repères de dispensation.","status":"Synthèse ciblée"},{"id":"attelles","title":"Attelles et orthèses au comptoir","source":"Petit, Pathologies du sportif (diapos 19, 28–29, 32, 34–41) et ronéos CM5–CM6","sections":[{"title":"Cheville Strapping de cheville Chevillière élastique à sangle Orthèse stabilisatrice de cheville Botte de marche courte ou longue"},{"title":"Genou · soutien et contention Genouillère thermique Genouillère élastique de contention Genouillère élastique baleinée Genouillère ligamentaire à sangles (« strapping ») Genouillère avec insert périrotulien"},{"title":"Genou · articulation et immobilisation Genouillère articulée Attelle postérieure d’extension type Zimmer Attelle articulée d’immobilisation à embrasses rigides Attelle souple de cryothérapie compressive · IGLOO®"},{"title":"Coude et lombaires Bracelet ou coudière anti-épicondylite Ceinture de soutien lombaire"}]},{"id":"commentaire","title":"Méthode du commentaire d’ordonnance","source":"Petit · CO1 (60 p.) ; ED1 ; annales 2021–25 ; Boulin, cas et courriers","sections":[{"title":"Analyse systématique","items":["1. Patient : âge, poids, grossesse, antécédents, allergies, fonction rénale/hépatique.","2. Conformité : date, identité, prescripteur, ordonnance sécurisée/bizone, durée et renouvellement.","3. Pathologies et pertinence de chaque indication.","4. Pour chaque ligne : DCI/classe, dose, fréquence, durée, voie, modalités de prise, adaptation au terrain.","5. Interactions, contre-indications, redondances, médicaments potentiellement inappropriés, effets indésirables.","6. Plan de prise, conseils au patient, surveillance biologique/clinique et observance.","7. Intervention pharmaceutique : problème prioritaire, proposition argumentée, communication au prescripteur et traçabilité SFPC."]},{"title":"Situations réellement vues aux annales","items":["**2024–25** : Parkinson, paroxétine/interactions, BZD chez la personne âgée, déprescription zopiclone, grossesse, méthylphénidate, cefpodoxime pédiatrique, courrier prescripteur.","**2021–22** : otites pédiatriques, tramadol buvable, clopidogrel–ésoméprazole, moclobémide–triptan, courrier.","**2022–23** : diabète/gliclazide/HbA1c, antalgiques pédiatriques, Parkinson/olanzapine, cefpodoxime au poids et lamotrigine–contraception."]},{"title":"ED et corrections","items":["ED1 Meloux : deux cas d’ordonnance à analyser, en conservant la distinction énoncé/correction.","ED2 Meloux : ordonnance du 23/11/2026 à préparer ; **ne pas présenter comme déjà corrigée**.","Boulin : lettres au prescripteur et cas du 5/11 et 10/11 ; identifier et hiérarchiser les interventions."]}],"priority":"Priorité très élevée : les annales testent surtout le raisonnement, les posologies au poids, les interactions et la rédaction d’une intervention argumentée.","informative":"","exam":"Sujets réellement identifiés dans les annales jointes ; leur récurrence ne garantit pas qu’ils retomberont.","status":"Synthèse ciblée"}];
  for (const [id, fiche] of Object.entries(D.COURS_COMPTOIR)) FICHES_COURS.push({ id, ...fiche });
  for (const fiche of FICHES_COURS) {
    const diapo = D.DIAPORAMAS_PETIT[fiche.id];
    if (!diapo) continue;
    fiche.title = diapo.title;
    fiche.source = `Thomas Petit · Diaporama original · ${diapo.pages} diapositives`;
  }
  FICHES_COURS.sort((a, b) => a.title.localeCompare(b.title, "fr", { sensitivity: "base" }));
  const COURS_PETIT = ["dermato", "ophtalmo", "anxiete", "urgence", "sevrage", "voyage", "sport", "attelles", "commentaire", "contraception-urgence"];
  const PRODUITS_COURS = { dermato: ["loceryl", "myconail"], sevrage: ["gommeNicorette"] };
  /* Compléments cliniques vérifiés dans les diapositives Petit (p. 3–64).
     Les orientations sont volontairement placées AVANT les traitements. */
  const PEC_DERMATO = [
    {titre:"Herpès labial · p. 14–18", orientation:"**Orienter** si lésion de plus de 1 cm (critère indiqué entre parenthèses dans le CM), plus de 6 poussées/an, localisation génitale, immunodépression, fièvre, altération de l’état général ou absence d’amélioration. Si l’œil est atteint, orientation urgente.", traitement:"Mesures d’hygiène dès les premiers signes. **Aciclovir ACTIVIR® 5 % : 5 applications par jour, maximum 5 jours sans avis médical**, dès les premiers picotements (cours et RCP). Ne pas utiliser chez l’enfant de moins de 6 ans.", conseils:"Éviter le contact des lèvres avec l’entourage, se laver les mains, ne pas partager le linge de toilette et laisser les croûtes en place. **Pas de corticoïde local** : risque d’aggravation. Stick avec SPF en cas d’exposition solaire."},
    {titre:"Verrues · p. 3–8",orientation:"**Orienter** : enfant < 4 ans, grossesse, diabète, artériopathie ou neuropathie, verrue infectée/inflammatoire, grande taille, lésions multiples, augmentation de taille ou échec après 3 mois.",traitement:"Abstention possible si asymptomatique. Si gêne ou douleur : cryothérapie selon notice et localisation ; kératolytiques localisés (acide salicylique/lactique). **Éviter les produits corrosifs et respecter les contre-indications**.",conseils:"Ne pas partager serviettes, limes ou pierres ponces ; claquettes à la piscine ; pansement si saignement ; lavage des mains, désinfection douche/baignoire."},
    {titre:"Condylomes · p. 9–10",orientation:"**Orientation médicale nécessaire** : verrues génitales (HPV/IST).",traitement:"Traitement médicamenteux ou interventionnel décidé après consultation.",conseils:"Aborder transmission, prévention et dépistage selon le contexte."},
    {titre:"Molluscum contagiosum · p. 11–13",orientation:"Consultation si gêne esthétique importante, prurit gênant ou crainte d'éviction des activités collectives.",traitement:"Cryothérapie ou curetage médical possible ; hydroxyde de potassium corrosif, efficacité non démontrée dans le cours.",conseils:"Limiter le grattage, ongles courts, éviter partage de serviettes et tapoter plutôt que gratter."},
    {titre:"Varicelle · p. 19–22",orientation:"**Orienter** : diagnostic à confirmer, enfant < 6 ans pour traitement du prurit nécessitant prescription, surinfection, grossesse.",traitement:"Soins symptomatiques selon le cours : chlorhexidine aqueuse 1–2 fois/j, antihistaminique si prescrit, paracétamol ; **pas d'AINS ni aspirine**.",conseils:"Limiter grattage et transmission ; soins lavants doux, asséchant adapté, pas d'éosine ; vaccination selon recommandations."},
    {titre:"Zona · p. 23–26",orientation:"**Consultation généralement systématique et rapide ; zona ophtalmique = urgence** ; vigilance âge élevé/immunodépression.",traitement:"Valaciclovir prescrit à débuter rapidement (dans les 72 h) : le cours indique 1 g trois fois/j pendant 7 jours. Douleurs post-zostériennes : lidocaïne emplâtre selon prescription.",conseils:"Éviter contact avec femmes enceintes, immunodéprimés et personnes non immunisées ; lavage fréquent des mains ; vaccination Shingrix selon recommandations."},
    {titre:"Poux · p. 27–30",orientation:"**Orienter** si surinfection ou échec après vérification des modalités d'application et de l'absence de réinfestation.",traitement:"Diméthicone (POUXIT, PARANIX) en première intention, durée de pose selon produit ; **2e application à J7** ; peigne fin.",conseils:"Contrôler entourage, respecter notice et durée, éviter sprays notamment si asthme ; ne pas traiter préventivement une personne non infestée."},
    {titre:"Gale · p. 31–36",orientation:"**Consultation recommandée** pour le patient et ses contacts ; orienter si surinfection ou prurit persistant au-delà de 4 semaines après traitement.",traitement:"Perméthrine locale (TOPISCAB) ou ivermectine orale selon prescription et contexte ; **ne pas confondre schémas et renouvellements**.",conseils:"Prise en charge des contacts ; lavage linge > 60 °C, sinon sac hermétique 4 jours selon le cours ; ongles courts, émollient, douche tiède."},
    {titre:"Tiques · p. 37–41",orientation:"**Orienter** en cas d'érythème migrant ou signes généraux après piqûre ; distinguer piqûre simple et suspicion de maladie transmise.",traitement:"Retrait rapide et complet au tire-tique ; antibiotique uniquement selon indication médicale, pas systématiquement après une piqûre.",conseils:"Désinfecter, surveiller la zone, prévention par vêtements couvrants, inspection cutanée et répulsifs adaptés."},
    {titre:"Onychomycoses · p. 42–46",orientation:"**ORIENTATION MÉDICALE** si plus de 2 ongles atteints ; diabète, artériopathie ou neuropathie ; ongle décollé ou très épaissi ; atteinte de la matrice ; bande noire ou autre aspect anormal ; surinfection ; échec de traitement.",traitement:"**1re intention : vernis antifongiques, si atteinte limitée.**\n\n**AMOROLFINE (LOCERYL®) — dès 18 ans : 1 à 2 applications par semaine.** **1)** Retirer l'ancien vernis avec un dissolvant ; **2)** limer l'ongle avec une lime neuve, puis la nettoyer ; **3)** nettoyer l'ongle avec la lingette fournie ; **4)** appliquer le vernis et nettoyer la spatule. **Vernis résistant à l'eau.**\n\n**CICLOPIROX (MYCONAIL®) — dès 18 ans : 1 application chaque soir.** **1)** Laver et sécher l'ongle (**ni dissolvant ni limage**) ; **2)** appliquer sur tout l'ongle, environ **5 mm de peau autour** et, si possible, sous le bord libre ; **3)** laisser sécher **30 secondes** ; **4)** **ne pas laver la zone pendant 6 heures** : vernis hydrosoluble, **non résistant à l'eau**.\n\n**Après consultation :** bifonazole + urée (AMYCOR ONYCHOSET®) **1 fois/j pendant 1 à 3 semaines** jusqu'à élimination de l'ongle : pansement occlusif **24 h**, bain tiède puis élimination de la partie ramollie ; ensuite crème antifongique **sans urée pendant 4 à 8 semaines**. Autre option prescrite : **terbinafine orale 250 mg/j**, pendant plusieurs mois selon le cas ; surveiller les effets indésirables graves (atteinte hépatique, réactions cutanées sévères, troubles du goût/odorat). **Solutions EXCILOR®, NAILNER®, URGO® : efficacité peu établie selon le cours.**",conseils:"**Expliquer et faire reformuler le protocole du vernis**, notamment la différence fondamentale **amorolfine = 1–2/semaine, résistante à l'eau** versus **MYCONAIL = chaque soir, ne pas mouiller 6 h**. La repousse complète prend **environ 6 mois pour un ongle de main, plus de 12 mois pour un ongle de pied** ; prévenir que l'amélioration visuelle est lente. Sécher soigneusement les pieds, limiter la transpiration, vêtements/chaussettes en coton, poudre ou spray antifongique dans les chaussures."},
    {titre:"Mycoses cutanées · p. 47–50",orientation:"**ORIENTATION MÉDICALE** : diabète, artériopathie/neuropathie, immunodépression, surinfection, récidives, inefficacité du traitement. **Pityriasis versicolor : consultation** (kétoconazole selon le cours).",traitement:"**Antifongiques locaux** : éconazole (MYCOPAISYL®), ciclopirox olamine (MYCOSTER®) ; autres options citées : fenticonazole, isoconazole, sertaconazole, terbinafine. **Schéma donné dans le cours : 2 applications/j pendant 7 jours, puis poursuivre 2 semaines supplémentaires si efficace** (à vérifier selon spécialité). **Choisir la forme : gel/crème pour la peau ; poudre pour les plis ; spray/solution pour les zones pileuses.** Pied d'athlète : possibilité de **terbinafine LAMISILATE MONODOSE®**, produit spécifique à usage unique (respecter sa notice). **Pas de cortisone seule.**",conseils:"**Hygiène quotidienne avec savon pH neutre**, sécher minutieusement surtout les plis et espaces interdigitaux, lutter contre transpiration, porter du coton, **ne pas partager serviettes ni chaussons**. Bien expliquer la durée de traitement, même si les lésions régressent."},
    {titre:"Mycoses génitales · p. 51–54",orientation:"**ORIENTATION MÉDICALE** : premier épisode (selon appréciation du cours), récidives fréquentes, pertes verdâtres ou malodorantes, fièvre, douleurs pelviennes, diabète, grossesse, absence d'amélioration. Penser aux diagnostics différentiels **vaginose** (odeur forte) et **trichomonose** (pertes verdâtres mousseuses, IST).",traitement:"**1) Toilette intime** : produit pH neutre ou alcalin (**pas de pH acide**) pendant les symptômes. **2) Antifongiques locaux** : **éconazole MYLEUGYNE®** 1 ovule le soir (renouvellement le lendemain matin si récidive selon cours) ; **fenticonazole LOMEXIN®** 1 ovule le soir, à renouveler **3 jours après** ; **sertaconazole MONAZOL®** 1 ovule le soir, à renouveler **7 jours après** ; **clotrimazole MYCOHYDRALIN® 200 mg** 1 comprimé vaginal/j **3 jours** ou **500 mg** 1 comprimé vaginal, à renouveler **3 jours après si symptômes persistants**. **Crème : 2 fois/j pendant 8 jours** (selon le cours). **3) Partenaire : traitement seulement s'il présente des symptômes.**",conseils:"Lutter contre l'humidité, bien sécher, sous-vêtements coton, vêtements non serrés, **pas de toilette excessive**, s'essuyer **d'avant en arrière**. **Pendant le traitement : préservatif en polyuréthane** selon le cours. **Probiotiques : efficacité non prouvée**. Distinguer candidose non considérée comme IST et autres causes possibles de symptômes vaginaux."},
    {titre:"Acné · p. 65–70",orientation:"**Orienter** en cas de lésions sévères/nodulaires, risque cicatriciel, échec de soins locaux ou nécessité de traitements soumis à prescription. Vérifier **grossesse/allaitement : rétinoïdes contre-indiqués**.",traitement:"**Soins initiaux** : nettoyage matin et soir avec produit sans savon, hydratant non comédogène. **Peroxyde de benzoyle CURASPOT® 5 %** : 1 à 2 fois/j selon cours, laisser agir puis rincer et sécher ; irritant, photosensibilisant, **décolore textiles et poils**. **Rétinoïdes locaux prescrits** : 1 application le soir **un jour sur deux**, puis chaque soir si toléré ; sur peau propre et sèche, petite quantité ; contre-indiqués grossesse/allaitement. Autres traitements locaux : peroxyde de benzoyle 2,5–10 %, clindamycine, associations rétinoïde/ATB ou peroxyde de benzoyle. **Oral sur prescription** : doxycycline **100 mg/j** ou lymécycline **300 mg/j** ; isotrétinoïne orale avec règles strictes de prescription/délivrance et surveillance. **Erythromycine orale : situation exceptionnelle** selon le cours.",conseils:"**Mains lavées avant/après**, peau sèche avant application, faible quantité, protection solaire ; sécheresse : crème hydratante le matin, baume lèvres, soin yeux si besoin. Prévenir aggravation initiale/irritation sous rétinoïdes ; sous cyclines : **photosensibilité, œsophagite**, interactions fer, zinc, calcium, vitamine A ; isotrétinoïne : **tératogénicité**, sécheresse, troubles de l'humeur, anomalies lipidiques/hépatiques."},
    {titre:"Rosacée · p. 71–72",orientation:"**Consultation** pour diagnostic et prescription, notamment lésions papulopustuleuses importantes ou échec du traitement local. **Ne pas confondre avec acné**.",traitement:"Formes peu sévères : **métronidazole ROZEX® 2 fois/j** ou **acide azélaïque FINACEA® 2 fois/j** ; ivermectine SOOLANTRA® et brimonidine MIRVASO® mentionnées avec moins de recul dans le cours. Formes sévères : **doxycycline 50 mg/j pendant 3 à 4 mois**, efficacité réévaluée à ce terme. **Pas de dermocorticoïdes**.",conseils:"Nettoyage à l'eau tiède et sans savon ; éviter températures extrêmes, alcool, plats épicés et déclencheurs individuels. Expliquer l'évolution par poussées et l'absence de traitement curatif."},
    {titre:"Psoriasis · p. 73–76",orientation:"**ORIENTATION MÉDICALE SYSTÉMATIQUE.**",traitement:"**Émollient** quotidien contre xérose/prurit ; **dermocorticoïdes** adaptés à localisation et sévérité ; **calcipotriol DAIVONEX®** (risque d'hypercalcémie si surface importante) ; associations DC + calcipotriol (DAIVOBET®, ENSTILAR®, XAMIOL®) ; DC + acide salicylique (DIPROSALIC®) si squames épaisses. **ENSTILAR® : 1 fois/j pendant 4 semaines**, max **15 g/j** et **30 % de surface corporelle** ; pulvérisation **2 secondes ≈ 0,5 g** (surface d'une main adulte), flacon 60 g doit durer **au moins 4 jours**. Formes sévères : traitements spécialisés (acitrétine, méthotrexate, ciclosporine, aprémilast, biothérapies, photothérapie).",conseils:"**ENSTILAR® : agiter quelques secondes, pulvériser à au moins 3 cm**, flacon dans toute position **sauf horizontale**. **Vérifier le mode d'emploi de chaque spécialité à chaque dispensation** : galéniques et posologies variables. Hydrater régulièrement ; expliquer chronicité et poussées."},
    {titre:"Dermatite séborrhéique · p. 77–79",orientation:"**ORIENTATION MÉDICALE pour diagnostic et prescription** des traitements listés.",traitement:"**Cuir chevelu** : shampooing ciclopirox SEBIPROX® **2–3 fois/semaine**, ou kétoconazole gel moussant **2 fois/semaine** (liste I). KELUAL DS® piroctone olamine **2–3 fois/semaine pendant 3–6 semaines**, puis **1–2 fois/semaine**. **Visage/thorax** : kétoconazole gel/crème **2 fois/semaine pendant 4 semaines** ; ciclopirox MYCOSTER® crème **2 fois/j pendant 4 semaines** ; KELUAL DS® crème **2 fois/j pendant 2 semaines**, puis **2 fois/semaine**. **Entretien : 2–4 applications/mois** selon produit. **Pas de dermocorticoïdes ni d'acide salicylique** selon ce cours.",conseils:"Toilette douce quotidienne, limiter stress et déclencheurs ; **éviter sèche-cheveux, bains très chauds prolongés, frottements** ; expliquer caractère chronique et risque d'automédication inadaptée par cortisone."},
    {titre:"Hyperhidrose · p. 80",orientation:"Faire évaluer une transpiration excessive inhabituelle, généralisée ou invalidante (critères non détaillés dans les diapositives).",traitement:"**Antitranspirants à base de sels d'aluminium**, notamment ETIAXIL® ; autres possibilités spécialisées : **toxine botulique, ionophorèse**, chirurgie en dernier recours.",conseils:"Choisir le produit selon zone (axillaire, palmaire, plantaire, visage) et suivre **strictement sa notice** ; les modalités précises d'ETIAXIL ne sont pas fournies dans ce diaporama."},
    {titre:"Gelures · p. 81–82",orientation:"**ORIENTATION MÉDICALE si perte de sensibilité, absence de douleur au froid ou cloques** ; surveiller aggravation/nécrose.",traitement:"**Réchauffer progressivement** : mains sous les aisselles ou bain tiède ; surveillance de l'évolution. **Ne pas masser/frictionner**, ne pas utiliser de **chaleur sèche** (radiateur, sèche-cheveux).",conseils:"Distinguer **gelure (gel des tissus)** et **engelure (réaction inflammatoire au froid humide vers 8–10 °C)** ; protéger du froid et surveiller l'apparition de cloques."},
    {titre:"Tatouages et piercings · p. 83–85",orientation:"**Orienter si signes d'infection du piercing** : inflammation, suintement, croûtes inhabituelles.",traitement:"**Tatouage** : film protecteur dans les 2 h ; mains propres ; nettoyer à l'eau tiède et savon doux, rincer soigneusement, sécher **2 fois/j** ; antiseptique aqueux chlorhexidine selon cours ; crème cicatrisante (CICAPLAST®, CICALFATE®) **2–3 fois/j**. **Piercing buccal** : bain de bouche sans alcool **2 fois/j pendant 7 jours** + brossage des dents ; piercings cutanés/génitaux : lavage eau et savon, rinçage.",conseils:"**Jamais d'antiseptique alcoolique** ; pas de bain collectif pendant cicatrisation ; pas de corps gras/crème sur piercing ; ne pas toucher hors soins ; pas de vêtements serrés, aliments acides/épicés si piercing buccal, ni rapports sexuels pendant cicatrisation si piercing buccal/génital selon le cours ; après cicatrisation, nettoyer 1 fois/j."},
    {titre:"Cors, durillons, hyperkératose · p. 86–89",orientation:"**Orienter** si diabète, artériopathie, neuropathie ou déformation importante ; podologue conseillé pour coupe des cors.",traitement:"**Bain de pieds pour ramollir → nettoyer/sécher → limer doucement** ; kératolytiques comme pour verrues en respectant contre-indications, **éviter fortes concentrations** ; pansement hydrocolloïde jusqu'au décollement ; protections EPITACT® : tubes interdigitaux, séparateurs, coussinets, protections hallux valgus.",conseils:"**Chaussures adaptées sans frottements/pression**, hydratation ; prudence avec coupe-cors et instruments tranchants, surtout terrain vasculaire/neuropathique."},
    {titre:"Kératose actinique · p. 90–92",orientation:"**ORIENTATION DERMATOLOGIQUE SYSTÉMATIQUE** : lésion précancéreuse/marqueur de risque de carcinome.",traitement:"Après consultation : laver/sécher la zone ; **imiquimod ALDARA® 3 applications/semaine pendant 4 semaines** ; **ZYCLARA® 1 fois/j (1–2 sachets) pendant 2 semaines, pause 2 semaines, nouvelle cure 2 semaines** ; **fluorouracile EFFUDIX® 1–2 fois/j pendant 3–4 semaines**. **Toujours vérifier la posologie spécifique à la prescription et à la spécialité.**",conseils:"**Se laver les mains avant/après** ; prévenir réaction locale attendue (rougeur, vésicules, ulcérations, destruction des lésions) ; **photoprotection renforcée** (ex. produits spécifiques AK)."},
    {titre:"Chenilles processionnaires · p. 93",orientation:"Orienter en cas de réaction importante, œdème ou atteinte inhabituelle ; les diapositives ne détaillent pas les critères d'urgence.",traitement:"**Antihistaminique H1** et **dermocorticoïde** selon présentation et avis médical.",conseils:"Éviter contact avec les chenilles et poils urticants (transportés par le vent). Chenille du pin : saison indiquée **octobre–mars** ; chêne : **avril–juin**."},
    {titre:"Urticaire · p. 94–96",orientation:"**URGENCE si gonflement langue/lèvres associé à difficulté respiratoire ou malaise.** Orienter si fièvre, articulations gonflées/douloureuses, œdème lèvres/langue/paupières, symptômes respiratoires/digestifs, enfant < 6 ans, récidive ou persistance après conseil. **Suspecter angio-œdème bradykinique** sous IEC, ARA2, racecadotril, gliptines : **ne répond pas aux anti-H1**.",traitement:"Éviter déclencheur ; **anti-H1 oral** : cétirizine (**dès 6 ans**, **½ à 1 comprimé/j** selon âge et spécialité) ou loratadine (**dès 12 ans**, **1 comprimé/j**) selon cours.",conseils:"Identifier frottement, pression, chaleur, froid, soleil ; adapter éviction et protection. **Ne jamais banaliser un œdème de la langue ou une gêne respiratoire.**"},
    {titre:"Eczéma de contact / dermatite atopique · p. 97–102",orientation:"**Orienter** si lésions importantes ou besoin de dermocorticoïde prescrit ; consulter pour diagnostic/traitement des poussées de dermatite atopique, notamment formes étendues ou suintantes.",traitement:"**Contact : éviction de l'allergène**, dermocorticoïde faible si lésions limitées selon cours ; crème barrière CICALFATE®/BARIEDERM® **après la phase suintante**. **Atopique : nettoyage quotidien surgras sans savon + émollient après douche**, sauf **plaques inflammatoires lésées et suintantes** ; poussée : **dermocorticoïde prescrit dès perte de douceur**, puissance selon localisation/âge (modérée peau fine, forte cure courte si plaques très inflammatoires, très forte adulte si lichénification).",conseils:"**Douches tièdes**, sécher en tamponnant, ongles courts, coton, produits sans parfum/hypoallergéniques ; éviter laine, savon irritant, chaleur, grattage. **La dermatite atopique n'est ni contagieuse ni une infection** ; expliquer usage correct des DC pour lutter contre corticophobie."},
    {titre:"Alopécies · p. 103–107",orientation:"**ORIENTATION** : moins de 18 ans, chute brutale, chute localisée/en plaques ou avec prurit, dermatose, traumatisme, pelade, absence d'amélioration après plusieurs mois.",traitement:"**Minoxidil ALOPEXY® 2 ou 5 % : 1 mL matin ET soir** sur cuir chevelu sec, **7 pressions du flacon-pompe = 1 mL** selon cours, du centre vers périphérie. **Effet à partir de 3 mois**, repousse **6–12 mois** ; **contre-indication si maladie cardiaque même ancienne** selon diapositive, précaution pour 5 % chez la femme (hirsutisme). **Finastéride oral 1 mg** sur prescription (cours : hommes 18–41 ans, attestation annuelle) ; risques sexuels et psychiatriques. Finastéride local FINCREZO® 1–4 pulvérisations/j selon surface.",conseils:"**Minoxidil : cheveux secs, respecter quantité, prévenir irritations, squames et hypotension**. Brosses à poils naturels, limiter défrisage/colorations/chaleur ; shampooing doux. Compléments alimentaires : **efficacité incertaine**."},
    {titre:"Lucite estivale bénigne · p. 108–109",orientation:"Orienter si diagnostic incertain ou réaction importante ; critères précis non détaillés dans le cours.",traitement:"**Dermocorticoïde d'activité faible localement** ; nettoyant sans savon, crème/gel apaisant hydratant ; **anti-H1 oral si prurit intense**.",conseils:"**Prévention solaire** : ombre, vêtements couvrants, chapeau, SPF adapté, éviter heures de fort UV ; compléments pour préparer la peau : **efficacité non démontrée dans le cours**."},
    {titre:"Protection solaire · p. 110–119",orientation:"**Repérer lésion suspecte selon ABCDE** (asymétrie, bords, couleur, diamètre, évolution) et orienter vers dermatologue.",traitement:"**Photoprotection : ombre entre 12 h et 16 h en métropole** si UV > 3, vêtements couvrants, chapeau, lunettes CE catégorie 3/4, **écran solaire à renouveler toutes les 2 heures ET après chaque baignade**. Quantité nécessaire **2 mg/cm²**. **SPF = protection UVB**, logo UVA = protection UVA ; filtres minéraux (ZnO, TiO2) ou organiques. Choisir selon phototype, peau, activité et localisation.",conseils:"**Éviter exposition solaire avant 2 ans** ; crème visage, stick lèvres/nez/oreilles, lait pour surfaces étendues ; **éviter brumes** (quantité insuffisante). Bronzage ≠ protection. Produits pour préparer au soleil : **aucune protection UV**, après-soleil : hydratation."},
    {titre:"Dermocorticoïdes · p. 120–129",orientation:"**Ne pas appliquer sur dermatoses infectieuses notamment herpès/varicelle**, ni lésions d'acné/rosacée ou érythème fessier selon cours ; vérifier diagnostic, puissance et localisation.",traitement:"**1 à 2 applications/j selon prescription** ; appliquer suffisamment largement sur les zones atteintes, faire pénétrer ; **arrêter lorsque la peau redevient normale** (plus de rougeur/prurit), **pas de décroissance systématique nécessaire selon le cours**. **1 unité phalangette ≈ 0,5 g = surface des deux paumes d'un adulte**. Choix de puissance selon site, âge et sévérité ; **l'excipient peut modifier l'activité** (ex. DIPROSONE/DIPROLENE, LOCAPRED/LOCATOP).",conseils:"**Rassurer sur la corticophobie** : effets indésirables rares si bien utilisés ; expliquer dose, surface et durée, ne pas sous-appliquer ; surveiller atrophie/amincissement cutané en cas de mésusage ; ne pas confondre avec antifongique ou antibiotique."},
    {titre:"Impétigo · p. 55–57",orientation:"**Orienter si forme grave** : ecthyma, > 2 % de surface cutanée, > 6 lésions ou extension rapide. Chez le jeune enfant, l'ATB locale est souvent nécessaire selon le cours.",traitement:"**1re intention : mesures d'hygiène**. Mupirocine locale chez l'enfant selon prescription (2–3 applications/j pendant 5 j). **Forme grave : antibiothérapie orale, sans molécule/posologie à mémoriser d'après l'annotation du ronéo.**",conseils:"Laver à l'eau et au savon plusieurs fois/j (pas d'antiseptique), sécher avec serviette dédiée, mains propres, pansements secs, ongles courts, éviter yeux/grattage ; éviction scolaire si lésions impossibles à couvrir."},
    {titre:"Érysipèle / DHBNN · p. 58–59",orientation:"**ORIENTATION MÉDICALE SYSTÉMATIQUE.** Placard inflammatoire fébrile, porte d'entrée cutanée ; extension rapide ou douleur intense = gravité.",traitement:"**Amoxicilline adulte : 50 mg/kg/j en 3 prises, maximum 6 g/j, 7 jours.** Si allergie aux pénicillines : pristinamycine **1 g × 3/j** ou clindamycine **1,8 g/j en 3 prises** (jusqu'à 2,4 g/j si > 100 kg), 7 jours. Si morsure : **amoxicilline/acide clavulanique** (schéma spécifique non exigé selon ton ronéo).",conseils:"Repérer la porte d'entrée, vérifier allergie, observance, évolution clinique et signes d'aggravation ; ne pas gérer comme simple rougeur en automédication."},
    {titre:"Furoncle · p. 60–61",orientation:"**Orientation médicale systématique à discuter selon le cours** ; impérative si anthrax, lésions multiples, fièvre ou abcédation.",traitement:"Isolé : ne pas manipuler, lavage eau-savon 1 fois/j, protection par pansement, **pas d'antibiotique**. Compliqué : mesures d'hygiène et antibiothérapie orale prescrite ; incision par professionnel si nécessaire.",conseils:"Ne pas percer ni presser, lavage des mains et surveillance extension/fièvre."},
    {titre:"Panaris péri-unguéal · p. 62–64",orientation:"**Orienter** si abcès, absence d'amélioration après 3 jours, diabète, immunodépression ou ongle incarné (podologue).",traitement:"Sans abcès : lavage eau-savon puis séchage, pansement sec, **bains d'eau chaude 15 min, 4 fois/j**. Le cours ne retient pas de plus-value des bains d'Hexomédine. Cas à risque : antibiotique oral sur prescription.",conseils:"Éviter traumatismes et manipulation d'aliments ; surveiller douleur, tuméfaction, pus et extension."}
  ];
  const PEC_PROTOCOLS = {"Verrues":[["Cryothérapie WARTNER Cryopharma","Main 20 s ; pied 40 s ; attendre 14 j ; maximum 3 applications","Nettoyer et sécher, appliquer l'embout sur la verrue selon la notice. Le froid provoque la nécrose. Vérifier localisation, âge et contre-indications."],["Kératolytiques DUOFILM, KERAFILM, POMMADE COCHON","1 fois/j, de préférence le soir","Nettoyer/sécher, protéger la peau saine avec un vernis, limer légèrement avant chaque nouvelle application, appliquer uniquement sur la verrue. Éviter acides très corrosifs."]],"Condylomes":[["Podophyllotoxine CONDYLINE","2 fois/j pendant 3 j ; renouvelable chaque semaine, max 5 semaines","Traitement après consultation. Vérifier le schéma à chaque délivrance selon le CM."]],"Molluscum contagiosum":[["Hygiène et protection des lésions","Quotidien","Lavage des mains, pansement, ne pas partager le linge, sécher les lésions en dernier, ongles courts. Cryothérapie et curetage : traitements médicaux douloureux."]],"Herpès labial":[["Aciclovir crème ACTIVIR","5 fois/j pendant 5 j","Débuter aux picotements, idéalement dans les 12 premières heures. Mains propres, application locale. Éviter contacts buccaux ; pas de corticoïde."]],"Varicelle":[["Chlorhexidine aqueuse DIASEPTYL","1 à 2 fois/j","Soins locaux avec antiseptique aqueux, produit lavant sans savon, spray asséchant ; paracétamol si besoin. Pas d'AINS, d'aspirine ou d'éosine."]],"Zona":[["Valaciclovir ZELITREX 500 mg","2 comprimés 3 fois/j pendant 7 j","Antiviral prescrit, à débuter dans les 72 h. Zona ophtalmique : urgence."],["Lidocaïne VERSATIS","Max 12 h de pose ; max 3 emplâtres simultanés","Emplâtres prescrits pour douleurs neuropathiques post-zostériennes."]],"Poux":[["Diméthicone POUXIT, PARANIX","2 applications à 7 jours d'intervalle","Lotion sur cheveux secs, temps de pose selon spécialité, shampoing doux, puis peigne fin. Ne pas traiter les personnes non infestées."],["Peigne fin et environnement","Peigne 30 min, 2 à 3 fois/j selon CM","Cheveux mouillés ; linge à 60 °C ou sac clos 15 jours. Éviter sprays, surtout asthmatiques."]],"Gale":[["Perméthrine TOPISCAB","J0 et J8 ; pose 8 h","Fine couche le soir selon zones indiquées, puis lavage eau-savon. Traitement des contacts."],["Benzoate de benzyle ASCABIOL","J0 et J8 ; pose 24 h (12 h avant 2 ans)","Deux badigeonnements espacés de 15 min (un seul avant 2 ans), puis lavage eau-savon."],["Ivermectine STROMECTOL","200 µg/kg en une prise selon prescription","À distance des repas : 2 h avant et après ; deuxième dose J21 non systématique selon CM."],["APAR environnement","Pulvériser à 30 cm ; laisser agir 4 h","Aérer ; ne pas utiliser literie pendant 12 h ni vêtements pendant 2 h. Linge à plus de 60 °C ou sac hermétique 4 j."]],"Tiques":[["Tire-tique","Retrait dès découverte","Retirer uniquement avec tire-tique, désinfecter, surveiller 1 mois. Pas d'éther."],["Amoxicilline, érythème migrant","Adulte 3–4 g/j en 3 prises ; enfant 50 mg/kg/j en 3 prises ; 14 j","Après diagnostic médical ; parfois 21 j si lésions multiples ou signes généraux selon CM."],["Doxycycline, érythème migrant","Adulte 200 mg/j en 2 prises ; enfant >8 ans 4 mg/kg/j en 2 prises (max 200 mg) ; 14 ou 21 j","Sur prescription. Alternative du CM : azithromycine 500 mg/j pendant 7 j."]],"Mycoses cutanées":[["Éconazole, ciclopirox local","CM : 2 applications/j pendant 7 j puis 2 semaines si efficace","Nettoyer et sécher. Crème/gel sur peau, poudre dans les plis, spray/solution zones pileuses. Vérifier notice par spécialité."]],"Mycoses génitales":[["MYLEUGYNE (éconazole)","1 ovule le soir","Voie vaginale ; CM : possibilité de renouveler le lendemain matin en cas de récidive."],["LOMEXIN (fenticonazole)","1 ovule le soir, renouveler à J3","Introduire par voie vaginale ; bien distinguer des autres schémas."],["MONAZOL (sertaconazole)","1 ovule le soir, renouveler à J7","Introduire par voie vaginale."],["MYCOHYDRALIN (clotrimazole)","200 mg : 1 comprimé vaginal/j pendant 3 j ; 500 mg : 1 prise, renouvelable J3 si symptômes","Introduire par voie vaginale. Conseils d'hygiène et orientation si signes atypiques."]],"Impétigo":[["Mupirocine locale","2 à 3 applications/j pendant 5 j chez enfant selon prescription","Laver eau-savon, sécher, appliquer, pansement sec. Pas d'antiseptique systématique selon CM."]],"Érysipèle / DHBNN":[["Amoxicilline","50 mg/kg/j en 3 prises, max 6 g/j pendant 7 j","Consultation systématique. Vérifier allergie. Si morsure, amoxicilline/acide clavulanique selon CM."],["Pristinamycine / clindamycine","Pristinamycine 1 g 3 fois/j ; clindamycine 1,8 g/j en 3 prises (2,4 g si >100 kg) ; 7 j","Alternatives prescrites si allergie pénicillines."]],"Furoncle":[["Soins locaux","Lavage eau-savon 1 fois/j","Ne pas percer ni manipuler ; protéger avec pansement. Pas d'antibiotique si isolé selon CM."]],"Panaris péri-unguéal":[["Bains chauds et pansement","15 min, 4 fois/j","Si pas d'abcès : eau-savon, séchage, bains chauds, pansement sec. Orienter si abcès, terrain à risque ou échec J3."]],"Acné":[["CURASPOT 5 % (peroxyde de benzoyle)","1 à 2 fois/j","Sur peau propre et sèche, laisser agir puis rincer. Irritation, photosensibilisation, décoloration textiles."],["Rétinoïdes locaux trétinoïne, adapalène","Le soir un jour sur deux, puis tous les soirs si toléré","Mains propres, peau sèche, petite quantité, hydratant matin et protection solaire. CI grossesse/allaitement."],["Doxycycline / lymécycline","100 mg/j / 300 mg/j","Sur prescription ; photosensibilité, œsophagite, interactions fer, zinc, calcium, vitamine A."]],"Rosacée":[["ROZEX (métronidazole), FINACEA (acide azélaïque)","2 applications/j pour chacun selon CM","Application locale ; nettoyant doux à l'eau tiède. Pas de dermocorticoïdes."],["Doxycycline orale","50 mg/j pendant 3 à 4 mois","Formes sévères sur prescription ; réévaluation."]],"Psoriasis":[["ENSTILAR (calcipotriol + bétaméthasone)","1 fois/j pendant 4 semaines ; max 15 g/j et 30 % surface","Agiter, pulvériser à au moins 3 cm, flacon non horizontal. 2 s = 0,5 g ; 60 g doit durer au moins 4 j."]],"Dermatite séborrhéique":[["SEBIPROX (ciclopirox shampooing)","2 à 3 fois/semaine","Cuir chevelu ; mode d'emploi exact selon notice. Éviter bains chauds et frottements."],["MYCOSTER crème (ciclopirox)","2 fois/j pendant 4 semaines","Visage/thorax selon prescription."],["KELUAL DS","Shampooing 2–3 fois/semaine 3–6 semaines puis 1–2 fois/semaine ; crème 2 fois/j 2 semaines puis 2 fois/semaine","Entretien : 2–4 applications/mois selon CM."]],"Urticaire":[["Cétirizine / loratadine","CM : cétirizine dès 6 ans, ½ à 1 cp/j selon âge ; loratadine dès 12 ans 1 cp/j","Vérifier âge et spécialité. Œdème langue/lèvres avec gêne respiratoire : urgence."]],"Eczéma de contact / dermatite atopique":[["Émollient et dermocorticoïde","Émollient après douche ; dermocorticoïde selon ordonnance","Nettoyant surgras sans savon, douche tiède, tamponner. Ne pas hydrater les plaques suintantes selon CM ; choisir puissance DC selon âge et site."]],"Alopécies":[["ALOPEXY (minoxidil)","1 mL matin et soir ; 7 pressions selon flacon du CM","Sur cuir chevelu sec, du centre vers périphérie. Résultat après 3 mois ; repousse 6–12 mois."]],"Kératose actinique":[["ALDARA (imiquimod)","3 applications/semaine pendant 4 semaines","Laver/sécher, appliquer, laver mains avant/après. Dermatologue systématique."],["ZYCLARA (imiquimod)","1 fois/j 2 semaines, pause 2 semaines, puis 2 semaines","Schéma différent d'ALDARA, vérifier prescription."],["EFFUDIX (fluorouracile)","1 à 2 fois/j pendant 3 à 4 semaines","Laver/sécher, appliquer sur lésions, laver mains. Réaction inflammatoire attendue."]],"Dermocorticoïdes":[["Dermocorticoïdes locaux","1 à 2 applications/j selon spécialité","Appliquer sur toute zone atteinte. 1 unité phalangette = 0,5 g = 2 paumes. Arrêter peau normale selon CM ; pas de décroissance systématique."]],"Protection solaire":[["Écrans solaires","Renouveler toutes les 2 h et après baignade","Quantité suffisante : 2 mg/cm² ; crème visage, stick lèvres/nez/oreilles, lait corps. Éviter brumes."]],"Cors, durillons, hyperkératose":[["Kératolytiques / hydrocolloïdes","Selon spécialité","Bain de pieds, sécher, limer doucement, protéger peau saine, appliquer sur cor ; hydrocolloïde jusqu'au décollement. Orienter diabète/neuropathie."]],"Tatouages et piercings":[["Soins de tatouage","Nettoyage 2 fois/j ; cicatrisant 2 à 3 fois/j","Mains propres, eau tiède/savon doux, rinçage, séchage, antiseptique aqueux puis crème. Pas d'alcool."],["Piercing buccal","Bain de bouche sans alcool 2 fois/j pendant 7 j","Brossage des dents, éviter manipulations, consulter si infection."]],"Gelures":[["Réchauffement","Progressif","Mains sous aisselles ou bain tiède ; pas de massage, frottement ni chaleur sèche. Orienter si cloques/perte sensibilité."]],"Lucite estivale bénigne":[["Soins locaux","Selon prescription","Nettoyant sans savon, apaisant ; dermocorticoïde faible ou anti-H1 si prurit important. Photoprotection."]],"Hyperhidrose":[["Sels d'aluminium ETIAXIL","Selon notice","Antitranspirant obstruant les canaux sudoripares. Le CM ne détaille pas la fréquence par spécialité."]],"Chenilles processionnaires":[["Anti-H1 / dermocorticoïdes","Selon prescription","Symptomatique ; éviter poils urticants. Pas de posologie précisée dans le CM."]]};
  const PEC_GROUPES = [
    {titre:"Dermatoses virales",cles:["Verrues","Condylomes","Molluscum contagiosum","Herpès labial","Varicelle","Zona"]},
    {titre:"Dermatoses parasitaires",cles:["Poux","Gale","Tiques"]},
    {titre:"Dermatoses fongiques",cles:["Onychomycoses","Mycoses cutanées","Mycoses génitales"]},
    {titre:"Dermatoses bactériennes",cles:["Impétigo","Érysipèle / DHBNN","Furoncle","Panaris péri-unguéal"]},
    {titre:"Dermatoses inflammatoires",cles:["Acné","Rosacée","Psoriasis","Dermatite séborrhéique","Eczéma de contact / dermatite atopique","Urticaire"]},
    {titre:"Autres atteintes, prévention et dermocorticoïdes",cles:["Hyperhidrose","Gelures","Tatouages et piercings","Cors, durillons, hyperkératose","Kératose actinique","Chenilles processionnaires","Alopécies","Lucite estivale bénigne","Protection solaire","Dermocorticoïdes"]}
  ];
  const fichePEC = p => {
    const nom=p.titre.split(" · p.")[0];
    const topic = pecRecallCatalog().groups.get("dermato").flatMap(group => group.topics).find(x => x.title === nom);
    const source = nom === "Onychomycoses" ? "Diapos 42–46 et ronéo CM4. Les précisions des RCP sont indiquées dans les sous-parties concernées."
      : esc(p.titre.match(/p\. .*/)?.[0] || "");
    return `<details class="fc-accordion fc-condition"><summary><span>${esc(nom)}</span><span class="fc-chevron">⌄</span></summary>
      <div class="fc-detail pec-content">${topic.cards.map(card => `<section class="pec-block"><h4>${esc(card.title)}</h4>${pecRecallAnswer(card)}</section>`).join("")}
      <p class="fc-secondary">Diaporama de M. Petit · ${source}</p></div></details>`;

  };
  const encartPEC = () => '' + PEC_GROUPES.map(g=>'<details class="fc-accordion fc-family"><summary><span>'+esc(g.titre)+' <small>('+g.cles.length+')</small></span><span class="fc-chevron">⌄</span></summary><div class="fc-family-body">'+g.cles.map(k=>{const p=PEC_DERMATO.find(x=>x.titre.split(" · p.")[0]===k);return p?fichePEC(p):''}).join('')+'</div></details>').join('');
  const DISP_DETAILS = {"osteoporose":{"source":"Prérequis Ostéoporose2026","groups":[["Évaluation et sécurité","Fractures de fragilité, risque de chute, corticothérapie, apport calcium/vitamine D, fonction rénale et santé bucco-dentaire à vérifier.","Douleur œsophagienne, mâchoire ou cuisse inhabituelle : orientation ; prévenir les chutes."],["Bisphosphonates oraux","Alendronate : 70 mg une fois/semaine ; risédronate : 5 mg/j, 35 mg/semaine ou 75 mg deux jours consécutifs/mois selon spécialité.","Au lever à jeun, grand verre d'eau plate, avaler entier ; rester debout/assis au moins 30 min ; respecter le délai avant aliments/autres médicaments selon RCP."],["Autres traitements","Acide zolédronique : 5 mg IV une fois/an ; raloxifène : 60 mg/j (risque thromboembolique) ; tériparatide FORSTEO : 20 µg SC/j, maximum 24 mois.","Tériparatide dans cuisse ou abdomen ; expliquer injection et vertiges/hypotension initiale. Raloxifène à n'importe quelle heure, avec ou sans repas."],["Dénosumab — point critique","PROLIA : 60 mg SC tous les 6 mois, cuisse, abdomen ou haut du bras.","Hypocalcémie, ostéonécrose de mâchoire, infections ; **ne jamais arrêter sans relais médical par bisphosphonate** : rebond osseux et fractures."]]},"goutte":{"source":"Prérequis Goutte2026","groups":[["Crise et colchicine","Colchicine, AINS ou corticoïde selon patient ; colchicine à marge thérapeutique étroite.","Diarrhée = signal de toxicité : cours demande réduction à 0,5 mg voire arrêt ; avis médical si signes importants. Contre-indiquée si clairance créatinine <30 mL/min."],["Interactions majeures","Colchicine : inhibiteurs CYP3A4/P-gp, notamment macrolides sauf spiramycine selon CM et pristinamycine ; statines = risque de myopathie.","COLCHIMAX contient tiémonium et opium : somnolence, symptômes digestifs potentiellement masqués."],["Allopurinol","Début progressif selon fonction rénale : cours 50–100 mg/j si Cl >60 ; 50 mg/j si Cl 30–60, titrer sur uricémie.","Prendre fin/après repas ; éruption surtout dans les deux premiers mois : arrêt et avis médical urgent (toxidermie grave)."],["Prévention des crises et cible","Colchicine 0,5–1 mg/j au moins 6 mois lors de l'instauration d'hypouricémiant ; 0,5 mg/j si IR légère, 0,5 mg un jour sur deux si IR modérée selon CM.","Cible uricémie <360 µmol/L ; <300 µmol/L dans les situations sévères. Fébuxostat : prudence pathologie cardiovasculaire sévère."]]},"anemies":{"source":"UE disp Boulin anémies2026","groups":[["Avant de traiter","NFS, VGM, ferritine, contexte clinique ; distinguer carence martiale, B9, B12 et autres causes.","Saignement actif ou anémie sévère/symptomatique : orientation. Ne pas donner systématiquement du fer à toute femme enceinte."],["Fer oral","**100–200 mg de fer élément/j** selon Boulin : vérifier le fer élément, non la masse du sel.","De préférence hors repas ; pendant repas si douleurs abdominales. Selles noires, goût métallique, troubles digestifs ; paille si poudre liquide pour éviter coloration dentaire."],["Interactions et suivi du fer","Éloigner de plus de 2 h : cyclines, fluoroquinolones, bisphosphonates, lévothyroxine, calcium, magnésium.","Éviter thé/café à proximité ; vitamine C peut améliorer absorption ; tenir hors de portée des enfants. Surveiller hémoglobine et ferritine."],["Folates","Carence : acide folique/folinique 5–15 mg/j en 1–2 prises selon CM.","Prévention grossesse : 400 µg/j de 1 mois avant conception jusqu'à 8 semaines ; 5 mg/j si haut risque. Rechercher déficit B12 avant traitement isolé d'une macrocytose."]]},"hbp":{"source":"UE disp Boulin HBP2026","groups":[["Orientation et signes d'alerte","Rétention aiguë d'urines, hématurie importante, fièvre avec symptômes urinaires, douleur intense : orientation urgente.","Rechercher dysurie, pollakiurie, nycturie, médicaments aggravants, fonction rénale."],["Alpha-bloquants","Relaxent prostate et col vésical ; alfuzosine LP 10 mg/j ; silodosine UROREC : 4 mg/j dans certains cas du CM, 4 mg si ClCr <50 mL/min selon Boulin.","Hypotension orthostatique, vertiges, chutes : lever progressif. Prudence âgés, coronariens, antihypertenseurs ; interactions inhibiteurs puissants CYP3A4, tamsulosine 3A4/2D6."],["Inhibiteurs 5-alpha-réductase","Finastéride et dutastéride, surtout prostate >40 g selon CM ; effet lent, réduction volume.","**PSA diminué d'environ 50 %** : le prescripteur en tient compte (CM : multiplier le PSA mesuré par 2 pour dépistage). Troubles sexuels."],["Alternatives et surveillance","PERMIXON/TADENAN cités ; bithérapie possible si monothérapie insuffisante mais effets indésirables se cumulent.","Chirurgie = traitement curatif selon support ; suivi symptômes, tension, observance, troubles sexuels."]]},"bipolaire":{"source":"UE disp Boulin troubles bipolaires2026","groups":[["Lithium : prise et surveillance","À heures fixes, plutôt le soir selon CM ; lithiémie régulière indispensable, respecter horaire du prélèvement et ordonnance.","Surveiller créatininémie, TSH, poids, glycémie, lipides et risque cardiaque selon patient."],["Lithium : toxicité","Déshydratation, diarrhée, vomissements, chaleur, régime désodé et diurétiques favorisent toxicité.","**Confusion, ataxie, tremblements importants, troubles neurologiques ou diarrhées sévères = avis médical immédiat**. Éviter AINS en automédication."],["Valproate et dérivés","DEPAKINE, DEPAMIDE, DEPAKOTE : sédation, prise de poids, troubles digestifs (prise au milieu du repas), tremblements.","Tératogénicité majeure, contraception et conditions réglementaires de prescription/délivrance à vérifier ; ne pas interchanger/associer arbitrairement les dérivés."],["Surveillance et sécurité","Risque hépatique, hématologique, éruption SJS/Lyell, interaction avec lamotrigine.","Contrôles ASAT/ALAT et NFS selon CM ; ne pas arrêter brutalement, évaluer observance et signes de rechute."]]},"inf-gyn":{"source":"Prérequis Infections gynécologiques2026","groups":[["Triage","Différencier vaginose bactérienne, candidose et trichomonase (IST).","Fièvre, douleurs pelviennes, grossesse, pertes atypiques, récidives ou suspicion IST : orientation."],["Vaginose bactérienne","Métronidazole FLAGYL 500 mg : **1 g/j en 2 prises pendant 7 jours**, pendant repas ; tinidazole FASIGYNE : **2 g dose unique** hors repas ; secnidazole SECNOL : **2 g dose unique** début repas.","Troubles digestifs, coloration urines, effet antabuse mentionné dans le CM ; vérifier les consignes de chaque RCP."],["Trichomonase","Métronidazole, secnidazole, tinidazole ou ornidazole ; ornidazole **1 g/j en 2 prises pendant 5 jours**, ou 1,5 g après repas du soir selon support.","IST : dépistage et prise en charge partenaires ; répétition d'une monodose à J15 uniquement selon schéma prescrit."],["Candidose, HSV, HPV","Antifongiques vaginaux : expliquer insertion le soir, renouvellement propre à chaque spécialité, crème externe si indiquée.","Fluconazole 150 mg hebdomadaire d'entretien pour certaines récidives = décision médicale. HSV : antiviraux dès prodromes ; HPV : vaccination GARDASIL 9 selon âge."]]},"mucoviscidose":{"source":"Prérequis et cas Mucoviscidose2026","groups":[["Analyse d'ordonnance","Vérifier génotype, âge, poids, fonction respiratoire, insuffisance pancréatique, infections, interactions et cohérence des associations.","Surveillance hépatique et CYP3A des modulateurs CFTR ; formes pédiatriques non interchangeables."],["Modulateurs CFTR","KAFTRIO + KALYDECO, SYMKEVI + KALYDECO, ORKAMBI et ALYFTREK : schémas différents, ordonnance spécialisée.","Prise avec aliments lipidiques lorsque RCP le demande ; ORKAMBI contient lumacaftor inducteur puissant CYP3A. Ne pas inventer dose sans âge, poids, génotype."],["Enzymes pancréatiques","CREON : <4 ans **1 000 unités lipase/kg/repas** au départ ; >4 ans **500 unités/kg/repas** ; ajustement selon clinique.","Pendant ou immédiatement après repas, ne pas écraser granulés gastro-résistants. Max **2 500 U/kg/repas, 10 000 U/kg/j ou 4 000 U/g de graisses** selon cours."],["Respiratoire et nutrition","PULMOZYME **2 500 U/2,5 mL : 1 nébulisation/j**, parfois 2/j après 21 ans selon cours ; vitamines A, D, E, K, NaCl, calcium selon ordonnance.","**Ne pas diluer ni mélanger PULMOZYME** dans cuve ; certains nébuliseurs ultrasoniques inadaptés ; expliquer hygiène matériel, surveiller stéatorrhée et poids."]]}};
  const encartDisp = f => { const d=DISP_DETAILS[f.id]; if(!d) return ""; return '<p class="fc-guidance">Fiche de dispensation : ouvre chaque sous-partie pour consulter les posologies, l’administration, les risques et les conseils.</p>'+d.groups.map(([titre,dose,conseil],i)=>'<details class="fc-accordion fc-family"><summary><span>'+(i+1)+'. '+esc(titre)+'</span><span class="fc-chevron">⌄</span></summary><div class="fc-detail"><div class="fc-product"><strong>Traitement / points à vérifier</strong><p>'+fmt(dose)+'</p></div><div class="fc-product"><strong>Administration, risques et conseils</strong><p>'+fmt(conseil)+'</p></div></div></details>').join('')+'<p class="fc-secondary">Source : '+esc(d.source)+'. Adapter à la spécialité, au patient et à l’ordonnance ; vérifier les RCP.</p>'; };
  const VOYAGE_DETAIL = [
  [
    "Interrogatoire et orientation",
    [
      [
        "Questions systématiques",
        "Pour qui ? Âge, poids, grossesse/allaitement, pathologies, allergies, traitements pris et automédication. Quel symptôme, depuis quand et avec quelle évolution ?",
        "Avant départ : itinéraire précis et escales, dates, saison, zone urbaine/rurale, hébergement, activités, accès aux soins et carnet vaccinal. Au retour : date de sortie de zone, prises de la prophylaxie, répulsifs, eau/alimentation, baignade en eau douce, piqûres et morsures. Diapos 2 et 44 + CM2.",
        ""
      ],
      [
        "Signaux d'alarme au retour",
        "==Toute fièvre pendant ou dans les 3 mois suivant un séjour en zone impaludée impose une évaluation médicale urgente==, même avec une prophylaxie suivie. Donner les dates et pays.",
        "Le logigramme de la diapo 44 rappelle d’évoquer selon les expositions paludisme, dengue, chikungunya, bilharziose, anguillulose, Zika ou fièvre hémorragique. Rechercher rash, pétéchies, arthralgies, signes digestifs, saignement et troubles neurologiques. Ne pas attendre une fièvre périodique. Appeler le 15/112 si confusion, malaise sévère, convulsions, détresse respiratoire ou hémorragie importante.",
        "hcsp"
      ]
    ]
  ],
  [
    "Diarrhée du voyageur : prise en charge",
    [
      [
        "Reconnaître",
        "Au moins 3 selles liquides/24 h ; crampes, nausées/vomissements, parfois fièvre ou sang/glaires. Causes : E. coli entérotoxinogène surtout, Salmonella, rotavirus, Giardia.",
        "Transmission surtout eau et aliments ; zones à risque citées : Asie, Moyen-Orient, Afrique, Mexique, Amérique centrale et du Sud."
      ],
      [
        "Quand orienter",
        "==Fièvre, selles glairo-sanglantes, vomissements incoercibles, déshydratation ou altération de l’état général : avis médical.== Grossesse, personne âgée, enfant <2 ans : seuil bas. Consulter si pas d’amélioration à 48 h.",
        "Le CM2 détaille le pli cutané, la baisse des urines et des larmes, la perte de poids et les troubles de la vigilance. Si le patient ne peut pas boire ou présente des signes sévères, orienter immédiatement.",
        ""
      ],
      [
        "SRO · ADIARIL®, VIATOL®",
        "==Réhydrater en première intention.== Glucose et sodium favorisent l’absorption d’eau. Pour les SRO cités : 1 sachet entier dans **200 mL d’eau**, selon la notice, puis 24 h au réfrigérateur. Ni sucre ni jus ajouté.",
        "Diapo 6 : si pertes estimées <5 %, une cuillère à café toutes les 2–3 min la 1re heure, puis espacer selon tolérance, objectif 50 mL/kg sur 4 h. Compenser 10 mL/kg par selle liquide et 5 mL/kg par vomissement. À 5–8 % de déshydratation : évaluation clinique, repère du cours 50–100 mL/kg sur 4 h, en fractionnant. Continuer l’allaitement, reprendre les apports habituels selon tolérance et surveiller urines, boissons et poids.",
        ""
      ],
      [
        "Racécadotril · TIORFAST®",
        "**TIORFAST 100 mg adulte** : 1 gélule d’emblée puis prises réparties de préférence avant les repas. ==Maximum 3 gélules par 24 h, prise initiale comprise. Arrêt à 2 selles moulées ou après 12 h sans selle. RCP : maximum 3 jours.==",
        "Le CM conseille une réévaluation à 48 h, cohérente avec son seuil d’orientation. Antisécrétoire intestinal via inhibition de l’enképhalinase. Toujours associer la réhydratation. Orienter si fièvre, sang/pus, diarrhée chronique ou après antibiotiques. Éviter pendant grossesse/allaitement. Céphalées et réactions cutanées possibles. Vérifier l’association aux IEC et le risque d’angiœdème ; arrêt et urgence si gonflement du visage ou de la langue ou gêne respiratoire.",
        "tior"
      ],
      [
        "Lopéramide · IMODIUM®",
        "**IMODIUMCAPS 2 mg dès 15 ans** : 2 gélules d’emblée puis 1 après chaque selle non moulée. ==Maximum 6 gélules/j et 2 jours.== Le chiffre de 8/j du cours concerne certaines formes prescrites.",
        "Agoniste opioïde périphérique qui ralentit le transit. Réserver à une diarrhée aqueuse gênante. Éviter en cas de fièvre, sang, colite post-antibiotiques ou poussée de rectocolite. Arrêter si constipation ou distension. Vérifier notamment itraconazole, quinidine ou ritonavir (exposition augmentée). Le surdosage expose à des troubles du rythme.",
        "imodium"
      ],
      [
        "Diosmectite · SMECTA®",
        "Adsorbant cité dans le CM2. Le HCSP relève une efficacité non démontrée dans la diarrhée du voyageur. Le SRO reste prioritaire.",
        "Si utilisé dans une indication autorisée, surveiller la constipation et espacer les autres prises orales de plus de 2 h si possible. Le CM2 signale la précaution liée aux traces de plomb, en particulier avant 2 ans.",
        "hcsp"
      ],
      [
        "Autres traitements",
        "Ronéo : phloroglucinol, trimébutine, anti-ballonnements et probiotiques sont évoqués. Le niveau de preuve des probiotiques dans la diarrhée du voyageur reste faible.",
        "Diapo 8 : légère si les activités sont préservées, modérée si elles sont gênées, sévère si elles sont impossibles. ==Une dysenterie est sévère.== Antibiotiques et ralentisseurs n’ont pas leur place en conseil systématique. Toute forme sévère impose une évaluation.",
        "hcsp"
      ],
      [
        "Antibiothérapie : décision médicale",
        "Le cours cite azithromycine et fluoroquinolones dans les formes sévères. Le HCSP réserve la prescription probabiliste aux formes sévères ou terrains à haut risque en l’absence d’accès rapide à un diagnostic.",
        "Adulte : azithromycine 1 g PO en une fois ou 500 mg/j pendant 3 jours, hors AMM dans cette indication, de première intention en cas de dysenterie ou de forme sévère associée à l’Asie. Alternative selon contexte : ciprofloxacine 500 mg PO 2 fois/j pendant 3 jours à fonction rénale normale. Vérifier notamment QT, électrolytes et colchicine (azithromycine), ainsi que tizanidine, cations et risques tendineux/neurologiques (ciprofloxacine). Chez l’enfant, avis et prescription au poids.",
        "hcsp"
      ]
    ]
  ],
  [
    "Prévenir la diarrhée : eau et aliments",
    [
      [
        "Alimentation",
        "Se laver les mains avant/après repas ; éviter coquillages, crustacés insuffisamment cuits, crudités, lait cru/non pasteurisé et repas réchauffés.",
        "Peler les fruits, cuire viande/œufs/poisson/crustacés. Règle du CM : « Pelez, faites cuire, faites bouillir ou n'en mangez pas »."
      ],
      [
        "Eau potable · AQUATABS®",
        "Eau embouteillée, bouillie ou désinfectée ; dérivés chlorés **AQUATABS® : attendre 30 min** selon CM.",
        "Respecter la dose en fonction du volume et de la qualité de l'eau selon la notice."
      ],
      [
        "Conservation de l'eau · MICROPUR CLASSIC®",
        "Ions argent : **attendre 2 h** avant consommation ; conservation annoncée **jusqu'à 6 mois** selon CM.",
        "Principalement pour conserver une eau déjà propre : action bactéricide/virucide faible. Ne pas présenter comme une désinfection fiable d'eau contaminée."
      ]
    ]
  ],
  [
    "Répulsifs et protection antivectorielle",
    [
      [
        "Choix du répulsif",
        "Le CM retient âge, grossesse, antécédents, destination et vecteur. DEET : odeur, irritation, altération des plastiques/textiles. IR3535 et icaridine : autres actifs cités.",
        "La diapo 13 donne 30 % de DEET comme repère contre l’anophèle et le ronéo évoque 50 % en zone à risque. ==Choisir une formulation autorisée compatible avec l’âge, la grossesse et le vecteur, selon son étiquette.== Chez le nourrisson, privilégier vêtements couvrants et moustiquaire. Les anciennes concentrations des diapos 10–11 ne s’appliquent pas uniformément.",
        "hcsp"
      ],
      [
        "Mode d'application",
        "==Appliquer d’abord la crème solaire, puis le répulsif.== Sur les zones découvertes, sans contact avec yeux, plaies ni muqueuses. Pour le visage, appliquer avec les mains. Chez l’enfant, application par l’adulte, en évitant les mains.",
        "Respecter la fréquence, la durée et les conditions de renouvellement de la notice, notamment après baignade. Le CM donne 4–8 h comme ordre de grandeur. Allaitement : éviter le sein et se laver les mains avant la tétée.",
        ""
      ],
      [
        "Ce qu'il faut éviter",
        "Le ronéo rapporte d’abord les sprays pour vêtements, puis la mise à jour. ==Retenir la diapo 12 : éviter les sprays de perméthrine sur les vêtements.==",
        "Les bracelets, rubans et huiles essentielles seules, dont l’huile essentielle d’eucalyptus citronné, n’apportent pas une protection fiable. Associer vêtements couvrants et moustiquaire en bon état. Vérifier la durée annoncée par le fabricant.",
        ""
      ],
      [
        "Moustiquaires",
        "Vérifier absence de trous et border de chaque côté ; durées indiquées **6–8 mois**, ou **4 ans** pour modèles longue durée.",
        "Complément essentiel à la protection cutanée ; vérifier le produit et sa notice."
      ]
    ]
  ],
  [
    "Paludisme : chimioprophylaxie",
    [
      [
        "Décision avant départ",
        "Prendre en compte pays et zones exactes, saison, âge, poids, grossesse, épilepsie, dépression/troubles psychiques, insuffisance rénale, interactions (AVK, antibiotiques, antirétroviraux), antécédents de mauvaise tolérance, observance, coût et résistances.",
        "**Choix du médicament et dose : prescription personnalisée**, non déductibles de la seule destination nationale."
      ],
      [
        "Atovaquone + proguanil",
        "**MALARONE 250/100 mg adulte** : 1 comprimé/j. Forme enfant **62,5/25 mg** : 11–<21 kg, 1/j ; 21–<31 kg, 2/j ; 31–40 kg, 3/j selon le HCSP. Au seuil de 40 kg, vérifier le RCP de la présentation prescrite.",
        "==Commencer la veille de l’entrée en zone à risque (le RCP autorise aussi le jour même), poursuivre 7 jours après en être sorti.== À heure fixe, avec repas ou lait. Répéter la prise si vomissement dans l’heure. Inhibition de la chaîne respiratoire du parasite par l’atovaquone, potentialisée par le proguanil. Troubles digestifs, céphalées ; prophylaxie contre-indiquée si ClCr <30 mL/min. Vérifier INR sous AVK ; rifampicine/rifabutine et métoclopramide peuvent réduire l’exposition.",
        "hcsp"
      ],
      [
        "Méfloquine",
        "**LARIAM 250 mg, dernière intention.** Adulte/>45 kg : 1 comprimé par semaine. Enfant 15–19 kg : ¼ ; 20–30 kg : ½ ; 31–45 kg : ¾. ==J−10 puis J−3, même jour chaque semaine, et 3 semaines après la sortie de zone.==",
        "Antipaludique actif sur les formes sanguines. De préférence au repas avec de l’eau. Vérifier antécédents psychiatriques ou convulsifs, insuffisance hépatique sévère, valproate et risque rythmique. Présenter la carte patient. ==Cauchemars inhabituels, anxiété, confusion, symptômes dépressifs ou vertiges : arrêt et avis médical rapide pour organiser le relais.== Le CM déconseille la plongée.",
        "lariam"
      ],
      [
        "Doxycycline",
        "**DOXYPALU** : adulte 100 mg/j ; enfant à partir de 8 ans, 50 mg/j si <40 kg, 100 mg/j si ≥40 kg selon tableau HCSP. ==De la veille jusqu’à 28 jours après avoir quitté la zone à risque.==",
        "Au repas du soir avec un grand verre d’eau, rester assis ou debout, attendre au moins 1 h avant le coucher. Inhibe la synthèse protéique (30S). Photosensibilisation, ulcération œsophagienne, troubles digestifs, candidose. Vérifier âge <8 ans, rétinoïdes systémiques, grossesse (déconseillée au 1er trimestre, contre-indiquée ensuite), allaitement, AVK et espacement fer/antiacides.",
        "hcsp"
      ],
      [
        "Repère d’examen et terrains particuliers",
        "==Atovaquone/proguanil : 7 jours. Méfloquine : 3 semaines. Doxycycline : 4 semaines.== Le délai court à partir de la sortie de zone à risque.",
        "La diapo 16 nuance la limite de poids mentionnée dans le texte et le ronéo. Atovaquone/proguanil 5–7 kg : équivalent à ½ comprimé pédiatrique/j, 8–<11 kg : ¾/j, hors AMM et sous avis spécialisé. Méfloquine <15 kg : hors AMM, prise en charge spécialisée. Grossesse, allaitement, enfant de faible poids ou itinéraire complexe : consultation de médecine des voyages. La chloroquine n’est plus recommandée.",
        "hcsp"
      ]
    ]
  ],
  [
    "Vaccinations du voyageur",
    [
      [
        "Méthode",
        "Vérifier carnet et calendrier français, puis les exigences d’entrée, l’exposition, l’âge, le délai et le terrain. ==Fièvre jaune : centre habilité.== Orienter vers une consultation spécialisée pour établir le programme de voyage.",
        "CM2 : reconnaître les vaccins vivants (ROR, rotavirus, BCG, fièvre jaune, varicelle) et les distinguer des vaccins inactivés. Le type de vaccin conditionne grossesse, immunodépression et coadministrations. Le rappel dTcaP de grossesse est un repère du calendrier, distinct des vaccinations motivées par le voyage.",
        "hcsp"
      ],
      [
        "Hépatite A · AVAXIM®, HAVRIX®, VAQTA®",
        "==Dès 1 an en zone à hygiène précaire, viser 15 jours avant le départ.== AVAXIM 80 (1–15 ans) : rappel 6–10 mois ; AVAXIM 160 (≥16 ans) : 6–12 mois ; HAVRIX 720 (1–15 ans) et 1440 (≥16 ans) : généralement 6–12 mois ; VAQTA 50 adulte : 6–18 mois.",
        "Vaccins inactivés IM. Maladie hépatique chronique, mucoviscidose, greffe et VIH : vigilance renforcée. Sérologie utile selon le CM si ictère antérieur, enfance en zone endémique ou naissance avant 1945. TYAVAX associe hépatite A et typhoïde. ==TWINRIX adulte : M0/M1/M6 au RCP== alors que la diapo 26 et le ronéo transcrivent M0/M2/M8.",
        "twinrix"
      ],
      [
        "Hépatite B · ENGERIX®, HBVAXPRO®",
        "Séjours fréquents ou prolongés en zone de moyenne/forte endémie. ==ENGERIX B : M0/M1/M6 au RCP pour le schéma usuel.== Les supports indiquent M0/M1/M7.",
        "Accéléré avec ENGERIX B20 chez l’adulte dans les situations prévues : J0/J7/J21, + dose à M12, rappel explicité dans le ronéo. Dialyse : 40 µg par séance à M0/M1/M2/M6 et contrôle de réponse selon protocole. Formes ENGERIX B10/B20 et HBVAXPRO 5/10 µg selon âge et terrain. La carte fournie est historique.",
        "engerix"
      ],
      [
        "Méningocoques · NIMENRIX®, MENQUADFI®, MENVEO®",
        "Ceinture africaine en saison sèche, zone épidémique, contacts étroits, sanitaires ou auprès de réfugiés. ACWY : NIMENRIX dès 6 semaines, MENQUADFI dès 12 mois, MENVEO dès 2 ans. NEISVAC est cité en contexte de méningocoque C.",
        "==Au moins 10 jours avant le départ.== Une dose chez le grand enfant/adulte selon indication, vérifier le schéma nourrisson. Hadj/Omra : la diapo 31 distingue 5 ans de validité si le certificat indique le vaccin conjugué et 3 ans sinon. Vérifier exigences et certificat avant départ.",
        "hcsp"
      ],
      [
        "Fièvre jaune · STAMARIL®",
        "==Vaccin vivant en centre habilité.== En principe dès 9 mois, une dose ; certificat valide 10 jours après la primovaccination. Vérifier les obligations pays et transit.",
        "Certificat habituellement valable à vie. Vérifier immunodépression, grossesse, allergie grave à l’œuf, antécédents thymiques et primo-vaccination après 60 ans avec le centre spécialisé.",
        "hcsp"
      ],
      [
        "Encéphalite japonaise · IXIARO®",
        "Vaccin inactivé IM dès 2 mois si exposition pertinente en Asie/Pacifique occidental. J0/J28, 0,25 mL avant 3 ans, 0,5 mL dès 3 ans.",
        "Accéléré possible uniquement entre 18 et 65 ans : 0,5 mL à J0/J7. ==Dernière dose au moins 7 jours avant l’exposition.== Rappels selon âge et risque, protection contre les piqûres.",
        "hcsp"
      ],
      [
        "Encéphalite à tiques · TICOVAC®, ENCEPUR®",
        "Séjours exposés en forêt ou zone rurale d’Eurasie. TICOVAC 0,25 mL (1–15 ans) ou 0,5 mL (≥16 ans) : J0, M1–M3, puis 5–12 mois après la 2e dose. 2e dose possible à J14 si besoin.",
        "ENCEPUR 0,5 mL dès 12 ans : J0, M1–M3, puis 9–12 mois après la 2e dose. Schéma accéléré J0/J7/J21 selon RCP. Vaccins inactivés IM, rappels selon âge/produit, maintien des conseils anti-tiques.",
        "hcsp"
      ],
      [
        "Typhoïde · TYPHIM VI®, VIVOTIF®, TYAVAX®",
        "CM : séjour >1 mois ou conditions d’hygiène précaires en zone endémique. TYPHIM VI dès 2 ans : 1 injection ≥15 jours avant, rappel à 3 ans si risque persistant. VIVOTIF, vaccin vivant oral : dès 5 ans, 1 gélule à J1/J3/J5, vérifier interactions avec antibiotiques et antipaludiques.",
        "TYAVAX combine hépatite A et typhoïde dès 16 ans. ==HCSP octobre 2026 : indication élargie pour le Sénégal==, sauf séjour touristique <15 jours en hôtel aux conditions d’hygiène satisfaisantes. Maintenir les précautions eau/aliments.",
        "hcsp"
      ],
      [
        "Autres vaccins",
        "Rage : RABIPUR ou vaccin rabique Pasteur selon le risque et l’accès aux soins. ==Après exposition, lavage immédiat prolongé et évaluation antirabique urgente, même si vacciné.==",
        "Polio : vérifier le calendrier et les exigences des pays où le virus circule. Grippe : selon calendrier et exposition professionnelle. BCG : enfant exposé en zone à forte incidence. SPIROLEPT au cas par cas. DUKORAL/VAXCHORA : situations ciblées dont certaines missions auprès de malades. La vaccination choléra n’est pas systématique pour les voyageurs.",
        "hcsp"
      ],
      [
        "Espacement des vaccins",
        "Inactivés : simultanément ou à n'importe quel intervalle. Deux vaccins vivants atténués injectables/intranasaux : **même jour ou ≥28 jours**.",
        "Exception signalée par le CM : **2 semaines entre ABRYSVO® et dTcaP chez femme enceinte**."
      ],
      [
        "Dengue : écart entre cours et pratique",
        "Le diaporama écarte QDENGA chez le voyageur. Le HCSP 2026 le recommande à partir de 6 ans si épidémie avérée à destination ou si séjour >1 mois dans une zone répondant au seuil d’endémie défini.",
        "Deux doses SC à au moins 3 mois d’intervalle. Vaccin vivant contre-indiqué en cas de grossesse, d’allaitement ou d’immunodépression. Vérifier l’indication et garder les mesures antimoustiques.",
        "hcsp"
      ],
      [
        "Rougeole et repères du calendrier",
        "Voyage où la rougeole circule fortement : ROR possible dès 6 mois selon le contexte. ==Une dose avant 12 mois est suivie des deux doses habituelles après cet âge.== Évaluer le rattrapage des adultes selon année de naissance et statut vaccinal.",
        "Ronéo : hexavalents du nourrisson (Infanrix Hexa, Hexyon, Vaxelis), rappel vers 6 ans à valence pédiatrique, rappel vers 11–13 ans à doses réduites d’antigènes diphtérie/coqueluche (Boostrixtetra, Repevax). Vérifier calendrier et RCP si remplacement ou rupture.",
        "hcsp"
      ]
    ]
  ],
  [
    "Transport : mal des transports, avion et décalage horaire",
    [
      [
        "Mal des transports : reconnaître",
        "Nausées, vomissements, pâleur, sueurs, céphalées ; bénéfice/risque à individualiser.",
        "Éviter aliments gras/épicés, lire ou regarder téléphone ; en bateau préférer étage inférieur, en avion milieu, s'asseoir dans le sens de déplacement."
      ],
      [
        "MERCALM® · dimenhydrinate + caféine",
        "30 min avant : 6–15 ans ½–1 comprimé/prise (3/j max), >15 ans 1–2 comprimés/prise (6/j max). Renouveler si besoin avec **plus de 6 h** d’écart. Max 3 prises/j.",
        "H1 sédatif et anticholinergique. Vérifier risque de glaucome par fermeture de l’angle et de rétention urinaire. Éviter alcool, sédatifs et cumul anticholinergique. ==La caféine ne supprime pas le risque de somnolence.== Pas de conduite en cas de baisse de vigilance.",
        "mercalm"
      ],
      [
        "NAUSICALM® et NAUTAMINE®",
        "**NAUSICALM sirop (diménhydrinate)** 30 min avant : 2–6 ans 2,5–5 mL (max. 25 mL/24 h) ; >6–15 ans 5–10 mL (max. 50 mL/24 h) ; adulte 15–30 mL par prise. Utiliser la pipette fournie pour les doses pédiatriques.",
        "**NAUTAMINE (diphénhydramine)** 30 min avant : 2–6 ans ½ comprimé écrasé (max. 4 demi-comprimés/j) ; 6–12 ans 1 (max. 4/j) ; >12 ans 1–1½ (max. 6/j). Intervalle d’au moins 6 h. Vérifier la forme et demander s’il y a grossesse ou allaitement. Rechercher un risque de glaucome par fermeture de l’angle, de rétention urinaire ou une prise de sédatifs, comme pour MERCALM. Effets possibles : somnolence, sécheresse buccale, constipation, rétention et parfois agitation paradoxale.",
        "nautamine"
      ],
      [
        "Décalage horaire",
        "Décaler progressivement le coucher vers l'heure de destination ; après arrivée repas aux heures locales, lumière naturelle, sieste de **20–30 min** si besoin.",
        "Mélatonine **0,5–5 mg** près du coucher local (22 h–minuit), selon CM pour vols traversant ≥5 fuseaux horaires ; évaluer statut et produit."
      ],
      [
        "Adapter les médicaments au fuseau horaire",
        "CM : pour 6 h de décalage, exemple de 2 h/j pendant 3 jours. Le ronéo raisonne sur la contraception avant un voyage au Japon.",
        "==Écrire un plan en heures locales en respectant l’intervalle du médicament.== En contraception vérifier le délai d’oubli de la spécialité. Pour insuline, AVK, antiépileptiques et autres traitements à horaire critique, préparer un plan individuel incluant le retour.",
        ""
      ],
      [
        "Prévenir la TVP",
        "Le CM signale un risque accru dès **4 h de vol** ; si facteur de risque, compression classe 2 discutée, efficacité antithrombotique peu établie selon support.",
        "HBPM/fondaparinux mentionnés hors AMM dans ce contexte : décision médicale, jamais en automédication. Bouger les jambes et se lever régulièrement."
      ]
    ]
  ],
  [
    "Chaleur, médicaments et trousse",
    [
      [
        "Épuisement et coup de chaleur",
        "Épuisement : céphalées, nausées, vertiges, crampes, hypotension, tachycardie, dyspnée. **Coup de chaleur : hyperthermie brutale + troubles neurologiques = urgence vitale.**",
        "Le coup de chaleur peut apparaître en **1–6 h** selon CM ; appeler les secours, mise au frais et refroidissement sans attendre."
      ],
      [
        "Médicaments à risque pendant canicule",
        "Diurétiques : pertes hydroélectrolytiques. IEC/ARA2, AINS et autres néphrotoxiques : risque rénal. Lithium, digoxine et antidiabétiques : vigilance en cas de déshydratation. Anticholinergiques : diminution de la sudation.",
        "Diapos 40–42 : aussi médicaments sérotoninergiques, neuroleptiques, vasoconstricteurs, bêtabloquants, antihypertenseurs et sédatifs. Surveiller hydratation, diurèse, TA, poids en cas d’insuffisance cardiaque, créatinine et ionogramme selon terrain. ==Aucun arrêt systématique décidé seul.== L’adaptation des diurétiques discutée dans le cours (grade IIb C) relève du prescripteur.",
        "chaleur"
      ],
      [
        "Traitement d'un coup de chaleur",
        "==Hyperthermie brutale et signes neurologiques : appeler le 15/112 et refroidir immédiatement.== Au frais, retirer le surplus de vêtements, mouiller la peau et ventiler.",
        "Ne rien faire boire si vigilance altérée. Paracétamol inefficace pour le coup de chaleur ; éviter aspirine et AINS (risque rénal accru en déshydratation). L’épuisement sans signe neurologique peut associer crampes, vertiges, tachycardie et hypotension : évaluer urgence et réhydrater si conscient.",
        "chaleur"
      ],
      [
        "Conserver les médicaments",
        "Éviter la voiture surchauffée ; poche isotherme **non réfrigérée** pour médicaments à température ambiante selon CM.",
        "Pour chaîne du froid et médicaments thermosensibles, suivre strictement les conditions de conservation propres à la spécialité."
      ],
      [
        "Trousse à pharmacie",
        "SRO, thermomètre, antiseptique, sérum physiologique, pansements, tire-tique, pastilles de potabilisation si besoin, traitements habituels et ordonnances.",
        "Le CM cite paracétamol, cétirizine, lopéramide et dompéridone. Vérifier les indications et le terrain. Dompéridone : prescription ciblée, attention au QT, aux médicaments qui l’allongent et aux inhibiteurs puissants du CYP3A4. Garder les emballages d’origine, une réserve et les conditions de conservation de la spécialité.",
        "domperidone"
      ],
      [
        "Protection solaire",
        "Le plan du diaporama cite la protection solaire et le ronéo précise l’ordre : ==solaire puis répulsif.== Ombre, vêtements couvrants, chapeau et lunettes.",
        "Sur les zones découvertes, choisir un solaire couvrant UVA et UVB, appliquer généreusement et renouveler selon la notice, notamment après baignade ou transpiration. Vigilance chez l’enfant et sous médicaments photosensibilisants, par exemple la doxycycline.",
        ""
      ],
      [
        "Priorités de révision du CM2",
        "==Interrogatoire et orientation, réhydratation, répulsifs selon terrain, durées 7 j / 3 sem / 4 sem, vaccins vivants, mal des transports et coup de chaleur.==",
        "Le ronéo attire l’attention sur les répulsifs, les valences des rappels et le raisonnement sur les horaires. Les annales de commentaires d’ordonnances disponibles ne permettent pas d’établir la fréquence d’examen de ces points.",
        ""
      ]
    ]
  ]
];
  const VOYAGE_SOURCES = {
  "hcsp": [
    "HCSP · Voyageurs 2026 (avec actualisation)",
    "https://www.hcsp.fr/Explore.cgi/AvisRapportsDomaine?clefr=1528"
  ],
  "tior": [
    "ANSM · RCP de TIORFAST",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/67692513/extrait"
  ],
  "imodium": [
    "ANSM · RCP d’IMODIUMCAPS",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/61203061/extrait"
  ],
  "lariam": [
    "ANSM · RCP de LARIAM",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/65999556/extrait"
  ],
  "twinrix": [
    "EMA · RCP en français de TWINRIX ADULTE",
    "https://www.ema.europa.eu/fr/documents/product-information/twinrix-adult-epar-product-information_fr.pdf"
  ],
  "engerix": [
    "ANSM · RCP d’ENGERIX B",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/65782652/extrait"
  ],
  "mercalm": [
    "ANSM · RCP de MERCALM",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/68461541/extrait"
  ],
  "nautamine": [
    "ANSM · RCP de NAUTAMINE",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/62444574/extrait"
  ],
  "chaleur": [
    "ANSM · Médicaments et fortes chaleurs",
    "https://ansm.sante.fr/uploads/2024/07/09/20240603-ansm-medicaments-chaleur-ansoleil-2.pdf"
  ],
  "domperidone": [
    "ANSM · Dompéridone et risque cardiaque",
    "https://ansm.sante.fr/uploads/2021/04/15/dhpc-190628-motilium.pdf"
  ]
};

  function formatVoyage(text) {
    return fmt(text).replace(/==([^=]+)==/g, '<mark class="fc-travel-key"><strong>$1</strong></mark>');
  }


  const PEC_MEDICATION_PANELS = {
  "Bouchon de cérumen": [
    [
      "",
      "Reconnaître et orienter",
      "Oreille bouchée et baisse auditive progressive, parfois après la baignade.\n==Baisse auditive brutale : avis médical urgent.==\nNe pas instiller de produit si le tympan est perforé ou si son état est incertain, en cas de drain, de chirurgie, d’écoulement ou de douleur importante."
    ],
    [
      "Xylène · CERULYSE",
      "Administration",
      "Réchauffer le flacon entre les mains. Bouchon mou : quelques gouttes. Bouchon dur : le CM donne 10 gouttes, oreille vers le haut pendant 10 min, 3 fois/j avant extraction."
    ],
    [
      "Docusate · DOCULYSE",
      "Administration",
      "Le CM donne 1–2 pulvérisations et un temps de contact de 15–30 min. Suivre la notice du produit."
    ],
    [
      "",
      "Suivi",
      "Pas de coton-tige dans le conduit. Si le bouchon persiste après 3–4 jours, orienter."
    ]
  ],
  "Otite moyenne aiguë purulente : posologie à retenir": [
    [
      "",
      "Avant toute délivrance",
      "==Orienter pour une otoscopie. Ne pas conseiller de gouttes sans examen du tympan.=="
    ],
    [
      "Amoxicilline",
      "Posologie du cours",
      "80–100 mg/kg/j en 2–3 prises, maximum 3 g/j.\nAvant 2 ans : 10 jours.\nAprès 2 ans, symptômes peu marqués : réévaluation à 48–72 h. Si symptômes importants : 5 jours selon le cours, ou 10 jours si récidive ou perforation."
    ],
    [
      "Amoxicilline + acide clavulanique",
      "Quand y penser ?",
      "Syndrome otite–conjonctivite. Calculer la dose sur l’amoxicilline. Vérifier la durée selon l’âge et le tableau."
    ],
    [
      "Cefpodoxime",
      "Alternative sur prescription",
      "8 mg/kg/j en 2 prises, maximum 400 mg/j, si indiqué en cas d’allergie documentée et en l’absence de contre-indication aux céphalosporines."
    ],
    [
      "",
      "Repère d’examen",
      "Relier la dose au poids. Vérifier le nombre de prises et la durée sur l’ordonnance."
    ]
  ],
  "Doxylamine · DONORMYL": [
    [
      "Doxylamine · DONORMYL",
      "Indication et prise",
      "Antihistaminique H1 sédatif pour une difficulté occasionnelle chez l’adulte.\n==15 mg le soir au coucher.== Le maximum cité est 30 mg/j ; il ne correspond pas à la dose de départ."
    ],
    [
      "",
      "Durée et orientation",
      "La diapo 17 indique 5 jours ; le ronéo note 15 jours. Retenir la durée courte du diaporama et orienter si l’insomnie persiste."
    ],
    [
      "",
      "Vérifier avant de conseiller",
      "Risque de glaucome aigu par fermeture de l’angle ou de rétention urinaire.\nVérifier les apnées du sommeil et les insuffisances rénale ou hépatique. Éviter les associations avec l’alcool, les opioïdes, les autres sédatifs ou les médicaments anticholinergiques."
    ],
    [
      "",
      "Effets indésirables",
      "Somnolence, sécheresse buccale, constipation. Chez la personne âgée, surveiller aussi confusion et risque de chute."
    ]
  ],
  "Mélatonine : distinguer les statuts": [
    [
      "Mélatonine · CIRCADIN LP 2 mg",
      "Indication du cours",
      "==Insomnie primaire avec sommeil de mauvaise qualité à partir de 55 ans.== Retenir la forme à libération prolongée."
    ],
    [
      "Mélatonine · SLENYTO LP 1 ou 5 mg",
      "Indication du cours",
      "Prescription pédiatrique ciblée. Le cours donne l’exemple de l’insomnie associée à un trouble du spectre de l’autisme."
    ],
    [
      "",
      "Compléments alimentaires",
      "Vérifier l’indication, la forme et la teneur. Limiter la durée et réévaluer en cas d’échec. La limite de 10 mg citée dans le cours correspond à certaines prescriptions."
    ],
    [
      "",
      "Effets et interactions",
      "La mélatonine aide à synchroniser le rythme veille-sommeil. Somnolence, céphalées ou rêves inhabituels sont possibles.\nVérifier fluvoxamine, ciprofloxacine et autres sédatifs. Faire préciser une épilepsie, une grossesse ou un allaitement."
    ]
  ],
  "Contraception d’urgence : délais": [
    [
      "Lévonorgestrel",
      "Dose et délai",
      "==1,5 mg en une prise, jusqu’à 72 h après le rapport à risque.=="
    ],
    [
      "Ulipristal",
      "Dose et délai",
      "==30 mg en une prise, jusqu’à 120 h après le rapport à risque.=="
    ],
    [
      "",
      "Dispositif intra-utérin au cuivre",
      "Option la plus efficace du cours. Organiser rapidement la pose avec un professionnel."
    ],
    [
      "",
      "Questions avant la délivrance",
      "Date de chaque rapport à risque, contraception habituelle, heure de la dernière prise. Rechercher des inducteurs enzymatiques pris dans les 4 dernières semaines."
    ],
    [
      "",
      "Si inducteur ou vomissement",
      "Inducteur : privilégier le DIU au cuivre ; s’il est impossible, lévonorgestrel 3 mg selon RCP. Éviter l’ulipristal.\nVomissement dans les 3 h : nouvelle dose selon notice."
    ],
    [
      "",
      "Conseils et suivi",
      "Agir dès que possible. Si les règles sont en retard ou inhabituelles, faire un test de grossesse. Revoir avec la patiente le délai de contrôle à partir du rapport. Rappeler la protection contre les IST et les modalités de prise en charge."
    ]
  ],
  "Reconnaître et utiliser la naloxone": [
    [
      "",
      "Urgence",
      "==Inconscience et respiration lente ou anormale, parfois myosis : appeler le 15/112.== Suivre les consignes de secours et rester sur place. La dépression respiratoire peut récidiver."
    ],
    [
      "Naloxone intranasale · NYXOID 1,8 mg",
      "Administration",
      "Une unidose dans une narine. Sans réponse après 2–3 min, renouveler dans l’autre narine. En cas de rechute après une réponse, renouveler plus tôt selon la notice."
    ],
    [
      "Naloxone intramusculaire · PRENOXAD",
      "Administration",
      "Dispositif gradué. Suivre sa notice et les consignes des secours."
    ],
    [
      "",
      "Repère d’examen",
      "Le ronéo demande surtout de reconnaître le surdosage et d’alerter rapidement."
    ]
  ],
  "Spray buccal 1 mg par pulvérisation": [
    [
      "Nicotine · NICORETTESPRAY",
      "Prise à la demande",
      "1 pulvérisation dès l’envie de fumer, une 2e si nécessaire. ==Maximum 2 par prise, 4 par heure, 64 par jour.=="
    ],
    [
      "",
      "Montrer le geste",
      "Amorcer selon la notice. Viser l’intérieur de la joue en évitant d’inhaler. Attendre quelques secondes avant d’avaler."
    ],
    [
      "",
      "Tolérance et dispensation",
      "Action rapide. Hoquet, irritation ou nausées possibles. Vérifier dans le RCP si le spray est adapté à une réduction progressive. Le remboursement dépend du conditionnement."
    ]
  ],
  "Varénicline et bupropion : reconnaître en deuxième intention": [
    [
      "Varénicline",
      "Schéma du cours",
      "Commencer avant le jour d’arrêt. J1–J3 : 0,5 mg/j. J4–J7 : 0,5 mg deux fois/j. Puis 1 mg deux fois/j selon prescription, généralement 12 semaines au total.\nSurveiller nausées, rêves anormaux et humeur. Vérifier si la fonction rénale impose une adaptation."
    ],
    [
      "Bupropion LP 150 mg",
      "Schéma du cours",
      "1 comprimé/j pendant 6 jours, puis 1 comprimé deux fois/j, avec au moins 8 h d’écart. Durée de 7–9 semaines selon prescription.\nSurveiller insomnie et tension artérielle. Vérifier le risque de convulsions et les interactions."
    ],
    [
      "",
      "Repère d’examen",
      "Varénicline : agoniste partiel des récepteurs nicotiniques. Ces deux traitements sont présentés en deuxième intention. Le ronéo place les listes détaillées des contre-indications en second plan."
    ]
  ],
  "Antalgie et produits locaux": [
    [
      "Paracétamol",
      "Posologie du cours",
      "Adulte ≥50 kg et sans facteur de risque : 500 mg à 1 g par prise, à au moins 4 h d’intervalle, maximum 3 g/j sans avis médical.\nVérifier le poids, le risque hépatique et la présence de paracétamol dans les autres traitements."
    ],
    [
      "AINS",
      "Avant la délivrance",
      "Si un AINS est indiqué, utiliser la dose efficace la plus faible le moins longtemps possible. Vérifier grossesse, fonction rénale, antécédents digestifs, anticoagulants et autres AINS."
    ],
    [
      "",
      "Application d’un gel",
      "Appliquer sur peau saine. Se laver les mains ensuite. Vérifier les précautions d’exposition au soleil propres à la spécialité."
    ]
  ],
  "Racécadotril · TIORFAST®": [
    [
      "Racécadotril 100 mg · TIORFAST",
      "Posologie adulte",
      "1 gélule d’emblée, puis répartir les prises de préférence avant les repas. ==Maximum 3 gélules en 24 h, prise initiale comprise.== Arrêter après 2 selles moulées ou 12 h sans selle. RCP : maximum 3 jours."
    ],
    [
      "",
      "Place du traitement",
      "Antisécrétoire par inhibition de l’enképhalinase. La réhydratation reste indispensable."
    ],
    [
      "",
      "Sécurité et orientation",
      "Réévaluer à 48 h selon le CM. Orienter en cas de fièvre, de sang ou de pus dans les selles, de diarrhée chronique ou après antibiothérapie. Éviter pendant la grossesse et l’allaitement. Céphalées et réactions cutanées possibles.\nVérifier la prise d’un IEC. ==Si le visage ou la langue gonfle, ou si la respiration devient difficile : arrêt et urgence.=="
    ]
  ],
  "Lopéramide · IMODIUM®": [
    [
      "Lopéramide 2 mg · IMODIUMCAPS",
      "Posologie dès 15 ans",
      "2 gélules d’emblée, puis 1 après chaque selle non moulée. ==Maximum 6 gélules/j et 2 jours.== Le chiffre de 8/j dans le CM concerne certaines formes prescrites."
    ],
    [
      "",
      "Quand l’utiliser ?",
      "Réserver à une diarrhée aqueuse gênante. Le lopéramide ralentit le transit via les récepteurs opioïdes périphériques."
    ],
    [
      "",
      "Quand l’écarter ou l’arrêter ?",
      "Éviter en cas de fièvre, de sang dans les selles, de colite après antibiothérapie ou de poussée de rectocolite. Arrêter si constipation ou ventre distendu. Vérifier itraconazole, quinidine et ritonavir. Un surdosage peut provoquer des troubles du rythme."
    ]
  ],
  "Atovaquone + proguanil": [
    [
      "Atovaquone + proguanil · MALARONE",
      "Posologie selon le poids",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "Méfloquine": [
    [
      "Méfloquine · LARIAM",
      "Posologie et calendrier",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "Doxycycline": [
    [
      "Doxycycline · DOXYPALU",
      "Posologie et calendrier",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "MERCALM® · dimenhydrinate + caféine": [
    [
      "Diménhydrinate + caféine · MERCALM",
      "Posologie et délai avant le départ",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "Hépatite A · AVAXIM®, HAVRIX®, VAQTA®": [
    [
      "Vaccins de l’hépatite A · AVAXIM, HAVRIX, VAQTA",
      "Âge et calendrier",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "Hépatite B · ENGERIX®, HBVAXPRO®": [
    [
      "Vaccins de l’hépatite B · ENGERIX, HBVAXPRO",
      "Indication et calendrier",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "Patch : couvrir le besoin de fond": [
    [
      "Nicotine · Patch transdermique",
      "Choix et application",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "Gomme : mâcher lentement puis mettre en joue": [
    [
      "Nicotine · Gomme 2 ou 4 mg",
      "Mode d’emploi",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "SRO · ADIARIL®, VIATOL®": [
    [
      "Solution de réhydratation orale · ADIARIL, VIATOL",
      "Délution et conservation",
      0
    ],
    [
      "",
      "Conseils et points de vigilance",
      1
    ]
  ],
  "NAUSICALM® et NAUTAMINE®": [
    [
      "Diménhydrinate · NAUSICALM sirop",
      "Posologie et administration",
      0
    ],
    [
      "Diphénhydramine · NAUTAMINE",
      "Posologie et précautions",
      1
    ]
  ],
  "Anaphylaxie : stylo d’adrénaline": [
    [
      "Adrénaline · Stylo auto-injecteur",
      "Geste immédiat",
      0
    ],
    [
      "",
      "Surveillance",
      1
    ]
  ]
};
  const PEC_DRUG_NAMES = /(?<![\p{L}\p{N}])(?:amoxicilline[–-]acide clavulanique|atovaquone\s*\+\s*proguanil|amoxicilline|céthexonium|cefpo[dD]oxime|cefpodoxime|latanoprost|timolol|phényléphrine|cyclopentolate|tropicamide|atropine|ranibizumab|aflibercept|lévocabastine|cromoglicate|docusate|xylène|ofloxacine|hexamidine|chlorhexidine|ondansétron|doxylamine|mélatonine|zopiclone|zolpidem|oxazépam|alprazolam|lorazépam|bromazépam|diazépam|fluvoxamine|ciprofloxacine|magnésium|lévothyroxine|lévonorgestrel|ulipristal|adrénaline|glucagon|naloxone|nicotine|varénicline|bupropion|clozapine|propranolol|méthadone|paracétamol|ibuprofène|kétoprofène|racécadotril|lopéramide|diosmectite|azithromycine|atovaquone|proguanil|méfloquine|doxycycline|diménhydrinate|diphénhydramine|dompéridone|cétirizine|amorolfine|ciclopirox|bifonazole|terbinafine|éconazole|sertaconazole|clotrimazole|fenticonazole|diméthicone|perméthrine|ivermectine|benzoate de benzyle|mupirocine|aciclovir|valaciclovir|podophyllotoxine|calcipotriol|minoxidil|peroxyde de benzoyle|HYDRALIN|MYDRIATICUM|SKIACOL|DESOMEDINE|BIOCIDAN|ALLERGIFLASH|ARTELAC|CELLUVISC|AQUAREST|LARMABAK|VISMED|OFLOCET|CERULYSE|DOCULYSE|DONORMYL|CIRCADIN|SLENYTO|NYXOID|PRENOXAD|BAQSIMI|NICORETTESPRAY|ADIARIL|VIATOL|TIORFAST|IMODIUM(?:CAPS)?|SMECTA|MALARONE|LARIAM|DOXYPALU|AVAXIM|HAVRIX|VAQTA|ENGERIX|HBVAXPRO|TWINRIX|NIMENRIX|MENQUADFI|MENVEO|STAMARIL|IXIARO|TICOVAC|ENCEPUR|TYPHIM VI|VIVOTIF|TYAVAX|QDENGA|MERCALM|NAUSICALM|NAUTAMINE|LOCERYL|MYCONAIL|TOPISCAB|ASCABIOL|STROMECTOL|POUXIT|PARANIX|COMPEED)(?:®)?(?![\p{L}\p{N}])/giu;

  function formatPecNote(text) {
    return formatVoyage(text).replace(PEC_DRUG_NAMES, '<strong class="pec-drug">$&</strong>');
  }

  function renderPecPoints(text) {
    // Keep the spelling of abbreviations and the span of each highlight intact.
    const protectedText = String(text ?? "").trim()
      .replace(/\b(?:p\.\s*ex\.|max\.|min\.(?=\s+\d)|ex\.|Dr\.)/gi, value => value.replaceAll(".", "\uE000"))
      .replace(/==[^=]+==/g, value => value
        .replace(/\.(?!==)/g, "\uE000").replace(/\?(?!==)/g, "\uE001").replace(/!(?!==)/g, "\uE002"));
    if (!protectedText) return "";
    const points = protectedText
      .split(/\n+|(?<=[.!?])\s+(?=(?:==|\*\*)?[\p{Lu}«“])|(?<=[.!?]==)\s+(?=(?:==|\*\*)?[\p{Lu}«“])/u)
      .map(line => line.replaceAll("\uE000", ".").replaceAll("\uE001", "?").replaceAll("\uE002", "!").trim()).filter(Boolean);
    if (points.length === 1 && !/^==.+==[.!?]?$/.test(points[0])) {
      return '<p>' + formatPecNote(points[0]) + '</p>';
    }
    return '<ul class="pec-notes">' + points.map(point => {
      const emphasis = /^==.+==[.!?]?$/.test(point) ? " pec-priority" : "";
      return '<li class="pec-note' + emphasis + '">' + formatPecNote(point) + '</li>';
    }).join("") + '</ul>';
  }

  function renderPecBody(name, paragraphs) {
    const panels = PEC_MEDICATION_PANELS[name];
    if (!panels) return '<div class="pec-content">' + paragraphs.map(renderPecPoints).join("") + '</div>';
    return '<div class="pec-content">' + panels.map(([medicine, heading, content]) => {
      const text = typeof content === "number" ? paragraphs[content] : content;
      const title = medicine ? '<h4>' + esc(medicine) + '</h4><p class="pec-label">' + esc(heading) + '</p>'
        : '<h4>' + esc(heading) + '</h4>';
      return '<div class="pec-block' + (medicine ? ' pec-med' : '') + '">' + title + renderPecPoints(text) + '</div>';
    }).join("") + '</div>';
  }

  function encartVoyage() {
    const renderItem = ([name, main, detail, source]) => {
      const reference = VOYAGE_SOURCES[source];
      const link = reference ? '<p class="fc-secondary"><a href="' + esc(reference[1]) +
        '" target="_blank" rel="noopener noreferrer">' + esc(reference[0]) + '</a></p>' : "";
      const nausicalm = source === "nautamine" ? '<p class="fc-secondary"><a href="https://base-donnees-publique.medicaments.gouv.fr/medicament/63137902/extrait" target="_blank" rel="noopener noreferrer">ANSM · RCP de NAUSICALM sirop</a></p>' : "";
      return '<details class="fc-accordion fc-condition"><summary><span>' + esc(name) +
        '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
        renderPecBody(name, [main, detail]) + link + nausicalm + '</div></details>';
    };
    return '<section class="fc-travel pec-reading" aria-label="Fiche du voyageur">' +
      '<p class="fc-guidance">Diaporama de Thomas Petit (45 pages) et ronéo du CM2 du 18/09/2026. </p>' +
      VOYAGE_DETAIL.map(([title, entries]) => '<details class="fc-accordion fc-family"><summary><span>' + esc(title) +
        '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
        entries.map(renderItem).join("") + '</div></details>').join("") + '</section>';
  }
  const COURS_PEC = {
  "dermato": [
    [
      "Repères pour le cas de comptoir",
      [
        [
          "Identifier, orienter, conseiller",
          [
            "==Localisation, étendue, douleur, délai, fièvre, terrain et traitements déjà tentés== orientent d’abord la décision. Décrire la lésion avant de proposer une spécialité : vésicule, croûte, squame, macération, nodule, prurit ou plaque chaude.",
            "Rechercher grossesse, âge, diabète, mauvaise circulation ou immunodépression. Savoir expliquer un geste complet (cryothérapie, vernis, antipoux, gale, dermocorticoïde) et donner un délai de réévaluation. CM4 et CM5 Petit."
          ]
        ],
        [
          "Dermatoses bactériennes : savoir les différencier",
          [
            "==Impétigo : croûtes mélicériques. Érysipèle : placard chaud douloureux avec fièvre. Furoncle : lésion centrée sur un follicule. Panaris : inflammation péri-unguéale.==",
            "Pour l’impétigo, examiner l’étendue, le nombre de lésions et la vitesse d’extension. Le cours demande de distinguer la forme localisée de celle qui justifie un antibiotique oral. La mupirocine prescrite s’applique 2–3 fois/j pendant 5 jours. Abcès du panaris ou évolution défavorable : évaluation pour drainage. Extension rapide, douleur disproportionnée ou signes généraux : urgence."
          ]
        ],
        [
          "Parasitoses : trois erreurs à éviter",
          [
            "==Ne pas traiter les poux préventivement. Traiter les contacts de gale en même temps. Pas d’antibiotique systématique après une piqûre de tique.==",
            "Poux : confirmer la présence de poux vivants et suivre le délai du produit. Gale : préciser au patient où appliquer, quand renouveler et comment traiter linge et contacts. Tique : retirer au tire-tique, désinfecter et surveiller l’apparition d’une plaque qui s’étend dans les semaines suivantes. Le renouvellement de la gale dépend du produit : vérifier l’ordonnance et expliquer séparément le traitement du patient, des contacts et de l’environnement."
          ]
        ],
        [
          "Dermocorticoïdes : raisonnement avant la liste des marques",
          [
            "==Choisir selon localisation, âge et activité.== L’unité phalangette (environ 0,5 g chez l’adulte) couvre environ deux surfaces de main adulte. Fine couche sur les plaques, selon prescription.",
            "CM5 : les tableaux détaillés d’activité selon la forme galénique sont à consulter si nécessaire. Retenir que la concentration seule ne suffit pas. Surveiller atrophie, vergetures, télangiectasies et surinfection. Éviter visage, plis et paupières avec un fort corticoïde sans consigne spécialisée."
          ]
        ],
        [
          "Pour réviser sans surcharger",
          [
            "CM4 : le traitement antiviral détaillé du zona est présenté pour la culture. L’orientation rapide, notamment si atteinte oculaire, est prioritaire. CM5 : comprendre le choix du photoprotecteur, la quantité et le renouvellement. Le détail des tableaux de phototypes et d’activités n’est pas à mémoriser selon le ronéo.",
            "Garder comme repères pratiques : ==critères ABCDE, renouvellement de la photoprotection et modalités d’application des dermocorticoïdes.=="
          ]
        ]
      ]
    ]
  ],
  "ophtalmo": [
    [
      "Triage au comptoir · diapos 3–9 et 21–22",
      [
        [
          "Œil rouge : urgence ou conseil ?",
          [
            "==Baisse brutale d’acuité, douleur franche, photophobie, traumatisme ou projection, chirurgie récente, œil rouge douloureux sous lentilles : orientation urgente.==",
            "Tester la vision œil par œil, demander la chronologie et l’existence d’un traitement local, d’un corps étranger, de lentilles ou d’un terrain fragile. Projection chimique : rincer immédiatement et abondamment à l’eau, retirer les lentilles si possible sans retarder le rinçage, puis contacter les urgences. Traumatisme pénétrant : ne pas manipuler ni exercer de pression."
          ]
        ],
        [
          "Zona ophtalmique et kératite",
          [
            "==Vésicules ou douleur du front dans le territoire du trijumeau avec gêne oculaire : urgence ophtalmologique.== Kératite : œil rouge douloureux, photophobie, baisse d’acuité et sensation de corps étranger. Le port de lentilles renforce l’urgence.",
            "Faire retirer les lentilles et orienter. Éviter les collyres corticoïdes ou anesthésiques en automédication. Le cours distingue l’exposition UV typique bilatérale (repos à l’abri de la lumière et antalgie), avec avis urgent si douleur forte, baisse d’acuité ou doute."
          ]
        ]
      ]
    ],
    [
      "Rétine, cristallin et glaucome · diapos 10–20 et 44–48",
      [
        [
          "Corps flottants, décollement, DMLA",
          [
            "Corps flottants isolés et anciens : expliquer le phénomène et proposer un bilan si gênants. ==Voile noir, éclairs et apparition soudaine de nombreux corps flottants ou baisse visuelle : urgence rétinienne.==",
            "Métamorphopsies (lignes ondulées), tache centrale ou baisse visuelle récente : orienter rapidement. DMLA humide : néovaisseaux, anti-VEGF intravitréens (ranibizumab, aflibercept). Après injection : douleur, rougeur croissante ou baisse d’acuité font recontacter immédiatement l’ophtalmologiste. Grille d’Amsler œil par œil, avec correction de près."
          ]
        ],
        [
          "Cataracte et fond d’œil",
          [
            "Cataracte : opacification du cristallin, baisse progressive, traitement chirurgical. Dilatation pour fond d’œil : tropicamide (MYDRIATICUM), phényléphrine, cyclopentolate (SKIACOL) ou atropine selon l’examen. Les antimuscariniques diffèrent par la durée de cycloplégie.",
            "Chez l’enfant : ==respecter strictement âge, dose et délai ; comprimer le coin interne 1 à 2 min, essuyer l’excès et surveiller==. Troubles neurologiques, cardiaques ou respiratoires après instillation : urgence. Prévenir vision trouble et sensibilité à la lumière."
          ]
        ],
        [
          "Glaucome par fermeture de l’angle",
          [
            "==Œil rouge très douloureux, halos ou baisse brutale de vision, parfois nausées/vomissements : urgence.==",
            "La fermeture bloque l’évacuation de l’humeur aqueuse. Repérer le risque induit par certains anticholinergiques ou sympathomimétiques chez un patient prédisposé. Ne pas confondre avec le glaucome à angle ouvert chronique."
          ]
        ],
        [
          "Glaucome à angle ouvert",
          [
            "Neuropathie optique progressive souvent silencieuse. Les analogues des prostaglandines augmentent l’évacuation (p. ex. latanoprost, 1 goutte le soir). Les bêtabloquants (timolol) diminuent la production. Le schéma du timolol dépend de la forme. Autres classes : inhibiteurs de l’anhydrase carbonique, agonistes alpha-2.",
            "==Observance quotidienne et technique d’instillation.== Avec timolol, vérifier asthme, bradycardie, blocs auriculoventriculaires et médicaments bradycardisants. Prostaglandines : hyperhémie, modification progressive de l’iris et des cils. Espacer les collyres et comprimer le point lacrymal. Suivi de la pression, du nerf optique et du champ visuel."
          ]
        ]
      ]
    ],
    [
      "Conjonctive et paupières · diapos 23–43",
      [
        [
          "Conjonctivites virale, bactérienne, irritative",
          [
            "Bactérienne : sécrétions purulentes, paupières collées. Virale : larmoiement clair, souvent contagieuse. Irritative : repérer puis écarter le déclencheur. ==Douleur, photophobie ou baisse d’acuité font rechercher une autre atteinte.==",
            "Lavage au sérum physiologique, compresse différente pour chaque œil, hygiène des mains et du linge, pas de lentilles. Orienter si lentilles, immunodépression, chirurgie récente, symptômes marqués ou absence d’amélioration à 48–72 h. BIOCIDAN (céthexonium) et DESOMEDINE (hexamidine) sont les antiseptiques cités par le cours ; vérifier l’indication et la notice de la présentation avant de les proposer."
          ]
        ],
        [
          "Conjonctivite allergique",
          [
            "==Prurit bilatéral dominant + larmoiement, souvent avec rhinite.== Éviction, lavage et compresses fraîches. Lévocabastine (ALLERGIFLASH) : antihistaminique local. Le cours présente 1 goutte jusqu’à 4 fois/j dès 6 ans ; vérifier la posologie et la durée de la présentation délivrée. Le cromoglicate agit sur la dégranulation mastocytaire.",
            "Distinguer les présentations. Lavage avant le traitement, arrêter les lentilles pendant l’épisode, ne pas se frotter les yeux. Consulter si douleur, atteinte visuelle ou évolution atypique."
          ]
        ],
        [
          "Orgelet, chalazion, blépharite",
          [
            "==Orgelet : follicule d’un cil, douloureux, parfois point de pus. Chalazion : obstruction d’une glande de Meibomius, nodule plus profond.== Compresses tièdes 5–15 min selon le cours, massage doux du chalazion vers le bord de la paupière, sans percer ni presser. Blépharite : chaleur douce puis hygiène des bords libres, larmes artificielles au besoin.",
            "Orienter si récidives, lésion persistante ou atypique. Douleur importante, exophtalmie, diplopie, fièvre ou vision diminuée : urgence."
          ]
        ],
        [
          "Hémorragie sous-conjonctivale, ectropion, entropion, dacryocystite",
          [
            "Tache rouge bien limitée sans douleur ni baisse d’acuité : souvent bénigne ; rechercher traumatisme, récidive, traitement anticoagulant et autres saignements. Ectropion : paupière vers l’extérieur, larmoiement ; entropion : vers l’intérieur, frottement des cils.",
            "Dacryocystite : tuméfaction rouge douloureuse au coin interne, parfois pus. ==Orienter pour traitement médical.== Si fièvre, douleur profonde ou baisse d’acuité, avis urgent."
          ]
        ]
      ]
    ],
    [
      "Sécheresse, lentilles et techniques · diapos 49–69",
      [
        [
          "Sécheresse : choisir la viscosité",
          [
            "Picotements, sable, fatigue visuelle. Rechercher écrans, vent, air sec, lentilles, médicaments anticholinergiques et syndrome sec. LARMABAK, hypromellose ARTELAC, carmellose CELLUVISC, carbomère AQUAREST, hyaluronate VISMED : choisir selon fréquence et viscosité.",
            "Préférer sans conservateur si usage fréquent. Plus visqueux = séjour plus long et possible flou transitoire. Pauses, clignement et moindre exposition à l’air sec. Douleur, baisse d’acuité ou gêne persistante : examen."
          ]
        ],
        [
          "Lentilles : manipulation et réflexes de sécurité",
          [
            "==Retirer les lentilles dès gêne ou rougeur. Rougeur douloureuse : avis urgent.== Pas d’eau du robinet, de salive ni de réemploi de la solution. Mains propres et sèches, étui nettoyé avec le produit prescrit et renouvelé.",
            "Multifonction : respecter le temps de trempage indiqué ; oxydant au peroxyde : neutralisation complète dans l’étui compatible avant tout contact avec l’œil. Pas de collyre sur les lentilles à moins que la notice le permette."
          ]
        ],
        [
          "Collyre, pommade et bain oculaire",
          [
            "==Une goutte dans le cul-de-sac inférieur, sans toucher l’œil avec l’embout.== Mains propres, tête en arrière, tirer la paupière, fermer doucement et comprimer l’angle interne 1–2 min. Espacer les collyres d’au moins 5 min selon leurs notices ; pommade à la fin.",
            "Pommade : appliquer un petit ruban selon prescription, possible flou passager. Unidose : jeter après usage selon la notice. Bain : œillère propre et solution dédiée ; ne pas réutiliser la solution ou partager le dispositif."
          ]
        ]
      ]
    ],
    [
      "Otologie · diapos 70–94",
      [
        [
          "Bouchon de cérumen",
          [
            "Oreille bouchée, baisse auditive progressive, parfois après baignade. ==Éviter nettoyage profond et toute instillation si tympan perforé ou incertain, drain, chirurgie, écoulement ou douleur importante.== Baisse auditive brutale : avis médical urgent.",
            "CERULYSE (xylène) : quelques gouttes si bouchon mou. Pour bouchon dur, le CM indique 10 gouttes, oreille vers le haut 10 min, 3 fois/j avant extraction. Réchauffer le flacon entre les mains. DOCULYSE (docusate) : le cours indique 1–2 pulvérisations et attendre 15–30 min selon notice. Aucun coton-tige. Si échec après 3–4 jours, orienter."
          ]
        ],
        [
          "Otite externe",
          [
            "==Douleur provoquée par traction du pavillon ou pression sur le tragus==, après baignade ou irritation, parfois otorrhée. Médecin pour examiner le conduit et le tympan. Diabète/immunodépression avec douleur intense : avis urgent.",
            "Le CM présente un exemple d’ofloxacine auriculaire à 1 unidose matin et soir pendant 7 jours. En pratique, vérifier la spécialité, son indication exacte et l’ordonnance. L’examen du tympan guide le choix des gouttes. Réchauffer, allonger oreille vers le haut, instiller sans toucher le conduit et attendre quelques minutes. Garder au sec, sans coton-tige ; paracétamol si adapté."
          ]
        ],
        [
          "Otite moyenne aiguë purulente : posologie à retenir",
          [
            "==Otoscopie médicale : pas de goutte avant d’avoir évalué le tympan.== Amoxicilline, repère du cours : 80–100 mg/kg/j en 2–3 prises, max. 3 g/j, 10 jours avant 2 ans. Après 2 ans si peu symptomatique : réévaluation à 48–72 h. Si symptômes importants : 5 jours selon le cours, 10 jours si récidive ou perforation.",
            "Syndrome otite–conjonctivite : penser amoxicilline–acide clavulanique, calcul sur l’amoxicilline et durée selon âge et tableau. Cefpodoxime 8 mg/kg/j en 2 prises, max. 400 mg/j, si indication et allergie documentée sans contre-indication aux céphalosporines. Le ronéo demande de connaître ce raisonnement et de contrôler dose, poids et durée sur l’ordonnance."
          ]
        ],
        [
          "Autres otites, audition et protection",
          [
            "Séro-muqueuse : épanchement, baisse auditive sans infection aiguë. Barotraumatique : après variation de pression. Labyrinthite : vertiges marqués, parfois symptômes auditifs. Orienter en cas de persistance, douleur, vertige marqué ou baisse auditive brusque.",
            "Presbyacousie : progressive ; évaluation auditive. Acouphène pulsatile, unilatéral récent ou avec surdité brusque : avis médical, urgent si baisse brutale. Pour les protections anti-bruit, choisir selon usage et indice SNR. Priorités annoncées du ronéo : bouchon, otite externe, OMA."
          ]
        ]
      ]
    ]
  ],
  "anxiete": [
    [
      "Insomnie · diapos 3–25",
      [
        [
          "Interrogatoire et orientation",
          [
            "Préciser endormissement, réveils, lever précoce, fréquence/durée, possibilité de dormir et retentissement (fatigue, irritabilité, concentration, conduite). Rechercher caféine, alcool, nicotine, prise tardive de stimulants, corticoïdes, douleur, nocturie, anxiété, dépression, horaires et environnement.",
            "==Conseil si insomnie aiguë, peu sévère et peu invalidante. Orienter si chronique (>3 mois), handicapante, résistante ou évocatrice d’apnées ou de jambes sans repos.== Ronflement avec pauses observées + somnolence diurne : rechercher une apnée avant tout sédatif."
          ]
        ],
        [
          "Hygiène, agenda et TCC",
          [
            "==Heure de lever régulière, lit réservé au sommeil, se relever si on reste éveillé et revenir quand la somnolence apparaît.== Diminuer stimulants 4–6 h avant, alcool et écrans le soir, pratiquer une activité physique régulière, chambre fraîche et sombre.",
            "Le cours demande un agenda matinal et vespéral sur au moins 3 semaines : coucher, délai, réveils, lever, siestes et consommations. La TCC de l’insomnie travaille le contrôle du stimulus, les croyances et les comportements. À privilégier dans une prise en charge durable."
          ]
        ],
        [
          "Doxylamine · DONORMYL",
          [
            "Adulte, difficulté occasionnelle : antihistaminique H1 sédatif, ==15 mg le soir au coucher, traitement bref.== La diapo 17 retient 5 jours alors que le ronéo note 15 jours. Pour réviser, retenir la durée courte du diaporama et orienter si l’insomnie persiste. Le maximum cité est 30 mg/j, sans en faire une dose de départ.",
            "Contre-indications : antécédents personnels/familiaux de glaucome aigu par fermeture de l’angle, troubles urétroprostatiques à risque de rétention. Somnolence, constipation, sécheresse, confusion/chutes (sujet âgé). Éviter alcool, opioïdes/sédatifs et cumul atropinique. Prudence si apnées, chez la personne âgée ou en cas d’insuffisance rénale/hépatique."
          ]
        ],
        [
          "Mélatonine : distinguer les statuts",
          [
            "==CIRCADIN LP 2 mg : insomnie primaire avec mauvais sommeil à partir de 55 ans==. Le cours demande de reconnaître l’indication et la forme à libération prolongée. SLENYTO LP 1 ou 5 mg : indication pédiatrique ciblée sur prescription (le CM cite l’insomnie dans le trouble du spectre de l’autisme). Compléments : indication, galénique et teneur à vérifier, durée courte et réévaluation si échec.",
            "Synchronise les rythmes veille-sommeil. Risque de somnolence, céphalées et rêves inhabituels. Vérifier particulièrement fluvoxamine et ciprofloxacine (CYP1A2), autres sédatifs, épilepsie, grossesse/allaitement et traitements associés. Le repère de 10 mg cité par le cours concerne certaines prescriptions. En conseil, choisir la dose en fonction du produit et de son indication."
          ]
        ],
        [
          "Hypnotiques et déprescription",
          [
            "Benzodiazépines et apparentés (zopiclone, zolpidem) : potentialisation GABA-A, sédation, amnésie, chutes, dépendance, effets majorés par alcool/opioïdes. Prescription courte ; pour zolpidem et zopiclone, durée maximale 4 semaines en incluant la réduction éventuelle.",
            "==Ne pas arrêter brutalement après usage prolongé.== Évaluer indication, ancienneté, chutes, somnolence ; discuter une diminution progressive avec le prescripteur, un suivi et des méthodes non médicamenteuses. Les mnémotechniques de familles sont des repères de reconnaissance, sans apprendre toutes les demi-vies."
          ]
        ]
      ]
    ],
    [
      "Anxiété · diapos 26–36",
      [
        [
          "Distinguer stress ponctuel et retentissement important",
          [
            "Quel déclencheur, depuis quand, quels troubles du sommeil ou symptômes corporels, quel impact sur études/travail/vie sociale ? Rechercher consommation de stimulants, traitements psychotropes, antécédents et humeur.",
            "==Orienter si symptômes chroniques, sévères, invalidants, avec amaigrissement, dépression, échec du conseil ou traitements psychotropes à réévaluer.== Pour un stress léger : écoute, relaxation, activité, réduction des excitants, organisation et point de suivi. TCC si indiqué."
          ]
        ],
        [
          "Magnésium et produits à preuve limitée",
          [
            "Le CM propose un ordre de grandeur de 200–400 mg/j de magnésium élément pour les exemples présentés. Une supplémentation se discute selon indication et produit. ==Lire les mg de magnésium élément et vérifier les interactions.== Les arguments de supériorité des sels ne sont pas une priorité d’examen.",
            "Diarrhée possible. Éviter en insuffisance rénale sévère selon RCP. Prises espacées avec cyclines, fluoroquinolones et lévothyroxine selon la spécialité. Le ronéo insiste sur la chélation et l’espacement ; éviter d’appliquer le même délai à tous les produits. Valériane et associations du cours : efficacité variable, vigilance sédatifs et alcool ; homéopathie et aromathérapie sans bénéfice établi à mettre en avant."
          ]
        ],
        [
          "Anxiolytiques sur ordonnance",
          [
            "Repérer oxazépam, alprazolam, lorazépam, bromazépam, diazépam. Même vigilance GABA-A que pour les hypnotiques : somnolence, chute, dépendance, cumul avec alcool/opioïdes et risque respiratoire.",
            "La durée maximale réglementaire pour les benzodiazépines anxiolytiques est généralement 12 semaines, réduction comprise. Au comptoir, vérifier durée, renouvellement, bénéfice et signes d’iatrogénie."
          ]
        ]
      ]
    ],
    [
      "Fatigue et asthénie · diapos 37–46",
      [
        [
          "Rechercher une cause et savoir orienter",
          [
            "==Fatigue non soulagée par le repos, persistante, pâleur, amaigrissement, fièvre, symptômes dépressifs ou retentissement marqué : évaluation médicale.== Le seuil de 6 mois du cours décrit la chronicité ; il n’est pas un délai pour attendre devant un signe d’alerte.",
            "Rechercher surmenage, troubles du sommeil, infection, carence, cause iatrogène, alimentation ou substances. Apnée : ronflements, pauses, somnolence. Jambes sans repos : besoin de bouger au repos surtout le soir, soulagé en bougeant. Pour fatigue passagère améliorée par le repos : sommeil, apports équilibrés, activité et réévaluation."
          ]
        ],
        [
          "Vitamines, stimulants, adaptogènes : raisonnement d’examen",
          [
            "==Réviser les familles et les risques plutôt que les gammes.== Le cours distingue vitamines/minéraux, caféine ou guarana, produits dits adaptogènes (ginseng) et autres. Rechercher un déficit ou une cause avant de supplémenter.",
            "Caféine/guarana : majoration d’insomnie et palpitations, interaction avec certaines fluoroquinolones. Ginseng : vérifier AVK et traitement du diabète. Vitamine C fortement dosée : vérifier antécédents de lithiase. Magnésium : vérifier reins et interactions. N’attribuer aucun effet curatif à ces produits en l’absence de diagnostic."
          ]
        ]
      ]
    ]
  ],
  "urgence": [
    [
      "Organiser l’urgence · diapos 3–5, 61–91, 130–132",
      [
        [
          "Évaluer et transmettre",
          [
            "==Sécuriser, vérifier conscience et respiration, appeler le 15/112 si gravité.== Indiquer adresse précise, âge, signes, évolution, heure de début, traitements, paramètres disponibles et gestes réalisés. Rester auprès de la personne et suivre les instructions.",
            "Si inconsciente et respire normalement : position latérale de sécurité, surveillance. Si respiration absente ou anormale : alerte, compressions et défibrillateur selon guidage. Ne rien donner par la bouche à une personne dont la vigilance est altérée."
          ]
        ],
        [
          "Trousse et traçabilité",
          [
            "Trousse de vaccination du CM : stylos d’adrénaline adaptés, matériel de secours et moyens d’alerte. Le cours recense aussi anti-H1, corticoïde oral et dispositif d’inhalation. Pour l’anaphylaxie, ces traitements complémentaires ne remplacent jamais l’adrénaline IM.",
            "Vérifier accessibilité, péremptions, doses disponibles, responsabilités et conditions de conservation. Tracer heure, symptômes, paramètres, appel, geste, médicament, dose et orientation. Garder les données confidentielles."
          ]
        ]
      ]
    ],
    [
      "Plaies, brûlures et saignement · diapos 6–32",
      [
        [
          "Plaie superficielle, tétanos et cicatrice",
          [
            "==Plaie profonde, étendue, souillée, béante, avec corps étranger, surinfection ou située près de l’œil, au cou, thorax ou abdomen : orienter.== Diabète, immunodépression et statut tétanique incertain abaissent le seuil.",
            "Mains propres, irrigation eau potable ou sérum physiologique, savon si adapté, séchage avec compresse et pansement. Le lavage suffit souvent pour une plaie propre ; antiseptique aqueux si indiqué, éviter mélanges. Pansement simple, stérile ou non adhérent selon la plaie ; bandelettes uniquement sur plaie propre et superficielle à berges rapprochables. Tracer le statut tétanique, orienter pour vaccin et éventuellement immunoglobulines selon type de plaie. Sur cicatrice fermée : protéger du soleil."
          ]
        ],
        [
          "Hémorragie, morsure animale, doigt sectionné",
          [
            "==Saignement abondant : compression directe si absence de corps étranger et appeler les secours.== En cas de morsure/griffure, laver abondamment, protéger, orienter selon site et profondeur, très tôt pour morsure de chat à la main. Évaluer tétanos et risque rabique.",
            "Section : appeler les secours, couvrir et comprimer le moignon selon leurs consignes. Emballer le segment dans un linge propre ou une compresse, dans un sac étanche posé sur de la glace, sans contact direct avec elle."
          ]
        ],
        [
          "Brûlure",
          [
            "==Refroidir rapidement à l’eau tempérée, sans glace.== Le diaporama propose environ 15 min pour une brûlure limitée. Retirer bagues et vêtements non collés, protéger du refroidissement général. Ne pas percer les cloques, ni appliquer de corps gras.",
            "Profonde, étendue, circulaire, sur visage/mains/articulations/génitaux ou liée à chimique, électricité ou inhalation : demander un avis urgent. Une brûlure profonde peut être indolore. Petite brûlure superficielle : pansement protecteur non adhérent si besoin et surveillance de l’évolution."
          ]
        ],
        [
          "Épistaxis",
          [
            "==Assis, tête en avant, pincer la partie molle du nez 10 minutes sans relâcher.== Refaire une compression si nécessaire. Éviter de basculer la tête en arrière ou de se moucher après l’arrêt.",
            "Si saignement abondant, bilatéral avec sang dans la gorge, malaise, traumatisme important, persistance ou risque hémorragique : évaluation urgente selon gravité. Si dispositif hémostatique conseillé, vérifier sa notice et le délai de retrait (résorbable ou non)."
          ]
        ]
      ]
    ],
    [
      "Piqûres et morsures · diapos 33–53",
      [
        [
          "Hyménoptères : les trois réactions à distinguer",
          [
            "==Locale : douleur, rougeur ou œdème limité. Toxique : nombreuses piqûres avec signes généraux. Anaphylaxie : atteinte respiratoire, circulatoire ou pluriviscérale d’installation rapide.== Piqûre dans la bouche ou la gorge, malaise, signes respiratoires ou nombreuses piqûres : appeler le 15/112. Le cours donne plus de 20 piqûres comme repère de risque toxique.",
            "Réaction locale simple : enlever le dard rapidement si présent, laver, froid protégé, retirer bagues en cas de gonflement et surveiller. Anti-H1 pour prurit selon terrain ; aucune place à faire passer avant l’adrénaline si anaphylaxie."
          ]
        ],
        [
          "Anaphylaxie : stylo d’adrénaline",
          [
            "==Adrénaline IM dans la face antérolatérale de la cuisse et appel au 15/112.== Utiliser le stylo prescrit adapté au poids ; faire une démonstration du dispositif. Seconde dose selon évolution, notice et régulation ; prévoir un deuxième stylo si prescrit.",
            "Allonger et éviter le lever ; adapter la position en cas de gêne respiratoire ou de vomissement selon les secours. Toute réaction nécessite une surveillance médicale, même si amélioration. Le ronéo demande de savoir utiliser le stylo."
          ]
        ],
        [
          "Vipère, animaux marins et autres piqûres",
          [
            "==Vipère suspectée : 15/112, repos, immobiliser le membre, retirer bagues ; ni garrot, ni incision, ni aspiration.== Pour méduse : sortir de l’eau, ne pas frotter, rincer à l’eau de mer et demander conseil au poste de secours ; toute réaction générale impose l’urgence.",
            "Vive : douleur immédiate, poste de secours et chaleur contrôlée sans brûler selon consigne. Oursin : laver et orienter si épines profondes, articulaires ou impossibles à enlever. Punaises de lit, aoûtats, fourmis, araignée/scolopendre : soins locaux si simple, orienter si signes généraux, extension, infection ou douleur importante. Punaises : traiter aussi l’environnement."
          ]
        ]
      ]
    ],
    [
      "Urgences et malaises · diapos 54–91",
      [
        [
          "AVC, douleur thoracique, jambe rouge, abdomen, respiration",
          [
            "==AVC suspecté : visage déformé, faiblesse d’un bras ou trouble de la parole → 15/112, noter l’heure du début.== Même réflexe pour douleur thoracique évocatrice avec dyspnée/sueurs, ou difficulté respiratoire sévère. En attendant, repos, surveillance, rien à faire avaler si trouble de déglutition.",
            "Jambe rouge unilatérale : différencier DHBNN fébrile et thrombose suspectée ; médecin rapidement, 15/112 si dyspnée ou douleur thoracique associée. Douleur pelvienne avec retard de règles, saignement ou malaise : penser grossesse extra-utérine, orienter en urgence. Décollement cutané ou atteinte muqueuse sous médicament avec fièvre : urgence (Stevens–Johnson/Lyell)."
          ]
        ],
        [
          "AVK : lire INR et cible",
          [
            "==Demander la cible, le dernier INR, les prises et rechercher tout saignement ou traumatisme.== Pour hémorragie significative, traumatisme crânien, malaise ou signes neurologiques : urgences. En cas d’INR excessif sans saignement grave : joindre prescripteur/régulation, prévoir contrôle rapproché.",
            "Pour cible 2–3 seulement, le tableau repris dans le diaporama donne <4 : pas de saut ; 4 à <6 : saut d’une prise ; 6 à <10 : interruption et vitamine K orale 1–2 mg ; ≥10 : interruption et 5 mg. Ce sont les repères de la décision médicale avec contrôle de l’INR le lendemain. Si cible plus élevée, conduite différente, notamment valves : vérifier l’algorithme, pas de décision isolée."
          ]
        ],
        [
          "Syncope, hypotension orthostatique, hyperventilation",
          [
            "Évaluer circonstances, durée, pouls, TA, récupération et traitements. Hypotension orthostatique : baisse d’au moins 20 mmHg systolique ou 10 mmHg diastolique dans les 3 min debout. Mesure après repos, puis debout si sûr. Rechercher déshydratation, antihypertenseurs et diurétiques.",
            "Malaise vagal typique : allonger, surveiller, se relever progressivement après récupération. Douleur thoracique, trouble neurologique, syncope à l’effort, persistance ou récupération incomplète : urgence. En cas d’hyperventilation présumée, rassurer et guider une respiration calme après exclusion d’un signe de gravité."
          ]
        ],
        [
          "Hypoglycémie, convulsion et coup de chaleur",
          [
            "==Hypoglycémie <0,70 g/L : resucrage seulement si conscient et capable d’avaler.== Chez l’adulte, le ronéo indique trois morceaux de sucre, puis un contrôle rapproché (20 min dans le CM7). Si la glycémie ne remonte pas ou si l’état s’aggrave, appeler les secours. Si inconscience, 15/112 et glucagon selon dispositif et formation, rien par bouche.",
            "Convulsion : protéger la tête, chronométrer, ne pas contenir et ne rien mettre dans la bouche. Appeler si première crise, crise qui se prolonge, crises répétées sans réveil, blessure ou mauvaise récupération. Hyperthermie + confusion/convulsions : secours et refroidissement immédiat, sans antipyrétique."
          ]
        ]
      ]
    ],
    [
      "Autotests et contraception · diapos 93–122",
      [
        [
          "Autotests à utilité clinique",
          [
            "VIH : fenêtre de 3 mois pour l’autotest sanguin ; positif à confirmer et exposition récente à orienter sans attendre. Infection urinaire : bandelette leucocytes/nitrites et limites, suivre le protocole selon symptômes et terrain. Protéinurie : ne suffit pas au diagnostic et résultat à confirmer.",
            "Ovulation : détecte le pic de LH ; ne sert pas de contraception. Grossesse : respecter la notice et le moment du test ; si négatif trop tôt, répéter. Douleur/saignement avec retard de règles : ne pas attendre un test. Distinguer les autotests et leurs prélèvements des tests faits en laboratoire."
          ]
        ],
        [
          "Contraception d’urgence : délais",
          [
            "==Lévonorgestrel 1,5 mg en une prise jusqu’à 72 h ; ulipristal 30 mg en une prise jusqu’à 120 h ; DIU cuivre, option la plus efficace, à organiser rapidement.== Agir dès que possible. Vomissement dans les 3 h : nouvelle dose selon notice.",
            "Rechercher date de tous les rapports à risque, contraception habituelle, dernière prise et inducteurs des quatre dernières semaines. Si inducteur : privilégier DIU cuivre ; LNG 3 mg si DIU impossible, selon RCP. Éviter l’ulipristal avec un inducteur. En cas de retard ou règles inhabituelles, faire un test ; revenir sur la date du rapport et le délai de contrôle. Rappeler la protection contre les IST et la prise en charge française."
          ]
        ],
        [
          "Oubli, reprise hormonale et situations particulières",
          [
            "==Relever le nom de la contraception, l’heure de l’oubli, la semaine de plaquette et les rapports à risque.== Le délai qui déclenche la conduite à tenir dépend du produit : pilule combinée, pilule microprogestative, patch ou anneau. Vérifier notice et protocole ; proposer protection barrière et CU selon situation.",
            "Après LNG, la contraception hormonale peut généralement être reprise immédiatement. Après UPA, le ronéo signale l’interaction avec les progestatifs dans les 5 jours suivant la prise. Vérifier le protocole de reprise pour la contraception utilisée et les modalités de protection barrière. Ne pas associer les deux CU hormonales. Si allaitement, vérifier la consigne officielle actuelle de la spécialité."
          ]
        ]
      ]
    ],
    [
      "Surdosage aux opioïdes · diapos 123–129",
      [
        [
          "Reconnaître et utiliser la naloxone",
          [
            "==Inconscience et respiration lente ou anormale, parfois myosis : appel immédiat 15/112.== Suivre les gestes de secours, administrer la naloxone disponible et rester sur place : la dépression respiratoire peut récidiver.",
            "NYXOID 1,8 mg : une unidose dans une narine, répéter après 2–3 min si absence de réponse, dans l’autre narine, ou plus tôt si rechute après réponse selon la notice. PRENOXAD : dispositif IM gradué, suivre sa notice et les secours. Le ronéo précise que le détail des modes d’emploi n’est pas à réciter ; savoir reconnaître et déclencher le secours."
          ]
        ]
      ]
    ]
  ],
  "sevrage": [
    [
      "Évaluer et accompagner · diapos 3–16 et 37–47",
      [
        [
          "Conseil minimal et interrogatoire",
          [
            "==« Fumez-vous ? Souhaitez-vous arrêter ou réduire ? »== Relever cigarettes/j, délai avant la première, formes (roulées, vapotage), essais antérieurs, déclencheurs, motivation, comorbidités, tabac de l’entourage et traitements. Laisser le choix du rythme, encourager et convenir d’un objectif.",
            "Nicotine : agoniste nicotinique et dépendance. CO de la fumée : baisse du transport d’oxygène. Le sevrage peut entraîner irritabilité, appétit accru, insomnie et envies brèves. Orienter si échecs répétés, coaddictions, pathologie lourde ou dépression instable ; proposer un suivi adapté pendant la grossesse."
          ]
        ],
        [
          "Fagerström et choix de la stratégie",
          [
            "Dans l’algorithme CM1, score 0–2 : arrêt possible sans substitut ; 3–6 : aide à l’officine adaptée ; ≥7 : forte dépendance, proposer un soutien renforcé et/ou orienter, sans retarder les substituts s’ils sont appropriés.",
            "Arrêt immédiat, réduction vers l’arrêt ou abstinence temporaire : convenir d’un plan. ==1 cigarette manufacturée ≈ 1 mg de nicotine est un repère de départ==. Le délai avant la première, les roulées, les bouffées compensatoires et les symptômes modifient le besoin."
          ]
        ]
      ]
    ],
    [
      "Substituts : modalités et sécurité · diapos 17–36",
      [
        [
          "Patch : couvrir le besoin de fond",
          [
            "==Patch de fond + forme orale pour les envies ponctuelles.== Gammes 7/14/21 mg sur 24 h et 10/15/25 mg sur 16 h. Poser le matin sur peau saine, sèche, peu pileuse, alterner les sites. Retirer en fin de journée pour 16 h ou le lendemain pour 24 h. Vérifier la tenue, ne pas découper sans consigne du RCP.",
            "Un patch 24 h peut aider si manque au réveil ; si rêves intenses ou insomnie, revoir dose, durée et intérêt du 16 h. Replier face collante sur elle-même et éliminer hors de portée des enfants/animaux. Irritation locale fréquente ; ne pas superposer ou changer de gamme sans recalcul."
          ]
        ],
        [
          "Gomme : mâcher lentement puis mettre en joue",
          [
            "Formes habituelles 2 et 4 mg. ==Mâcher lentement jusqu’au goût, mettre contre la joue, reprendre par intermittence pendant environ 30 min.== Éviter les boissons acides dans les 15 min précédant la prise.",
            "Le ronéo donne 8–12/j seules ou environ 5–6/j en renfort, selon les envies et le RCP. Le maximum n’est pas commun à toutes les spécialités (ex. 30/j à 2 mg et 15/j à 4 mg pour certaines gommes). Hoquet, brûlure, nausées si mâchées trop vite. Vérifier prothèses dentaires et tolérance."
          ]
        ],
        [
          "Comprimés à sucer, pastilles et sublinguaux",
          [
            "Laisser fondre lentement, déplacer la pastille dans la bouche ou tenir sous la langue selon la galénique. Ne pas croquer ni avaler le comprimé entier ; éviter les boissons acides juste avant. Utiliser dès l’envie. Choisir dosage et maximum selon présentation.",
            "Surveiller irritation buccale, hoquet, dyspepsie. Le cours cite aussi l’inhaleur : administration buccale avec la cartouche adaptée, selon disponibilité et notice. Respecter l’âge minimal propre à chaque produit."
          ]
        ],
        [
          "Spray buccal 1 mg par pulvérisation",
          [
            "Exemple NICORETTESPRAY : 1 pulvérisation au moment de l’envie, une 2e si besoin. ==Maximum 2 par prise, 4 par heure, 64 par jour== pour cette spécialité. Amorcer selon la notice, viser la joue, éviter d’inhaler et attendre quelques secondes avant de déglutir.",
            "Action rapide. Hoquet, irritation et nausées possibles. Les conseils sur réduction progressive et remboursement dépendent du RCP et du conditionnement, à vérifier à la délivrance."
          ]
        ],
        [
          "Sous-dosage, surdosage, suivi",
          [
            "==Sous-dosage : envies persistantes, irritabilité, poursuite du tabac. Surdosage : nausées, céphalées, vertiges.== Vérifier quantité, horaire et technique avant de modifier. Cauchemars : examiner le rôle du patch de nuit. Si signes importants ou exposition d’un enfant, demander un avis urgent.",
            "Proposer un point à 7 jours puis vers J14 comme dans le ronéo. Adapter le dosage, poursuivre assez longtemps et diminuer progressivement lorsque le manque est contrôlé. Un écart se travaille sans culpabiliser."
          ]
        ],
        [
          "Interactions et terrains particuliers",
          [
            "==La fumée du tabac accélère l’élimination de certains médicaments. À l’arrêt, leurs concentrations peuvent augmenter, même si le patient utilise un patch.== Le ronéo demande de retenir clozapine, propranolol et méthadone comme exemples de traitements à vérifier auprès du prescripteur. Réduire le café si nervosité depuis l’arrêt.",
            "Grossesse : accompagnement et orientation vers médecin/sage-femme, TNS si nécessaire après évaluation. Chez l’adolescent, vérifier la notice de la présentation. Tabac et contraception estroprogestative (surtout après 35 ans) : risque vasculaire, réévaluation médicale."
          ]
        ]
      ]
    ],
    [
      "Relais et deuxième intention · diapos 45–54",
      [
        [
          "Suivi comportemental et outils",
          [
            "Identifier les cigarettes automatiques et préparer des alternatives. Pour envie brève : attendre, boire de l’eau, changer d’activité ou prendre la forme orale. Anticiper alcool et routines ; structurer repas et activité sans imposer de restriction.",
            "Entretien motivationnel : questions ouvertes, écoute, reformulation et objectifs négociés. TCC, soutien téléphonique (Tabac Info Service, 39 89) et fiches Cespharm. La rechute permet d’ajuster le plan."
          ]
        ],
        [
          "Varénicline et bupropion : reconnaître en deuxième intention",
          [
            "Varénicline, agoniste partiel des récepteurs nicotiniques : 0,5 mg/j J1–J3, 0,5 mg 2 fois/j J4–J7, puis 1 mg 2 fois/j selon prescription, généralement 12 semaines au total. Début avant le jour d’arrêt. Nausées, rêves anormaux, surveillance de l’humeur et adaptation rénale.",
            "Bupropion LP 150 mg : 1 comprimé/j les 6 premiers jours, puis 1 comprimé 2 fois/j à 8 h ou plus d’intervalle pendant 7–9 semaines selon prescription. Risque de convulsions, insomnie et HTA ; vérifier les antécédents, le risque convulsif et les interactions. Le ronéo précise que les listes détaillées ne sont pas prioritaires."
          ]
        ],
        [
          "Cigarette électronique et accès aux substituts",
          [
            "Les TNS disposent d’une AMM et sont l’option médicamenteuse de première intention du cours. La cigarette électronique n’a pas d’AMM de sevrage. Si le patient l’utilise, évaluer le double usage, continuer l’accompagnement et discuter son objectif d’arrêt du tabac.",
            "Certains substituts nicotiniques sont disponibles sans ordonnance. Pour le remboursement, vérifier que le produit est éligible et que l’ordonnance vient d’un professionnel habilité. Vérifier la liste des spécialités remboursables au moment de la dispensation."
          ]
        ]
      ]
    ]
  ],
  "sport": [
    [
      "Effort et récupération · diapos 2–9",
      [
        [
          "Hydratation",
          [
            "**Diarrhée ou gastro-entérite** : soluté de réhydratation orale (SRO) médical, type **ADIARIL®**.\n**Si l’eau nature ne plaît pas** : ajouter peu de sirop, environ **1 cuillère à café pour 1 L d’eau**.\n**Activité sportive habituelle, par chaleur modérée** : eau avec un peu de sel et de sucre.\n**Effort intense et prolongé par forte chaleur** : **UPSA HYDRAFIZZ Hydra+ Sport**, le produit retenu dans le cours pour son rapport glucose/sodium parmi ceux comparés."
          ]
        ],
        [
          "Fruits pour l’effort et la récupération",
          [
            "**Orange** — riche en vitamine C.\n**Banane** — source de potassium (K⁺) et de magnésium (Mg²⁺), proposée en collation dans le cours, qui fait le lien avec les crampes, les courbatures, la fatigue et le rôle du magnésium dans l’adaptation au stress.\n**Kiwi** — très riche en vitamine C, à prendre en collation après l’effort pour ses glucides, qui participent à la reconstitution du glycogène.\n**Raisin** — riche en eau et en potassium (effet diurétique évoqué dans le cours), avec du glucose et des polyphénols à activité antioxydante.\n**Pomme et poire** — les fibres favorisent la satiété, mais peuvent provoquer des ballonnements ou des coliques si elles sont mal tolérées, avec de la vitamine C dans la peau."
          ]
        ],
        [
          "Alimentation avant la séance",
          [
            "**30 min à 1 h avant** — privilégier une **collation glucidique facile à digérer**.\nExemples : fruits séchés, fruit, compote sans sucres ajoutés ou barre énergétique aux fruits secs.",
            "**1 à 2 h avant** — garder les glucides comme base et compléter avec un peu de protéines, de fibres ou de lipides, selon la tolérance.\nExemples : galette de riz et cottage cheese, tartine au beurre d’arachide, bol de céréales avec yaourt ou lait.",
            "**2 à 4 h avant** — prendre un repas complet avec **glucides, protéines et lipides**.\nExemples : bol avocat–œuf–patate douce, ou assiette avec un ou deux œufs, fromage frais (ricotta ou chèvre frais), légumes et graines."
          ]
        ],
        [
          "Récupération après la séance",
          [
            "**Récupération active** — après un entraînement intense ou une compétition, le cours propose **15 à 20 min d’endurance à faible intensité**, puis **10 à 15 min d’étirements progressifs**.",
            "**Récupération passive** — refaire les réserves de glycogène et soutenir la récupération musculaire.\n**Hydratation** : le cours propose une boisson apportant des glucides.\n**Glucides** : pain, féculents, fruits séchés, banane, pâtes de fruits ou barres aux fruits.\n**Protéines** : en apporter pour la récupération musculaire."
          ]
        ]
      ]
    ],
    [
      "Rappels PH4 · Nutrition de l’effort",
      [
        [
          "Glucides et glycogène : les deux réserves",
          [
            "==Le glycogène musculaire alimente le muscle qui travaille. Le glycogène du foie contribue à maintenir la glycémie.==",
            "**Avant** : arriver avec des réserves suffisantes, surtout pour un effort d’endurance. **Pendant un effort prolongé** : l’apport en glucides peut compléter les réserves. **Après** : les glucides du repas ou de la collation aident à reconstituer le glycogène.",
            "Repère PH4 : Cadot, « Les besoins nutritionnels », p. 19–22. Jacques, « Besoins nutritifs », partie Glucides."
          ]
        ],
        [
          "Index glycémique, digestion et fibres",
          [
            "==L’index glycémique décrit l’effet sur la glycémie après ingestion. La tolérance digestive est une autre question.==",
            "La réponse glycémique varie selon la **cuisson**, la **texture** et la composition du repas, notamment sa teneur en **fibres, protéines et lipides**. Exemples du cours : pâtes al dente ou très cuites, pain blanc ou complet.",
            "Près de la séance, une petite collation simple déjà testée passe souvent mieux qu’un gros repas. Si les fruits entiers ou les aliments riches en fibres te ballonnent, une compote est une option à tester. Au quotidien, les fibres contribuent à la satiété et au transit.",
            "Repère PH4 : Jacques, « Besoins nutritifs », parties Glucides et Fibres alimentaires."
          ]
        ],
        [
          "Hydratation : pourquoi adapter à la séance ?",
          [
            "La **sueur** fait perdre de l’eau et du sodium. Les pertes varient selon l’intensité, la durée, la chaleur et la personne. **Avant** : commencer hydraté. **Pendant** : boire régulièrement et adapter à l’effort. **Après** : compenser les pertes.",
            "==Boisson de l’effort et boisson énergisante : deux produits différents.== La première peut apporter eau, glucides et électrolytes pendant un effort prolongé. Les boissons énergisantes caféinées ne sont pas conseillées pour s’hydrater pendant la séance.",
            "Repère PH4 : Cadot, « Les besoins nutritionnels », p. 19–20."
          ]
        ],
        [
          "Endurance, force et récupération musculaire",
          [
            "**Endurance** : les glucides occupent une place importante pour soutenir l’effort et refaire les réserves. **Force** : les protéines contribuent à l’entretien et à la reconstruction musculaire, avec des apports énergétiques suffisants pour soutenir l’entraînement.",
            "==Après l’effort, les glucides servent à refaire les réserves et les protéines à soutenir la récupération musculaire.== Exemple de collation : banane et yaourt. Exemple de repas : féculent, œufs et légumes.",
            "Repère PH4 : Cadot, « Les besoins nutritionnels », p. 20–22."
          ]
        ]
      ]
    ],
    [
      "Douleurs et tendinopathies · diapos 10–19",
      [
        [
          "Crampe, courbature, contracture et lésion",
          [
            "==Crampe pendant l’effort, courbature retardée, contracture localisée, claquage brutal avec impotence.== Préciser geste, douleur, début, claquement, hématome, blessure antérieure, traitements et effort inhabituel.",
            "Crampe : arrêt, étirement doux progressif et réhydratation adaptée. Courbature habituelle : reprise progressive. Claquage suspecté, déficit de force, hématome important, impotence, douleur croissante ou persistante : examen. Éviter étirement forcé et massage profond sur lésion aiguë."
          ]
        ],
        [
          "Tendinopathies",
          [
            "Douleur liée à la charge, souvent localisée ; le cours distingue douleur à l’effort, à l’échauffement, persistante, puis rupture. ==Adapter la charge et organiser une reprise progressive plutôt que repos strict prolongé.==",
            "Paracétamol si approprié, froid protégé pour soulager. Orthèse selon localisation, renforcer progressivement avec un professionnel si indiqué. Si douleur au repos, incapacité, suspicion de rupture ou persistance : évaluation. Penser fluoroquinolone récente, surtout associée à corticoïde."
          ]
        ],
        [
          "Antalgie et produits locaux",
          [
            "Paracétamol adulte ≥50 kg sans facteur de risque : 500 mg à 1 g/prise, au moins 4 h entre les prises, 3 g/j sans avis médical. Vérifier le cumul, les facteurs hépatiques et le poids.",
            "AINS : courte durée et plus faible dose efficace si indiqué, après vérification grossesse, fonction rénale, antécédents digestifs, anticoagulants et autres AINS. Gel uniquement sur peau saine, lavage des mains après. Vérifier la photosensibilisation et les consignes d’exposition propres à la spécialité."
          ]
        ]
      ]
    ],
    [
      "Entorse de cheville · diapos 20–29",
      [
        [
          "Ottawa et orientation",
          [
            "==Impossible de faire 4 pas, douleur osseuse au bord postérieur ou à la pointe d’une malléole, à la base du 5e métatarsien ou au naviculaire : évaluation pour imagerie== selon siège de la douleur et conditions d’application de la règle. Celle-ci évalue le risque de fracture ; elle ne grade pas l’entorse.",
            "Le cours signale aussi les âges extrêmes, gros hématome, craquement, douleur syncopale et stagnation à 48–72 h. Déformation, pied pâle/froid ou trouble sensitif après traumatisme : urgence. Le ronéo annonce la cheville comme partie prioritaire."
          ]
        ],
        [
          "GREC, orthèse et rééducation",
          [
            "==Glace protégée, repos relatif, élévation, compression adaptée.== Le CM donne 10 min de froid jusqu’à 4 fois/j. Réévaluer douleur, gonflement et appui. Après avoir posé la bande, vérifier que les orteils restent normalement colorés, chauds et sensibles. Desserrer si la bande comprime.",
            "Repères du cours : stade I, ligament étiré ; stade II, rupture partielle ; stade III, rupture complète. Les repères 10, 21–42 et ≥42 jours sont des durées indicatives de cicatrisation, pas des prescriptions d’orthèse. Aide à l’appui et orthèse selon diagnostic, mesure et prescription ; reprise fonctionnelle et rééducation guidées."
          ]
        ]
      ]
    ],
    [
      "Lombalgie et genou · diapos 30–41",
      [
        [
          "Lombalgie aiguë commune",
          [
            "==Déficit neurologique progressif, anesthésie en selle ou troubles sphinctériens : urgence.== Orienter si traumatisme important, fièvre, amaigrissement, antécédent de cancer, douleur nocturne non mécanique ou signes généraux.",
            "Si épisode mécanique simple sans alerte : maintien des activités tolérées, pas de repos strict, chaleur ou antalgique selon profil, réévaluation si persistance. Ceinture ponctuelle si elle aide à reprendre le mouvement ; pas d’effet démontré sur l’évolution. Le ronéo insiste sur les drapeaux rouges."
          ]
        ],
        [
          "Entorse du genou",
          [
            "Traumatisme en torsion/valgus, craquement, gonflement, instabilité, blocage et appui impossible : faire évaluer. Membres froids ou insensibles, déformation, douleur majeure : urgence. Ligaments collatéraux et croisés à distinguer dans le raisonnement.",
            "GREC en attendant l’évaluation, aide à l’appui si nécessaire. Attelle articulée ou immobilisatrice selon prescription, vérifier ajustement et tolérance. Le ronéo CM6 présente cette partie comme un repère, avec priorité d’examen à la cheville plutôt qu’aux durées détaillées des orthèses de genou."
          ]
        ]
      ]
    ],
    [
      "Ampoules et dopage · diapos 42–46",
      [
        [
          "Ampoule de frottement",
          [
            "==Ampoule intacte : protéger, sans percer de routine.== Nettoyer et sécher, appliquer un hydrocolloïde (p. ex. COMPEED) sans plis sur peau saine à la périphérie ; laisser décoller selon la notice.",
            "Si ouverte, nettoyer, conserver le toit s’il est en place et protéger. Rougeur croissante, pus, douleur importante, diabète, neuropathie ou artériopathie : avis. Chaussures adaptées, chaussettes sèches, limiter le frottement."
          ]
        ],
        [
          "Dopage : réflexe à la dispensation",
          [
            "==Demander si pratique en compétition et vérifier substance, voie, période et éventuelle autorisation thérapeutique.== Contrôler via la liste officielle consultable au moment du conseil. Vérifier les associations (rhume, corticoïdes, bronchodilatateurs) au cas par cas.",
            "Les compléments peuvent être contaminés. Une marque ou une vente en pharmacie ne garantit pas l’absence de substance interdite. Expliquer le réflexe de vérification plutôt qu’apprendre une liste qui change."
          ]
        ]
      ]
    ]
  ]
};

  function encartCoursPEC(id) {
    const families = COURS_PEC[id];
    if (!families) return "";
    return '<section class="fc-pec pec-reading" aria-label="Prise en charge à l’officine">' +
      families.map(([title, items]) => '<details class="fc-accordion fc-family"><summary><span>' +
        esc(title) + '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
        items.map(([name, paragraphs]) => '<details class="fc-accordion fc-condition"><summary><span>' +
          esc(name) + '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
          renderPecBody(name, paragraphs) +
          '</div></details>').join("") + '</div></details>').join("") + '</section>';
  }

  const ORTHO_GUIDE = [
  [
    "Cheville",
    [
      {
        "key": "tape",
        "name": "Strapping de cheville",
        "shape": "Bandes adhésives directement sur la peau, avec des passages autour de la cheville et sous le pied.",
        "use": "Maintien fonctionnel d’une entorse évaluée ou lors de la reprise, selon la phase et la technique de pose. Le cours distingue montage rigide, intermédiaire et souple.",
        "counter": "Exemples du cours : Extensa® Hartmann et Elastoplaste® (bandes élastiques), Strapal® (rigide). Pose par une personne formée. Vérifier peau et tolérance à l’adhésif.",
        "source": "Petit, diapo 28",
        "url": ""
      },
      {
        "key": "ankle-soft",
        "name": "Chevillière élastique à sangle",
        "shape": "Manchon souple avec une sangle qui croise autour de la cheville. Aucune coque rigide.",
        "use": "Entorse bénigne de stade I dans le cours, après évaluation, ou maintien léger à la reprise si la cheville est stable.",
        "counter": "Maintien léger. Une cheville qui se dérobe ou un traumatisme mal évalué demande un avis. Mesurer selon le modèle et essayer dans une chaussure fermée.",
        "source": "Petit, diapo 28 et ronéo CM5",
        "url": ""
      },
      {
        "key": "ankle-shell",
        "name": "Orthèse stabilisatrice de cheville",
        "shape": "Deux coques latérales rigides ou semi-rigides, reliées sous le talon et retenues par des sangles.",
        "use": "Entorse diagnostiquée avec besoin de limiter les mouvements latéraux. Reprise ou prévention des récidives selon le bilan et le modèle.",
        "counter": "Placer les coques de part et d’autre des malléoles, sans point de pression. Le stade seul ne suffit pas à choisir le modèle, la durée ou l’autorisation d’appui.",
        "source": "Petit, diapo 29 et ronéo CM5",
        "url": ""
      },
      {
        "key": "walker",
        "name": "Botte de marche courte ou longue",
        "shape": "Coque enveloppante, plusieurs sangles et semelle rigide. Certains modèles sont articulés.",
        "use": "Immobilisation sur prescription après une entorse grave, pour certaines fractures ou après une chirurgie du pied ou de la cheville.",
        "counter": "Vérifier la hauteur, le côté si nécessaire et les consignes d’appui. Le nom « botte de marche » ne donne pas l’autorisation de prendre appui. Le réglage prévu par le prescripteur prime.",
        "source": "Petit, diapo 29",
        "url": ""
      }
    ]
  ],
  [
    "Genou · soutien et contention",
    [
      {
        "key": "warm",
        "name": "Genouillère thermique",
        "shape": "Manchon souple et couvrant, sans sangles ni montants.",
        "use": "Douleur arthrosique avec recherche de chaleur et de confort.",
        "counter": "Apporte peu de soutien mécanique. Si le genou se dérobe, rechercher une instabilité plutôt que se limiter à un manchon.",
        "source": "Petit, diapo 39",
        "url": ""
      },
      {
        "key": "compression",
        "name": "Genouillère élastique de contention",
        "shape": "Tricot compressif, généralement sans charnière ni coque.",
        "use": "Œdème pré ou postopératoire selon les consignes, ou reprise après entorse bénigne avec peu ou pas de laxité (jeu articulaire anormal).",
        "counter": "Pour une contention sur le genou gonflé, le ronéo recommande un modèle fermé sur la rotule. Mesurer au point précisé par le fabricant.",
        "source": "Petit, diapo 39 et ronéo CM6",
        "url": ""
      },
      {
        "key": "stays",
        "name": "Genouillère élastique baleinée",
        "shape": "Manchon élastique avec baleines latérales souples, avec ou sans fenêtre rotulienne.",
        "use": "Soutien intermédiaire quand le manchon simple procure un maintien insuffisant.",
        "counter": "Les baleines souples ne sont pas des charnières. Si le genou se dérobe ou si une laxité est connue, vérifier le dispositif prescrit.",
        "source": "Petit, diapo 39",
        "url": ""
      },
      {
        "key": "knee-strap",
        "name": "Genouillère ligamentaire à sangles (« strapping »)",
        "shape": "Sangles élastiques auto-agrippantes qui croisent au-dessus et au-dessous de l’articulation.",
        "use": "Après une entorse bénigne ou à la reprise du sport si le genou est stable et sans laxité.",
        "counter": "Positionner les croisements comme sur la notice et ajuster sans serrer excessivement. Ne pas la confondre avec une attelle rigide.",
        "source": "Petit, diapo 40",
        "url": ""
      },
      {
        "key": "patella",
        "name": "Genouillère avec insert périrotulien",
        "shape": "Anneau ou insert en silicone au pourtour de la rotule. La fenêtre visible est une option selon le modèle.",
        "use": "Syndrome fémoro-patellaire ou instabilité rotulienne évaluée. Le cours cite aussi la tendance à la subluxation et certaines tendinopathies.",
        "counter": "Centrer l’insert autour de la rotule. Insert et ouverture ne sont pas synonymes. En cas d’œdème, préférer la contention fermée indiquée dans le cours. Une luxation aiguë ou un blocage demande une évaluation.",
        "source": "Petit, diapo 40 et ronéo CM6",
        "url": ""
      }
    ]
  ],
  [
    "Genou · articulation et immobilisation",
    [
      {
        "key": "hinged",
        "name": "Genouillère articulée",
        "shape": "Manchon renforcé avec montants latéraux et charnières au niveau du genou.",
        "use": "Stabilisation en laissant une flexion possible, par exemple pour une entorse bénigne diagnostiquée. Le cours cite aussi certaines méniscopathies et arthroses.",
        "counter": "Centrer les charnières au niveau de l’articulation. Si l’ordonnance fixe une amplitude, la respecter. La durée et les angles dépendent de la lésion et du protocole.",
        "source": "Petit, diapos 36 et 41",
        "url": ""
      },
      {
        "key": "zimmer",
        "name": "Attelle postérieure d’extension type Zimmer",
        "shape": "Attelle longue avec baleines postérieures et latérales et sangles réparties de la cuisse au mollet. Pas de mouvement libre en flexion.",
        "use": "Immobilisation en extension ou dans la position prescrite après certains traumatismes importants ou en postopératoire.",
        "counter": "Vérifier la longueur et l’angle demandé. N’autoriser ni retrait, ni mobilisation, ni appui en dehors du protocole. Un genou rouge et chaud avec fièvre impose un avis urgent.",
        "source": "Petit, diapos 37 et 40",
        "url": ""
      },
      {
        "key": "frame",
        "name": "Attelle articulée d’immobilisation à embrasses rigides",
        "shape": "Cadre rigide fixé sur la cuisse et le mollet, avec des articulations latérales. Selon le modèle, on peut régler les limites de flexion et d’extension.",
        "use": "Entorse moyenne ou grave, instabilité ligamentaire ou laxité résiduelle après chirurgie, sur indication médicale.",
        "counter": "Faire correspondre la hauteur des charnières au genou. Confirmer les butées, l’appui et le temps de port. Une simple genouillère articulée ne remplace pas ce cadre.",
        "source": "Petit, diapos 36 et 41",
        "url": ""
      },
      {
        "key": "cryo",
        "name": "Attelle souple de cryothérapie compressive · IGLOO®",
        "shape": "Enveloppe souple avec poches de gel et système de compression selon le modèle.",
        "use": "Soulagement par le froid et la compression après un traumatisme évalué ou en postopératoire selon le protocole.",
        "counter": "Respecter la durée, protéger la peau et contrôler la sensibilité. Une attelle de cryothérapie ne remplace pas le dispositif d’immobilisation prescrit.",
        "source": "Ronéo CM6, genou",
        "url": "https://www.igloo-cryo.com/produit/attelle-genou/"
      }
    ]
  ],
  [
    "Coude et lombaires",
    [
      {
        "key": "elbow",
        "name": "Bracelet ou coudière anti-épicondylite",
        "shape": "Bande avec une pelote de pression, portée autour du haut de l’avant-bras sous le coude.",
        "use": "Douleur latérale du coude liée à une épicondylalgie évaluée, lors de certaines activités gênantes.",
        "counter": "Placer la pelote selon la notice, sous le coude et sur les muscles de l’avant-bras. Adapter la charge répétitive. Si la douleur persiste ou apparaît au repos, faire réévaluer.",
        "source": "Petit, diapo 19 et ronéo CM5",
        "url": ""
      },
      {
        "key": "back",
        "name": "Ceinture de soutien lombaire",
        "shape": "Ceinture large entourant le tronc, avec renforts postérieurs selon le modèle.",
        "use": "Appui ponctuel si elle soulage assez pour rester actif en cas de lombalgie commune sans signe d’alerte.",
        "counter": "Centrer la ceinture au niveau lombaire et reprendre les mouvements tolérés. Déficit neurologique, anesthésie en selle ou troubles sphinctériens : urgence.",
        "source": "Petit, diapos 30–33 et ronéo CM5",
        "url": ""
      }
    ]
  ]
];
  const ORTHO_IMAGES = {
  "tape": "data:image/webp;base64,UklGRooOAABXRUJQVlA4IH4OAADwSgCdASpoAQ4BPkkkkEWioiGRORycKASEs7dwuqiIjI3q9B/PtUP9T61Nul5gPOA9LO89+hX00/+syXPwd/fO1T/K9F/5tzQMh9qP8i+z35P+3ec/+l8DeAF623Z8AH1L/Xfw+P7b0A8QD9Sf+D6c/4Twdvs/qAfzb+wf+P+r+6V+/f9T/Wflr7Hfz7/PftT8BP9B/rXpueqz91fYm/WX/9ikXJj5C0qmPkLSqY+QtH9hSUtAnOq0jGBptg3PkLSqY+QlYp1Fo+15bXlI+lfPHyFpVMfIWTVLYBuPNOEWWISIULSqY+QtKojWA5vvTXd+zyHpcEsaFPFw3PkLSqY5qlRiC9+9FTajIWobsov5rulEA6CFUQDoEsyQKV0Oirc2W/Js696pPrLdABd8o/pCqIB0EKogG7L2sNFyhaXU/eDlZ/1/Ayo9FfLyqY+QtKpj3rpEd6Sv6aCyN21iYy5BswD23HjVIkmbBTHyFpVMfHbWWOlHRABIjVcN2ZBrYHhXOU5s9sJanI09ek40ZoF86Y+QtKpj47d0abpkZ+DqaLtpkw/YEBM/uR+ayWeFBNk/4RVtYAlE5Zg9xcNz5CW98vG14tW781khyXA2VhnUwwaGCIBoTRmn0CW/oSnnEuBTOYid+OX7GZQ96K0qmPkJI+UQwoEe59sMwplwHtKaItbc9MYfVMOUBNMYTwfHHyh+u7L9An+eRTq/Nx8JpVMfIWj/XYRmNm+Dx6TMZkgi+jTnenAHAT/4uCRssj5ePkLSqZSKmlUx8haVTHyFpVMfIWlUx8haVTHyFpVMfIWjwAD+/8InntU1wAKXbI/IEZ+I+Amd5P4K+beI7gVuhQau89UPVFfd7Gw1qH0MKJf/fyJ5ob/51JWB3JnHC9JCWPqYPpJK+wtwXLFh6JvUnaYPanvjjr85FSEMvfbhLLurf6qth/Mw44SgFAeZZf9fIg+Gy2H1pgeU8daVEd4efr7f/DLUJvMFAWlUQQLYVJK9BdqdcBLffH1PHsCoWaY8YsPlb8gJeecavGL9AVXi2ByDN4vx0DX8Nfg5fxO4ER//lZp8YoW/XZRM5JOBJekMM/AXfFuiPYPAjANPQufYiR4fR+zDDofRsqFcObZPX5hL0NcnMnidtMlK4yNFQVn6gv2hH1+/q9x+0mWLEFchAH/ZymUFYtAEC5QdqCm8GzzosPySFznTfcIyNCq8OXSL2ERCM+fxeS76qMiB+wnTXGAmeuWutCmT6jDCysim28w9muGi8caQdL2cQwfzIEFjbaQvWIViI/ZZotj0wlv4jGr92rDb/1TIaPwTvQCV8AXSeS/DDdjor2XFvvQQkPEt7HJ3zPhWDMUcCRTrlFkesaPdAAWJk8WGdwNJ5KTrLfH7kBNik10y0jzPb9QnZ6u+GnsKsL0vtZc3DNaWSExHLfDVwSCLqcUv0dPQb4BV0AV3Rqhz6ilRroXfi/uLR2iBOgO/1neWOZSEUtBmQW5W4GXw+nVJdRbwsZJZVFJkYB1lSruLWWcRoa/Kp6pzl/9SCdfAHUGuHsWAGJzjFRWxz3XmWGNcOwO5FF8DfFux4Ubj1gTRSRyhOvS7RLLv+O/pPKSMIeztSiWUFVMCfeWF3fv3dmoAMPofqzJsnsHZaLHNwORnTMSOoxvV3OqPTs+HiaKDmb5ydgbzJ+VlQjbEhPfq8+vy17ei6Guk1jmwrKfk4we+JIIFYqkFXB5tmzGmqs9Hw+QDc/PMVsLlL8aKqXE21J1ltB48ewLwpDjuprmIUarNsmiVlxAyKezsdB3SbfX7bXNI2DvX5YMniQrll4IUjRb5cjo/zu60qGAmP5ASlvwWkMGuPqKhMbPdaKiEXSwLC2rWZfJKCDrHx1+rmgfrUdG3wGhSWaB6o4fQlsdiyVWVeJREEBxBcomtO2E8NqODxBsKwyqOAViBkMcp+xD4lXX/qSOf6/Urko9xk3NAsNTKcClHHnnOjBjEYrGq2zBK5Mv2joPlOyk0LA3AKeYt7uv05h9gb5shkZWR36cSTWk+X7wAClYMbdB/mlLI4pQkNWZGmVDJTHK7VFIsn9nwLCtxW6N2dkox8ekG/PYBe8ZjtiWemgJuxlyD7FInoKGGMmRK9QKl/yn9mld2QcbeTkJ284m/6kuVGntJpIZFDCFoSNiK4ed7CyDurR6cZG74lscvczYTTlju+AJDS13aa19vQ6wBNQlOpNPgA26qolzx6u+dJfoC7DJ20f8ga8XXSv0C0nz6s+rv2XATIMB7JyYc0jr70kYNavuummJbopIGWjp52BfM1bUo8e9C+IsvSS6ZfG1kCWgRaeyRcywF7P1Gl1eS7D+gTA+sSSpzuCquYFCtamb7KgHf1lORvWBclo0B6EI52fccMteMW4noF8vuLBuFt32TGRxRsSEHnihNkpcOGp/hWj8lFHoZvI+qfcpdcDD2SqmtWkw8NP0MnwLxHSm/YSbcsIKEmcrgcHJ9zSyV6YiRU/XWZyLPXMiEDja6pHRx/49ujPomgO+uuuEyi2ZusauLmFCXaV1pNtavvTBjqUCaGT+6GM3U0GSMrQXi8bpXCMA5Y4oYFICpjHBAZDW6JXOrr61+UhoxMn40JE7c9BonvFMwxgSTP85wFMKO2odKee/568V97tpQgvO4JuFDfD/6C9bfYyf9nqm1eKxT8fufHPAKdOmsBS+IjIfh8spSr5rrnDJpdQEz3RKAIlZQIu2Txo5rnUkvGSSyUPX/0kv6i8gBprSrpxY+MR+AkXeeBIP+JDau6rW8N+hhWt2SeUQxQqEutsHYFn5XpOUwddBtGUaadQz8UQOtp0UqyI43ub4KopjhdncGJ+0Dz0JDIeatfhtnOuZJFgMolSl878rn+ekfEMikB1rAjNpRpaMynQci/DLUXJz7AKRVRY103WPhLs9xoNmWc5bRiKi9diWg0CKDwYp+1rrOuNC02OEGXR+webQv/Yo4cUDeDROnoO42U+HaWctz6ecPcT5sJWJ57hQNfgrtH2X2gFNE4gIW0C7iC6EhWi99tebHKQeZ5i1duj7+lvI7ie62tgZzgnRJ+DtEa7OrkJMNX77smve1L0Jw4gX3ZDEchFZJtGr7gADoIP6hInhX4x87ANu63Dks5xv65dWbKU6/w8TzDc5xb7Xr3fCczAjL+5xx/8iTPXWoe3awMikd19y8Fk2KoRf6+8x3b+J6Nb2m8ICvA1L5RipxcNJWeYW+lQKmuk/HzwkS1JIJbJgPewstUr+FMLmqlLg6mcy0viaTbJrwVvVzwU3qgVTm1avs3skpjU5JrEd0jgngSVueXRXPdTP+T+Ye3vlg6dI44rvEraPiAPyAHOGidA6rn++FoGGN0jXQKAoaMjs8tWK41k2wPtJkaoPQXTtiZ8N8bQ/6yv8qS4eNjDo04oRpm2X75y3lp9XF7JWrHdTeqfEI7hcGvvmxIUITCvoM5qVPesh40086DyEwy6vlHJmJK36lb+9BhnhkLmUpxu8pYUlhJZ98adiBLRRyBvfajgEUsI+fUV+wFbwZQXkMcaOyfxjWViyKSFi+h3T/91zoF9fDi/a2jYOBltOairvIZaJkCcGW2VXYiUjyBJjPgkeOZ+7qBDZQixb6twfBXp0WT8KqQrOw8QqHS+TIoU9PALOOUOrmCCYWPqKnmeJz+Sm31qiN9aQ4MJfCzYf4rup2Psxy+3NtmL3bb+fV5XH1Rth2dBB4RRGHGCJyA7W7FM4aixWX+n4YKkwLwnzYb2cWJcPIv6IX1E5pjElFgG8CZ0gl/a1GgvNKqpams22mPFTAA5+jdKaybnkEXQ0XTpTqbyEazEOAdg6+lXoV9WjOJVrZqnZDO6BBSfzYy993awFOMXHfb1kNzny+Ovy2Go8KiG0SXOcnPO5jia1EhW5IiH1VClqdlv/X+JLdD2VnPvo/KTqFzGF7lbcy9GJPWbqqQD8Oft4n/jqaxZF2f5rtZ6tOzNxHQfIk2WDarkBEeXU2YJcKUBzIisZeYYBX4nCL8pXfc2zISp7xTH6fdUPYyf9nqfjEPXLh04GStcFXqxmp4RQ2qaMxg13LvvngngaLGbRRaJHvxd6JtN58cbbF6AjWWql5ufrsn3NqlDj/91A6lye1btBe3vueX9DtKlYa4ijJfRtiq0JeqkUvdRmmYlFEfzoAB2X2g1awFgoRZxRquvkLJLdLqkPfxJJqD/miZz7uxYzm4jkpkKEsHVDSaG4q7mtW/viO7VYEH5bwGCPoZnhFN677K3TUr42ED8X0eKixWjs3QDPhf4XxfvI2ukgd4fY4hFPTpfavunQroM8MTf/0GAB5QFsUSuy60FFM3U7BPPOjdwmXthmg8ymMTuo1HTV0NIH8gD5JFKw3AtwsujhyBFmWgJF8W/eLCn54mEBYYBet/DGptk2BUlB5BwVgNtQA1g/70T9Q8K7/4JCQ2Scv+UyKmJvRQWmcoKm/+Ts3KTPnr0vUO0kJiflONff+EkltCd1muFpBNxmKbFcrmjbPwZwveyXjIKt+9jUEzka/ykspge2VrwUOyYdIh4gqsPIDW6BQnl6HljzaJ0hG5kaoqqVLcle3+YjUQxCRbXDePqFmyDgzU5Qt/Yv6C/042tqzAOYqElVvc/zBDwzNPS7bfHmYPxLSqWIPTuCayjJ0C881tXhSfOOmgq48z6ZwDe00iOSgyD17gBD0+KkAPyKB2m7xO177k6iiqoCkr8Hgf/l60aBPK3E/TXGUr/fIG9R6/MLY+K7/Unfd+7e402j1MJwrdBCkKG50OELi/OfVUExEW3UpVKFJ+ymug2yv87cPgx+EZgJQF9wpSfSOIDPwCR7IiMVo2TavCqPCf6JPGtB9YxQj1N069zGKgWfJVE3pcOHfru47bzWP55nFOwA7G2Xq5GamrAMkgSf0aYVk27f0EK0OOhqD5AwYmfWARwsBypr210AAAAAAAAAAAA==",
  "ankle-soft": "data:image/webp;base64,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",
  "ankle-shell": "data:image/webp;base64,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",
  "walker": "data:image/webp;base64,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",
  "warm": "data:image/webp;base64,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",
  "compression": "data:image/webp;base64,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",
  "stays": "data:image/webp;base64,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",
  "knee-strap": "data:image/webp;base64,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",
  "patella": "data:image/webp;base64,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",
  "hinged": "data:image/webp;base64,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",
  "zimmer": "data:image/webp;base64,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",
  "frame": "data:image/webp;base64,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",
  "cryo": "data:image/webp;base64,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",
  "elbow": "data:image/webp;base64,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",
  "back": "data:image/webp;base64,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"
};

  function encartAttelles() {
    const renderAttelle = ({key, name, shape, use, counter, source, url}) =>
      `<details class="fc-accordion fc-condition">
        <summary><span>${esc(name)}</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary>
        <div class="fc-detail">
          <div class="ortho-card">
            <figure><img src="${ORTHO_IMAGES[key]}" alt="${esc(name + ' : ' + shape)}" width="360" height="270" loading="lazy"></figure>
            <dl>
              <div><dt>La reconnaître</dt><dd>${esc(shape)}</dd></div>
              <div><dt>Quand l’utiliser</dt><dd>${esc(use)}</dd></div>
              <div><dt>À vérifier au comptoir</dt><dd>${esc(counter)}</dd></div>
            </dl>
          </div>
          <p class="fc-secondary">${esc(source)}${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Photos du fabricant</a>` : ""}</p>
        </div>
      </details>`;
    return `<section class="ortho-guide pec-reading" aria-label="Guide des attelles">
      <section class="ortho-first" aria-label="Décider au comptoir">
        <h2>Quel niveau de maintien ?</h2>
        <div class="pec-content">
          <ul class="pec-notes">
            <li class="pec-note"><strong>Soutien souple</strong> si le diagnostic est connu et l’articulation stable.</li>
            <li class="pec-note"><strong>Stabilisation ou mouvement guidé</strong> avec coques ou charnières, selon la lésion et le protocole.</li>
            <li class="pec-note"><strong>Immobilisation</strong> avec botte ou attelle d’extension si le protocole médical la prévoit.</li>
          </ul>
        </div>
        <p class="ortho-alert"><strong>Traumatisme récent :</strong> déformation, pied froid ou insensible, douleur osseuse nette, impossibilité de faire quatre pas après un traumatisme de cheville, genou bloqué ou gonflement rapide justifient une orientation médicale. Déformation importante ou pied froid et insensible : avis urgent.</p>
      </section>
      ${ORTHO_GUIDE.map(([title, rows]) => `<details class="fc-accordion fc-family">
        <summary><span>${esc(title)}</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary>
        <div class="fc-detail">${rows.map(renderAttelle).join("")}</div>
      </details>`).join("")}
      <details class="fc-accordion fc-family">
        <summary><span>Essayage et conseils de port</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary>
        <div class="fc-detail">
          <ol class="ortho-fit">
            <li>Vérifier la zone, le côté, le type de maintien, l’appui autorisé et les réglages prescrits.</li>
            <li>Mesurer avec le tableau du modèle, essayer et vérifier l’alignement, le confort et l’absence de point de pression.</li>
            <li>Faire remettre l’attelle par le patient devant toi. Vérifier qu’il sait régler les sangles et qu’il a compris quand la porter ou l’enlever.</li>
            <li>Indiquer qui recontacter et quand. Fourmillements, engourdissement, changement de couleur ou douleur croissante imposent un avis rapide.</li>
          </ol>
        </div>
      </details>
      <p class="ortho-refs">Dessins schématiques pour reconnaître les familles. Repères cliniques : <a href="https://www.has-sante.fr/upload/docs/application/pdf/2025-05/_reco475_entorse_cheville_diagdiff.pdf" target="_blank" rel="noopener noreferrer">HAS · cheville</a> et <a href="https://www.ameli.fr/assure/sante/themes/entorse-genou/traitement" target="_blank" rel="noopener noreferrer">Assurance Maladie · genou</a>.</p>
    </section>`;
  }

  const PEC_RECALL_ONYCH = [
  [
    "interrogatoire",
    "Reconnaissance et interrogatoire au comptoir",
    [
      "Le cours décrit un bord distal jaunâtre, épaissi et friable. L’atteinte peut progresser vers la base de l’ongle.",
      "Demander **depuis quand, combien d’ongles et lesquels**, à quel endroit l’atteinte a commencé et jusqu’où elle s’étend. Rechercher atteinte de la base, douleur, décollement, épaississement, bande pigmentée, rougeur ou écoulement.",
      "Rechercher **diabète, artériopathie, neuropathie**, traitements déjà essayés (produit, durée, application) et éventuel pied d’athlète. Un aspect dystrophique seul ne suffit pas à confirmer une mycose."
    ]
  ],
  [
    "orientation",
    "Critères d’orientation médicale",
    [
      "==Plus de deux ongles atteints, atteinte de la matrice, ongle décollé ou très épaissi, bande noire ou autre aspect inhabituel, surinfection ou échec du traitement.==",
      "==Orienter aussi en cas de diabète, artériopathie ou neuropathie.== Pour une atteinte limitée, vérifier aussi l’âge, le terrain et la notice avant de conseiller. Une bande noire doit être évaluée avant de présumer une mycose."
    ]
  ],
  [
    "traitements",
    "Traitements disponibles et place dans la prise en charge",
    [
      "**Cours** : vernis antifongique en première intention pour une atteinte limitée et sans atteinte matricielle chez l’adulte. Exemples : amorolfine **LOCERYL® 5 %** et ciclopirox **MYCONAIL® 80 mg/g**.",
      "**Après consultation** : bifonazole + urée (**AMYCOR ONYCHOSET®**) pour ramollir et retirer l’ongle atteint, ou **terbinafine orale** si indiquée. Les solutions filmogènes non médicamenteuses du diaporama ont une efficacité peu établie."
    ]
  ],
  [
    "amorolfine-mecanisme",
    "Amorolfine — mécanisme d’action",
    [
      "L’amorolfine est un antifongique topique de la famille des **morpholines**. Elle perturbe la **biosynthèse des stérols fongiques** : baisse de l’ergostérol et accumulation de stérols atypiques.",
      "La membrane du champignon est altérée. L’activité peut être fongistatique ou fongicide."
    ],
    "loceryl"
  ],
  [
    "amorolfine-dose",
    "Amorolfine — posologie et durée",
    [
      "**LOCERYL® 5 %** : ==1 à 2 applications par semaine== sur les ongles atteints. Poursuivre sans interruption jusqu’à la repousse saine et à la disparition des lésions. **RCP** : en général **6 mois aux mains et 9 mois aux pieds**.",
      "Ne pas appliquer automatiquement ce schéma à tous les vernis d’amorolfine : **LOCERYLPRO®** prévoit **1 application par semaine** dans son RCP. Le cours rappelle que la repousse totale d’un ongle du pied peut dépasser 12 mois."
    ],
    "loceryl"
  ],
  [
    "amorolfine-mode",
    "Amorolfine — modalités d’administration",
    [
      "1. Si du vernis est déjà présent, le retirer au dissolvant.\n2. Limer la partie atteinte et la surface de l’ongle sans toucher la peau.\n3. Nettoyer et dégraisser la tablette avec la lingette ou une compresse imbibée de dissolvant.\n4. Étaler le vernis sur **toute la tablette atteinte** avec l’applicateur.\n5. Laisser sécher. Nettoyer l’applicateur réutilisable après usage et entre deux ongles, sans l’essuyer sur le bord du flacon.",
      "==Ne jamais utiliser sur un ongle sain une lime qui a servi à un ongle atteint.== Le vernis est résistant à l’eau selon le cours. Porter des gants imperméables si manipulation de solvants."
    ],
    "loceryl"
  ],
  [
    "ciclopirox-mecanisme",
    "Ciclopirox — mécanisme d’action",
    [
      "Le ciclopirox est un antifongique de la famille des **hydroxypyridones**. Il chélate des cations, notamment le fer, et perturbe des enzymes métallodépendantes nécessaires à la cellule fongique.",
      "**MYCONAIL® contient du ciclopirox**. Le nom de la substance et les modalités d’application sont à vérifier pour chaque spécialité."
    ],
    "myconail"
  ],
  [
    "ciclopirox-dose",
    "Ciclopirox — posologie et durée",
    [
      "**MYCONAIL® 80 mg/g** : ==1 application par jour, de préférence le soir==, chez l’adulte. Poursuivre jusqu’à repousse saine : habituellement **6 mois aux mains, 9 à 12 mois aux pieds** selon le RCP.",
      "Le schéma concerne ce vernis hydrosoluble. Il ne doit pas être transposé aux autres vernis de ciclopirox."
    ],
    "myconail"
  ],
  [
    "ciclopirox-mode",
    "Ciclopirox — modalités d’administration",
    [
      "1. Laver et sécher soigneusement l’ongle.\n2. Appliquer une couche mince sur **tout l’ongle**, sur les **5 mm de peau autour** et sous le bord libre si possible.\n3. Laisser sécher **environ 30 secondes**.\n4. ==Garder l’ongle au sec pendant au moins 6 heures.== Reprendre ensuite l’hygiène habituelle.",
      "Le film hydrosoluble s’enlève à l’eau. Le cours ne demande ni dissolvant, ni limage pour enlever ce vernis. Couper régulièrement le bord libre."
    ],
    "myconail"
  ],
  [
    "amycor",
    "Bifonazole + urée — schéma après consultation",
    [
      "**AMYCOR ONYCHOSET®** : **1 application par jour** sous pansement occlusif. Après **24 h**, retirer le pansement, baigner l’ongle à l’eau chaude, retirer la partie ramollie, puis sécher et renouveler.",
      "**Cours** : généralement **1 à 3 semaines** jusqu’au retrait de la zone atteinte. Poursuivre ensuite avec la crème antifongique **sans urée** selon l’ordonnance. Le cours indique **4 à 8 semaines** pour cette phase."
    ]
  ],
  [
    "terbinafine",
    "Terbinafine orale — prescription et vigilance",
    [
      "Le cours indique **250 mg par jour chez l’adulte**, sur prescription, pour une durée qui dépend notamment de la localisation. Confirmer le diagnostic et vérifier la fonction hépatique et les traitements associés avec le prescripteur.",
      "Le CM insiste sur l’**hépatite**, les réactions cutanées graves (Stevens–Johnson, Lyell), les troubles du goût ou de l’odorat et les myalgies. **Ictère, urines foncées, éruption évolutive ou atteinte des muqueuses** : arrêter et demander rapidement un avis médical."
    ]
  ],
  [
    "conseils",
    "Conseils officinaux et suivi",
    [
      "Fixer un rythme d’application adapté au vernis. Expliquer que l’amélioration se juge sur la **repousse saine à partir de la base**. La zone abîmée déjà présente ne redevient pas saine du jour au lendemain.",
      "Vérifier la technique et l’observance si le patient ne voit pas d’amélioration. Orienter si extension, atteinte de la base, douleur, inflammation, changement pigmentaire ou échec malgré une utilisation correcte."
    ]
  ],
  [
    "recidives",
    "Prévention des récidives",
    [
      "Bien sécher les pieds, surtout entre les orteils. Changer les chaussettes régulièrement, privilégier le coton et les chaussures aérées. Prendre en charge la transpiration si nécessaire.",
      "Éviter de partager coupe-ongles, limes, serviettes et chaussures. Rechercher et traiter une mycose cutanée associée. Le cours cite une **poudre ou un spray antifongique pour les chaussures**, en respectant la destination et la notice du produit."
    ]
  ]
];
  const PEC_RECALL_DERMATO = {
  "Verrues": [
    [
      "reperage",
      "Reconnaître les différentes formes",
      "Les verrues sont des lésions hyperkératosiques bénignes transmissibles par contact direct ou indirect. La guérison spontanée est fréquente chez l’enfant.\n**Verrue plantaire isolée** : bien délimitée, douloureuse, avec de petits points noirs parfois saignants. **Verrues en mosaïque** : épaississements multiples généralement indolores.\n**Vulgaires** : dos des mains et des doigts. **Filiformes** : visage, cou. **Planes** : visage ou dos des mains."
    ]
  ],
  "Condylomes": [
    [
      "reperage",
      "Identifier la lésion et le risque de transmission",
      "**Verrues génitales dues aux HPV**. Il s’agit d’une infection sexuellement transmissible. ==Toute suspicion de condylomes nécessite une orientation médicale.=="
    ]
  ],
  "Molluscum contagiosum": [
    [
      "reperage",
      "Signes typiques et évolution",
      "**Papules en dôme, translucides ou rosées, ombiliquées au centre**, surtout entre 2 et 10 ans. Le cours rappelle que les paumes et les plantes sont épargnées.\nTransmission surtout par contact direct. Incubation de 2 à 6 semaines et guérison spontanée possible en quelques mois."
    ]
  ],
  "Herpès labial": [
    [
      "reperage",
      "Début, évolution et facteurs déclenchants",
      "Le bouton de fièvre est une récurrence du **HSV-1**. Brûlure ou picotements très localisés, puis macule rouge, vésicules et croûtes jaunâtres. Le cours indique une durée habituelle de **8 à 10 jours**.\nFacteurs favorisants : UV, fièvre, stress, fatigue, menstruations. Réévaluer la situation chez une personne immunodéprimée."
    ],
    [
      "aciclovir-creme-activir/dose",
      "Aciclovir ACTIVIR® — posologie et durée",
      "**ACTIVIR® 5 % crème : 5 applications par jour, au maximum 5 jours sans avis médical.** Espacer d’au moins 3 à 4 h, sans application nocturne. Commencer dès les picotements. Le cours souligne l’intérêt de commencer dans les 12 premières heures.",
      "activir"
    ],
    [
      "aciclovir-creme-activir/mode",
      "Aciclovir ACTIVIR® — modalités d’administration",
      "Se laver les mains avant et après. Appliquer uniquement sur la lésion de la lèvre, en débordant autour. **Éviter l’œil et les muqueuses** (dont l’intérieur de la bouche).\nSi flacon-pompe neuf, l’amorcer par au moins 3 à 4 pressions lentes et complètes.",
      "activir"
    ]
  ],
  "Varicelle": [
    [
      "reperage",
      "Agent, transmission et complication principale",
      "**VZV**. Transmission aérienne et par contact avec le liquide des vésicules.\nLa complication à repérer au comptoir est notamment la **surinfection bactérienne** des lésions. Si le diagnostic reste incertain, faire confirmer médicalement."
    ]
  ],
  "Zona": [
    [
      "reperage",
      "Reconnaître une éruption évocatrice",
      "**Réactivation du VZV.** Douleur précédant souvent l’éruption de **2 à 3 jours**. Macules et papules évoluent en vésicules, habituellement sur **un seul territoire nerveux, d’un seul côté**.\nUne personne non immunisée exposée au liquide des vésicules peut développer une **varicelle**."
    ],
    [
      "orientation",
      "Critères d’orientation médicale",
      "==Toute suspicion de zona justifie une consultation rapide. Le zona ophtalmique est une urgence.==\n**Œil rouge ou douloureux, larmoiement, vésicules palpébrales** : faire consulter immédiatement. Le cours insiste également sur la vigilance chez la personne âgée ou immunodéprimée.",
      "zona"
    ]
  ],
  "Poux": [
    [
      "reperage",
      "Confirmer l’infestation au comptoir",
      "Rechercher des **poux mobiles** et des **lentes fixées à la base du cheveu**. Les pellicules se détachent facilement. Le prurit est lié à une réaction à la salive du pou.\nTransmission surtout par contact direct. Les lentes éclosent après environ **7 jours** selon le cours."
    ]
  ],
  "Gale": [
    [
      "reperage",
      "Signes typiques, localisation et contagion",
      "**Prurit à recrudescence nocturne** et **sillons scabieux**. Des nodules ou vésicules perlées sont possibles. Rechercher les lésions aux espaces interdigitaux, poignets, coudes et bords des pieds. Les atteintes sont souvent bilatérales.\nTransmission surtout par contact direct. **Incubation 3 à 6 semaines**, avec contagiosité possible pendant cette période."
    ]
  ],
  "Tiques": [
    [
      "orientation",
      "Critères d’orientation médicale",
      "Après une piqûre simple sans symptôme, retirer rapidement la tique, désinfecter et surveiller.\n==Orienter si érythème migrant ou signes généraux après la piqûre.== Rechercher fièvre, céphalées, fatigue, adénopathies, douleurs articulaires ou musculaires."
    ],
    [
      "reperage",
      "Distinguer réaction locale et érythème migrant",
      "**Réaction inflammatoire locale** : dans les 24 h, régresse en quelques jours.\n**Érythème migrant** : plaque circulaire qui **s’étend progressivement**, au site de la piqûre, à partir de quelques jours et jusqu’à quelques semaines après. Sa disparition spontanée ne dispense pas d’une consultation."
    ]
  ],
  "Mycoses cutanées": [
    [
      "reperage",
      "Repérer les formes selon la localisation",
      "**Pied d’athlète** : intertrigo interdigito-plantaire. **Teigne** : cheveux et cuir chevelu. **Intertrigo** : grands ou petits plis. **Herpès circiné** : dermatophytie de peau glabre.\nLe cours décrit des plaques blanchâtres avec érythème et prurit, avec surinfection bactérienne possible. Le **pityriasis versicolor** peut donner une hypo- ou hyperpigmentation et nécessite une consultation dans le cours."
    ]
  ],
  "Mycoses génitales": [
    [
      "reperage",
      "Interrogatoire et tableau évocateur",
      "Préciser **localisation**, premier épisode ou récidive, **aspect et odeur des pertes**, fièvre ou douleurs pelviennes, grossesse, diabète, prise récente d’antibiotiques.\n**Irritation, prurit, pertes blanchâtres et parfois dysurie** évoquent le tableau du cours. Une vulvite est externe et une vaginite interne."
    ]
  ],
  "Impétigo": [
    [
      "reperage",
      "Reconnaître les lésions typiques",
      "**Infection cutanée superficielle très contagieuse**, surtout chez l’enfant de 2 à 5 ans. Principal germe : **Staphylococcus aureus**, plus rarement **Streptococcus pyogenes**.\nPetites pustules ou vésicules puis **croûtes jaunes**, parfois prurit. La forme bulleuse peut être douloureuse."
    ],
    [
      "orientation",
      "Critères d’orientation médicale",
      "==Forme grave : ecthyma, atteinte de plus de 2 % de la surface corporelle, plus de 6 sites lésionnels ou extension rapide.== L’ecthyma est la forme nécrotique creusante.\nChez le jeune enfant, le cours insiste sur la nécessité fréquente d’une **antibiothérapie locale sur prescription**.",
      "impetigo"
    ],
    [
      "conseils",
      "Conseils officinaux et éviction",
      "Nettoyer à **l’eau et au savon**, sécher avec une serviette dédiée, couvrir par un **pansement sec** si possible. Se laver les mains après contact, couper les ongles et éviter le grattage. Pas d’antiseptique local en plus de la toilette.\n**Collectivité** : si les lésions sont impossibles à couvrir, éviction jusqu’à **3 jours après le début du traitement**.",
      "impetigo"
    ]
  ],
  "Érysipèle / DHBNN": [
    [
      "orientation",
      "Critères d’orientation médicale",
      "==Orientation médicale systématique.== Évoquer une DHBNN devant un **placard inflammatoire associé à de la fièvre**. Rechercher une **porte d’entrée cutanée**, notamment une morsure, qui modifie l’antibiothérapie.\n**Extension rapide ou douleur intense** : signes de gravité."
    ]
  ],
  "Furoncle": [
    [
      "reperage",
      "Reconnaître la lésion et sa forme compliquée",
      "**Infection profonde et nécrosante du follicule pilo-sébacé**, due à **Staphylococcus aureus**. La lésion inflammatoire évolue en **5 à 10 jours** vers la nécrose folliculaire.\n**Anthrax staphylococcique** (regroupement de furoncles), lésions multiples, fièvre ou abcédation : forme compliquée, à orienter."
    ]
  ],
  "Panaris péri-unguéal": [
    [
      "reperage",
      "Reconnaître une infection péri-unguéale",
      "**Gonflement aigu et douloureux autour de l’ongle**, parfois purulent, souvent après une blessure ou une piqûre. Le cours cite surtout **Staphylococcus aureus**.\nRechercher un **abcès**, qui impose l’orientation. Un ongle incarné correspond à la pénétration du bord de l’ongle dans la peau et peut se compliquer d’infection."
    ]
  ],
  "Acné": [
    [
      "reperage",
      "Distinguer lésions rétentionnelles et inflammatoires",
      "Hyperséborrhée et obstruction du follicule : **comédon ouvert** (point noir), **comédon fermé** (microkyste, point blanc).\nInflammation : **papule** rouge sans pus, **pustule** à tête blanche, **nodule** profond à risque cicatriciel."
    ]
  ],
  "Rosacée": [
    [
      "reperage",
      "Reconnaître les signes du visage",
      "**Bouffées vasomotrices** déclenchées notamment par le froid, les variations de température, l’alcool ou les émotions. Puis rougeur plus persistante et **télangiectasies**, parfois papules et pustules. Observer la rougeur et les petits vaisseaux pour distinguer ce tableau de l’acné."
    ]
  ],
  "Psoriasis": [
    [
      "reperage",
      "Reconnaître les plaques et leurs localisations",
      "Dermatose inflammatoire chronique par poussées. **Plaques rouges bien délimitées**, souvent arrondies et légèrement surélevées, à **squames épaisses, sèches et blanchâtres**.\nCoudes, genoux, mains, pieds, avant-bras, face antérieure des jambes. Le **cuir chevelu** peut être la seule localisation."
    ]
  ],
  "Dermatite séborrhéique": [
    [
      "reperage",
      "Reconnaître les lésions et terrains",
      "**Rougeurs et squames des zones séborrhéiques**, surtout visage et cuir chevelu, parfois prurigineuses. Dermatose chronique par poussées associée à **Malassezia**, aggravation possible par le stress. Le cours rapproche les croûtes de lait du nourrisson de ce tableau."
    ]
  ],
  "Urticaire": [
    [
      "orientation",
      "Critères d’orientation médicale",
      "==Gonflement des lèvres, de la langue ou des paupières, gêne respiratoire ou à la déglutition, malaise : appeler le 15 ou le 112.==\nOrienter aussi si fièvre, articulations gonflées et douloureuses, symptômes digestifs associés, enfant de moins de 6 ans, récidive ou persistance après conseil.\nFace à un angio-œdème sous **IEC**, **ARA2**, **racécadotril** ou **gliptine**, évoquer le mécanisme **bradykinique**, insensible aux anti-H1.",
      "urticaire"
    ]
  ]
};
  const PEC_RECALL_SOURCES = {
    zona: ["Assurance Maladie · Zona", "https://www.ameli.fr/assure/sante/themes/zona/bons-reflexes-cas-faut-consulter"],
    impetigo: ["HAS · Impétigo", "https://www.has-sante.fr/jcms/p_3282449/fr/"],
    urticaire: ["Assurance Maladie · Urticaire", "https://www.ameli.fr/assure/sante/themes/urticaire/que-faire-cas-faut-consulter"],
    activir: ["RCP ACTIVIR®", "https://base-donnees-publique.medicaments.gouv.fr/medicament/68933636/extrait"],
    loceryl: ["RCP LOCERYL®", "https://base-donnees-publique.medicaments.gouv.fr/medicament/66895425/extrait"],
    myconail: ["RCP MYCONAIL®", "https://base-donnees-publique.medicaments.gouv.fr/medicament/62628179/extrait"],
  };
  const PEC_GRADES = ["Oublié", "Difficile", "Correct", "Parfait"];
  const PEC_MINUTE = 60000, PEC_DAY = 1440 * PEC_MINUTE;
  const pecKey = value => norm(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const pecCard = (id, title, answer, source) => ({ id, title, answer, source });

  function pecIntervals(previous) {
    const days = Math.max(0, Math.min(365, Number(previous?.days) || 0));
    const hard = Math.min(363, Math.max(1, Math.round(days * 1.2)));
    const good = Math.min(364, Math.max(3, hard + 1, Math.round(days * 2)));
    const easy = Math.min(365, Math.max(7, good + 1, Math.round(days * 3)));
    return [10 * PEC_MINUTE, hard * PEC_DAY, good * PEC_DAY, easy * PEC_DAY];
  }
  function pecSchedule(previous, grade, now) {
    const interval = pecIntervals(previous)[grade];
    return { due: now + interval, days: interval / PEC_DAY, grade, updated: now,
      reviews: (Math.max(0, Number(previous?.reviews) || 0)) + 1 };
  }
  function pecTimeLabel(interval) {
    if (interval < PEC_DAY) return "Dans " + Math.max(1, Math.ceil(interval / PEC_MINUTE)) + " min";
    const days = Math.ceil(interval / PEC_DAY);
    return days === 1 ? "Demain" : "Dans " + days + " jours";
  }
  const pecDueDate = time => new Intl.DateTimeFormat("fr-FR", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(time);

  let pecCatalog;
  function pecGroupsFor(id) {
    const fiche = D.COURS_COMPTOIR[id];
    if (fiche) return fiche.sections.map(section => {
      const chapitre = section.title.split(" · ")[0], cle = id + "/" + pecKey(chapitre);
      const cards = [pecCard(cle + "/conduite", "Que demandes-tu et que conseilles-tu ?", () => ulf(section.items))];
      if (section.produits?.length) cards.push(pecCard(cle + "/produits", "Quels produits proposer ou expliquer, et comment ?", () => encartProduits(section.produits)));
      return { title: chapitre, topics: [{ title: "Restituer avant de relire", cards }] };
    });

    if (id === "dermato") {
      return PEC_GROUPES.map(group => ({ title: group.titre, topics: group.cles.flatMap(name => {
        const part = PEC_DERMATO.find(item => item.titre.split(" · p.")[0] === name);
        if (!part) return [];
        const prefix = "dermato/" + pecKey(name);
        const standard = name === "Onychomycoses"
          ? PEC_RECALL_ONYCH.map(([key, title, notes, source]) => pecCard(prefix + "/" + key, title,
              () => notes.map(renderPecPoints).join(""), source))
          : [
              pecCard(prefix + "/orientation", "Critères d’orientation médicale", () => renderPecPoints(part.orientation)),
              pecCard(prefix + "/traitements", "Traitements et précautions", () => renderPecPoints(part.traitement)),
              ...(PEC_PROTOCOLS[name] || []).flatMap(([product, dose, mode]) => {
                const key = prefix + "/" + pecKey(product);
                return [
                  pecCard(key + "/dose", product + " — posologie ou fréquence", () => renderPecPoints(dose)),
                  pecCard(key + "/mode", product + " — utilisation", () => renderPecPoints(mode)),
                ];
              }),
              pecCard(prefix + "/conseils", "Conseils officinaux", () => renderPecPoints(part.conseils)),
            ];
        const additions = PEC_RECALL_DERMATO[name] || [];
        const revised = new Map(additions.map(([key, title, notes, source]) => {
          const id = prefix + "/" + key;
          return [id, pecCard(id, title, () => renderPecPoints(notes), source)];
        }));
        const cards = standard.map(card => revised.get(card.id) || card);
        cards.splice(1, 0, ...[...revised.values()].filter(card => !standard.some(item => item.id === card.id)));
        return [{ title: name, cards }];
      }) }));
    }
    if (id === "attelles") {
      return ORTHO_GUIDE.map(([title, rows]) => ({ title, topics: rows.map(({key,name,shape,use,counter}) => ({
        title: name, cards: [
          pecCard("attelles/" + key + "/indication", "Indications et points à vérifier", () => renderPecPoints(use) + renderPecPoints(counter)),
          pecCard("attelles/" + key + "/reconnaissance", "Reconnaître le dispositif", () =>
            '<img class="pec-recall-ortho" src="' + ORTHO_IMAGES[key] + '" alt="' + esc(name) + '">' + renderPecPoints(shape)),
        ],
      })) }));
    }
    const groups = id === "voyage" ? VOYAGE_DETAIL : COURS_PEC[id];
    if (!groups) {
      const course = FICHES_COURS.find(item => item.id === id);
      return (course?.sections || []).map((section, index) => ({
        title: section.title, topics: [{
          title: section.title,
          cards: [pecCard(id + "/chapitre/" + index, "Quels points dois-tu savoir expliquer ?", () => ulf(section.items))],
        }],
      }));
    }
    return groups.map(([title, items]) => ({ title, topics: items.map(([topic, main, detail, source]) => {
      const notes = id === "voyage" ? [main, detail] : main;
      const panels = PEC_MEDICATION_PANELS[topic];
      let units;
      if (panels) {
        units = panels.map(([name, heading, content]) => [
          [name, heading].filter(Boolean).join(" — "),
          [typeof content === "number" ? notes[content] : content],
        ]);
      } else {
        units = [[topic, notes]];
      }
      return { title: topic, cards: units.map(([heading, paragraphs]) => {
        const reference = id === "voyage" && VOYAGE_SOURCES[source];
        return pecCard([id, title, topic, heading].map(pecKey).join("/"), heading, () =>
          paragraphs.map(renderPecPoints).join("") +
          (reference ? '<p class="fc-secondary"><a href="' + esc(reference[1]) + '" rel="noopener noreferrer" target="_blank">' + esc(reference[0]) + '</a></p>' : ""));
      }) };
    }) }));
  }

  function pecRecallCatalog() {
    if (pecCatalog) return pecCatalog;
    const groups = new Map(), cards = new Map();
    for (const fiche of FICHES_COURS) {
      const content = pecGroupsFor(fiche.id);
      if (!content.length) continue;
      groups.set(fiche.id, content);
      for (const group of content) for (const topic of group.topics) for (const card of topic.cards) {
        cards.set(card.id, { ...card, path: [fiche.title, group.title, topic.title] });
      }
    }
    pecCatalog = { groups, cards };
    return pecCatalog;
  }

  function pecDueCards(now = Date.now()) {
    const { cards } = pecRecallCatalog();
    return Object.entries(store.pecRecall || {})
      .filter(([id, state]) => cards.has(id) && Number.isFinite(state?.due) && state.due <= now)
      .sort((a, b) => (a[1].grade ?? 4) - (b[1].grade ?? 4) || a[1].due - b[1].due)
      .map(([id]) => cards.get(id));
  }

  function pecToolbar() {
    const due = pecDueCards().length;
    const selected = S.pecMode === "jour" ? "jour" : S.pecMode;
    return '<div class="pec-recall-modes" role="group" aria-label="Mode de lecture">' +
      [["cours","Cours"],["actif","Restitution active"],["jour","Révisions du jour"]].map(([mode, label]) =>
        '<button type="button" data-a="pec-mode" data-mode="' + mode + '" aria-pressed="' + (selected === mode) +
        '">' + label + (mode === "jour" ? ' <span data-pec-count>' + due + '</span>' : '') + '</button>').join("") + '</div>';
  }

  function pecRecallAnswer(card) {
    const source = PEC_RECALL_SOURCES[card.source];
    return card.answer() + (source ?
      '<p class="fc-secondary"><a href="' + esc(source[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(source[0]) + '</a></p>' : "");
  }

  function pecRenderCard(card, daily = false) {
    const previous = store.pecRecall?.[card.id];
    const id = esc(card.id);
    const intervals = pecIntervals(previous);
    const options = pecRecallOptions(id, intervals);
    return '<details class="fc-accordion pec-recall-card" data-pec-card="' + id + '">' +
      '<summary><span>' + (daily
        ? '<small class="pec-recall-path">' + esc(card.path.join(" › ")) + '</small>'
        : '') + '<span>' + esc(card.title) + '</span></span><span class="fc-chevron" aria-hidden="true">⌄</span></summary>' +
      '<div class="fc-detail pec-content">' + pecRecallAnswer(card) +
      '<div class="pec-recall-evaluation"><p>Comment était ta restitution ?</p>' +
      '<div class="pec-recall-grades">' + options + '</div>' +
      '<p class="pec-recall-feedback" role="status">' + (Number.isFinite(previous?.due) ? 'Échéance : ' + esc(pecDueDate(previous.due)) : '') +
      '</p></div></div></details>';
  }

  function pecRecallOptions(id, intervals) {
    return PEC_GRADES.map((label, grade) =>
      '<button type="button" data-a="pec-grade" data-id="' + id + '" data-grade="' + grade + '">' +
      '<strong>' + label + '</strong><small>' + pecTimeLabel(intervals[grade]) + '</small></button>').join("");
  }

  function pecRecallTree(fiche) {
    const groups = pecRecallCatalog().groups.get(fiche.id);
    if (!groups) return "";
    return '<section class="pec-reading pec-recall-tree" aria-label="Restitution active"><p class="muted">Récite à voix haute ou mentalement, puis ouvre le corrigé.</p>' +
      groups.map(group => '<details class="fc-accordion fc-family"><summary><span>' + esc(group.title) +
        '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
        group.topics.map(topic => topic.cards.length === 1 && topic.cards[0].title === topic.title
          ? pecRenderCard(topic.cards[0])
          : '<details class="fc-accordion fc-condition"><summary><span>' + esc(topic.title) +
            '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
             topic.cards.map(card => pecRenderCard(card)).join("") + '</div></details>').join("") +
        '</div></details>').join("") + '</section>';
  }

  function pecRecallDaily() {
    const due = pecDueCards();
    pecDisplayed = due.map(card => card.id).join("|");
    return '<header><h1>Révisions du jour</h1></header>' + pecToolbar() +
      '<p class="muted" data-pec-queue-message role="status">' + (due.length ? due.length + ' à revoir' :
        'Aucune réponse à revoir pour l’instant. Évalue une sous-partie en restitution active pour démarrer son suivi.') +
      '</p><section class="pec-reading pec-recall-tree" aria-label="Réponses à revoir">' +
      due.map(card => pecRenderCard(card, true)).join("") + '</section>';
  }

  function pecRecallGrade(data, button) {
    const grade = Number(data.grade);
    const card = pecRecallCatalog().cards.get(data.id);
    const detail = button.closest("details[data-pec-card]");
    if (!card || !detail?.open || !Number.isInteger(grade) || grade < 0 || grade > 3 || button.disabled) return;
    const now = Date.now();
    const latest = pecSchedule(store.pecRecall?.[card.id], grade, now);
    store.pecRecall = { ...store.pecRecall, [card.id]: latest };
    marquerJour(); save();
    const status = detail.querySelector(".pec-recall-feedback");
    status.textContent = stockageOk || etatNuage === "ok"
      ? PEC_GRADES[grade] + " · prochaine révision " + pecDueDate(latest.due)
      : "Progression en mémoire seulement. Exporte une sauvegarde dans Progrès.";
    detail.querySelectorAll(".pec-recall-grades button").forEach(option => {
      option.disabled = true;
      if (option === button) option.setAttribute("aria-pressed", "true");
    });
    pecRefreshQueue();
  }

  let pecDisplayed = "";
  function pecRefreshQueue() {
    if (S.tab !== "fiches") return;
    const due = pecDueCards();
    app.querySelectorAll("[data-pec-count]").forEach(count => { count.textContent = due.length; });
    if (S.pecMode !== "jour") return;
    const message = app.querySelector("[data-pec-queue-message]");
    if (message) message.textContent = due.length ? due.length + " à revoir" : "Aucune réponse à revoir pour l’instant.";
    const key = due.map(card => card.id).join("|");
    if (key !== pecDisplayed && !app.querySelector("details[data-pec-card][open]")) render();
  }

  function encartProduits(ids, titre = "Produits et modes d’emploi") {
    if (!ids?.length) return "";
    return `<section class="stack produits-conseil"><h2>${esc(titre)}</h2>
      ${ids.map(id => {
        const p = D.PRODUITS_COMPTOIR[id];
        return `<article class="card produit-conseil">
          ${p.image ? `<img src="${esc(p.image)}" width="100" height="100" loading="lazy" alt="Boîte de ${esc(p.nom)}">` : ""}
          <div class="stack"><h3>${esc(p.nom)}</h3><p class="small">${esc(p.type)}</p>
          <p>${esc(p.usage)}</p><p><strong>Mode d’emploi</strong> · ${esc(p.posologie)}</p>
          <p class="small">${sources([p.source])}</p></div></article>`;
      }).join("")}</section>`;
  }

  function examensDuCours(id) {
    const ordos = {
      anemies: ["o13"],
      bipolaire: ["o34"],
      commentaire: ["o13", "o14", "o19", "o51", "o52", "o53", "o54", "o55"],
    };
    const linked = new Set([...(D.CAS_COURS[id] || []), ...(ordos[id] || [])]);
    return ENTRAINEMENT.groupes.ed.flatMap(([, ids]) => ids.filter(subjectId => linked.has(subjectId)));
  }

  function entrainementsCours(fiche) {
    const ids = D.CAS_COURS[fiche.id];
    const exams = examensDuCours(fiche.id);
    return `<section class="card stack" id="f-exercices"><h2>S’entraîner après le cours</h2>
      <button class="btn primary block" data-a="cours-examens" data-id="${fiche.id}">${exams.length ? "Simuler un sujet de ce cours" : "Ouvrir Examens"}</button>
      ${ids?.length ? `<button class="btn ghost block" data-a="cas-par-cours" data-id="${fiche.id}">Choisir un cas de ce cours</button>` : ""}</section>`;
  }

  function vFichesCours() {
    if (S.pecMode === "jour") return pecRecallDaily();
    const f = S.ficheCours ? FICHES_COURS.find(x => x.id === S.ficheCours) : null;
    const canRecall = f && pecRecallCatalog().groups.has(f.id);
    if (canRecall && S.pecMode === "actif") return `<header class="fc-sticky">
      <button class="back" data-a="fiche-retour">${ic("retour")} Toutes les fiches</button>
      <h1>${esc(f.title)}</h1><p class="muted">${esc(f.source)}</p></header>
      ${pecToolbar()}${pecRecallTree(f)}`;
    if (f) return `<div class="fc-sticky"><button class="back" data-a="fiche-retour">${ic("retour")} Toutes les fiches</button><p class="fc-eyebrow">FICHE DE RÉVISION · PH5</p><h1>${esc(f.title)}</h1><p class="muted">${esc(f.source)}</p></div>
      ${canRecall ? pecToolbar() : ""}
      <div class="wrap"><button class="chip" data-a="saut" data-s="chapitres">Chapitres</button>
        <button class="chip" data-a="saut" data-s="exercices">Exercices</button></div>
      ${f.priority ? `<section class="fc-focus${COURS_PEC[f.id] ? " fc-focus-pec" : ""}"><strong>À retenir en priorité</strong><p>${fmt(f.priority)}</p></section>` : ""}
      ${f.exam ? `<section class="fc-exam"><strong>Annales / ED</strong><p>${fmt(f.exam)}</p></section>` : ""}
      ${f.id === "sport" ? `<button class="card tap fc-entry" data-a="fiche-ouvrir" data-id="attelles"><span><strong>Attelles et orthèses au comptoir</strong><small>Guide illustré</small></span>${ic("chevron")}</button>` : ""}
      <div id="f-chapitres" class="stack">
        ${D.COURS_COMPTOIR[f.id] ? f.sections.map(section => `<section class="card stack">
          <h2>${esc(section.title)}</h2>${ulf(section.items)}${encartProduits(section.produits)}</section>`).join("")
          : `${f.sections.length ? `<details class="fc-accordion fc-family"><summary><span>Synthèse par chapitre</span><span class="fc-chevron">⌄</span></summary>
            <div class="fc-detail stack">${f.sections.map(section => `<section><h3>${esc(section.title)}</h3>${ulf(section.items)}</section>`).join("")}</div></details>` : ""}
            ${f.id === "attelles" ? encartAttelles() : f.id === "dermato" ? encartCoursPEC(f.id) + `<section class="fc-pec pec-reading" aria-label="Pathologies dermatologiques">${encartPEC()}</section>` : f.id === "voyage" ? encartVoyage() : COURS_PEC[f.id] ? encartCoursPEC(f.id) : encartDisp(f)}`}
      </div>
      ${f.informative ? `<section class="fc-info"><strong>À titre informatif — ne pas apprendre les détails signalés</strong><p>${fmt(f.informative)}</p></section>` : ""}
      ${encartProduits(PRODUITS_COURS[f.id])}
      ${entrainementsCours(f)}
      ${f.references?.length ? `<p class="muted fc-source">${sources(f.references)}</p>` : ""}
      <p class="muted fc-source">Sources : ${esc(f.source)}.${COURS_PEC[f.id] || f.id === "voyage" || f.id === "attelles" ? "" : " Synthèse pédagogique ciblée : consulter les supports pour les détails de situations non couverts. Les ED non corrigés ne sont pas traités comme des corrigés."}</p>`;
    const q = norm(S.ficheRecherche || "");
    const liste = FICHES_COURS.filter(x => norm(x.title + " " + x.source + " " + x.sections.map(y => y.title).join(" ")).includes(q));
    return `<header><p class="fc-eyebrow">BIBLIOTHÈQUE PH5</p><h1>Fiches de cours</h1><p class="muted">L'essentiel par thème, avec les priorités des ED et des annales. Les mentions « à titre informatif » sont distinguées des notions à apprendre.</p></header>
      ${pecToolbar()}
      <div class="fc-search"><input type="search" id="fc-recherche" data-i="fiche-q" placeholder="Rechercher un thème…" value="${esc(S.ficheRecherche || "")}" aria-label="Rechercher une fiche"></div>
      <div id="fc-liste" class="stack">${liste.length ? liste.map(x => `<button class="card tap fc-entry" data-a="fiche-ouvrir" data-id="${x.id}"><span><strong>${esc(x.title)}</strong><small>${esc(x.source)}</small></span>${ic("chevron")}</button>`).join("") : '<p class="muted">Aucune fiche trouvée.</p>'}</div>
      <p class="muted fc-source">${FICHES_COURS.length} thèmes. Les synthèses distinguent les données des supports et les thèmes réellement vus aux annales.</p>`;
  }
  const TABS = ["accueil", "ordonnances", "cas", "cartes", "medicaments", "fiches", "examens"];
  const TAB_LABEL = { accueil: "Accueil", ordonnances: "Ordonnances", cas: "Cas", cartes: "Cartes", medicaments: "Médicaments", fiches: "Fiches", examens: "Examens" };
  const S = { pecMode: "cours", ficheCours: null, ficheRecherche: "", tab: "accueil", ordo: null, cas: null, cls: null, hl: null, refl: day() % D.REFLEXES.length, rev: null, filtre: { niveau: 0 }, q: "", outil: null, ordoVue: "ordos", cr: null, dose: null,
    epreuve: { mode: "annales", liste: false, choix: null, copie: null, nouveau: null, confirme: false, annulation: null },
    cartes: { q: "", etat: "toutes", tri: "echeance", drug: null, ouvert: null, edit: null, ids: [], suppr: false } };

  /* ---------- Cartes : celles de l'application, ses modifications, ses propres cartes ---------- */
  const pointsVersTexte = (pts) => (pts || []).map(([l, t]) => (l ? l + " : " + t : t)).join("\n");
  const texteVersPoints = (txt) => String(txt || "").split("\n").map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf(" : "); return i > 0 && i <= 40 ? [x.slice(0, i), x.slice(i + 3)] : ["", x]; });
  const toutesCartes = () => D.CARDS.map((c) => (store.edits[c.id] ? Object.assign({}, c, store.edits[c.id], { modifiee: true }) : c)).concat(store.custom.map((c) => Object.assign({ perso: true }, c)));
  const cartesActives = () => toutesCartes().filter((c) => !store.susp[c.id]);
  const DV = () => Object.assign({}, D, { CARDS: cartesActives() });
  const verso = (c) => `<p class="cle">${fmt(c.cle)}</p>${(c.points || []).length ? `<dl class="pts">${c.points.map(([l, t]) => `<div>${l ? `<dt>${esc(l)}</dt>` : ""}<dd>${fmt(t)}</dd></div>`).join("")}</dl>` : ""}`;
  function exempleOrdo(c) {
    if (c.miniOrdo) return "";
    for (const ordonnance of D.ORDOS) {
      for (const probleme of ordonnance.problemes) {
        if (probleme.notion !== c.notion || probleme.statut !== "verifie" ||
            !probleme.conduite || !probleme.lignes.length || probleme.lignes.length > 3) continue;
        const lignes = ordonnance.lignes.filter(ligne => probleme.lignes.includes(ligne.id));
        if (lignes.length !== probleme.lignes.length || (c.drug && !lignes.some(ligne => ligne.drug === c.drug))) continue;
        const extrait = lignes.map(ligne => [ligne.libelle, ligne.poso, ligne.duree].filter(Boolean).join(" · "));
        return `<section class="stack"><h3>Exemple d’ordonnance</h3>${ulf(extrait)}
          <p><strong>À repérer</strong> · ${fmt(probleme.titre)}</p>
          <p><strong>Au comptoir</strong> · ${fmt(probleme.conduite)}</p>
          ${probleme.sources?.length ? `<p class="small">${sources(probleme.sources)}</p>` : ""}</section>`;
      }
    }
    return "";
  }

  const dernier = (kind, id) => { const a = store.attempts.filter((x) => x.kind === kind && x.id === id); return a.length ? a[a.length - 1] : null; };
  const faitAujourdhui = (kind) => store.attempts.some((x) => x.kind === kind && x.day === day());
  const choisir = (kind, liste) => liste.slice().sort((a, b) => {
    const x = dernier(kind, a.id), y = dernier(kind, b.id);
    return (x ? 1 + x.score / x.max : 0) - (y ? 1 + y.score / y.max : 0);
  })[0];

  /* ---------- Fiche médicament (zones fixes) ---------- */
  const fiche = (id) => {
    const m = D.DRUGS[id];
    const ul = (a) => (a.length ? `<ul>${a.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul>` : `<p class="small">Rien à signaler ici.</p>`);
    return `<div class="fiche">
      <div class="z poso"><h3>Posologie usuelle</h3>${ul(m.poso)}</div>
      <div class="z alertes"><h3>Alertes</h3>${ul(m.alertes)}</div>
      <div class="z conseils"><h3>Conseils au comptoir</h3>${ul(m.conseils)}</div>
    </div>
    ${m.complementDermato ? `<div class="rflx"><h3 class="rtit">Priorité examen — CM4 Petit</h3><p>${fmt(m.complementDermato)}</p></div>` : ""}
    <p class="small">${statut(m.statut)} ${esc(m.note)}</p>
    ${m.sources.length ? `<p class="small">${sources(m.sources)}</p>` : ""}`;
  };
  const rappels = (ids) => !ids.length ? "" : `<section class="stack"><h2>Rappels comptoir</h2>
    ${ids.map((id) => `<details class="rappel"><summary><span class="tile" style="width:30px;height:30px;border-radius:8px">${ic("medicaments")}</span><span class="grow">${esc(D.DRUGS[id].dci)}</span>${statut(D.DRUGS[id].statut)}</summary><div class="in stack">${fiche(id)}<button class="btn ghost" data-a="med-open" data-id="${id}">Ouvrir la fiche du médicament</button></div></details>`).join("")}
  </section>`;
  const rappelCours = (id) => { const r = D.RAPPELS[id]; return `<article class="card stack cours"><h3>Pour faire le lien</h3><h2>${esc(r.titre)}</h2><p class="muted">${esc(r.intro)}</p><div class="tablew"><table><thead><tr>${r.colonnes.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${r.lignes.map((l) => `<tr>${l.map((c) => `<td>${fmt(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="reflexe">${esc(r.reflexe)}</p><p class="small">${statut(r.statut)} ${esc(r.note)}<br>${sources(r.sources)}</p></article>`; };
  const GA = { ci: "Contre-indiqué", asdec: "Déconseillé", pe: "Avec précaution", ok: "Possible" };
  const ulf = (a) => `<ul>${a.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul>`;
  const dlf = (a) => `<dl class="pts">${a.map(([l, t]) => `<div><dt>${fmt(l)}</dt><dd>${fmt(t)}</dd></div>`).join("")}</dl>`;
  function ficheComplete(id, k) {
    const m = D.DRUGS[id], c = m.complet, g = c.grossesse;
    const secs = [
      ["identite", "Identité", dlf(c.identite)],
      ["mecanisme", "Mécanisme", chaine(c.mecanisme)],
      ["indications", "Indications", ulf(c.indications)],
      ["posologies", "Posologies", dlf(c.posologies) + (c.plafonds.length ? `<h3>Plafonds imposés par une association</h3>${dlf(c.plafonds)}` : "") + `<h3>Mode d'administration</h3>${ulf(c.administration)}`],
      ["ci", "Contre-indications", ulf(c.ci)],
      ["interactions", "Interactions", `<div class="stack">${c.interactions.map(([n, avec, quoi]) => `<div class="inter bord-${n}">${grav(n)}<p><strong>${esc(avec)}</strong></p><p class="muted">${fmt(quoi)}</p></div>`).join("")}</div><p class="small">Niveaux indicatifs, déduits du RCP. À vérifier avant de s'y fier.</p>`],
      ["grossesse", "Grossesse et allaitement", `<div class="gas"><div class="ga"><h3>Grossesse</h3><span class="grav ${g.g}">${forme(g.g)}${GA[g.g]}</span><p>${fmt(g.gTexte)}</p></div><div class="ga"><h3>Allaitement</h3><span class="grav ${g.a}">${forme(g.a)}${GA[g.a]}</span><p>${fmt(g.aTexte)}</p></div></div><p class="small">Fertilité : ${esc(g.f)} Pour aller plus loin : <a href="https://www.lecrat.fr" target="_blank" rel="noopener">CRAT</a> (non consulté pour cette fiche).</p>`],
      ["ei", "Effets indésirables", `<h3>Fréquents</h3>${ulf(c.ei.frequents)}<h3>Plus rares</h3>${ulf(c.ei.rares)}<h3>Graves</h3><div class="graves">${ulf(c.ei.graves)}</div>${c.ei.classe ? `<p class="muted">${fmt(c.ei.classe)}</p>` : ""}`],
      ["surveillance", "Surveillance", ulf(c.surveillance)],
      ["cinetique", "Cinétique", ulf(c.cinetique)]
    ];
    return `<div class="wrap sommaire">${secs.map(([s, t]) => `<button class="chip" data-a="saut" data-s="${s}">${t}</button>`).join("")}</div>
    <section class="stack"><h3>L'essentiel au comptoir${k ? " : " + esc(m.dci) : ""}</h3>${fiche(id)}</section>
    ${secs.map(([s, t, corps]) => `<section class="fsec ${s}" id="f-${s}"><h2>${t}</h2>${corps}</section>`).join("")}
    ${(m.rappels || []).map(rappelCours).join("")}`;
  }

  /* ---------- Accueil ---------- */
  function programme() {
    const o = choisir("ordo", D.ORDOS), c = choisir("cas", D.CAS);
    return { items: [
      { a: "ordo-open", id: o.id, icone: "ordonnances", titre: `Ordonnance : ${o.titre}`, sous: `Niveau ${o.niveau} · ${o.resume}`, fait: faitAujourdhui("ordo") },
      { a: "cas-open", id: c.id, icone: "cas", titre: `Cas : ${c.titre}`, sous: `Niveau ${c.niveau} · ${c.type}`, fait: faitAujourdhui("cas") }
    ] };
  }

  function fileSeanceDuJour() {
    const d = day();
    const reponses = new Map();
    for (const review of store.reviews) {
      if (review.day !== d) continue;
      const vues = reponses.get(review.id) || [];
      vues.push(review.g);
      reponses.set(review.id, vues);
    }
    const { due, nouvelles } = C.stats(store, DV(), d);
    const pec = pecDueCards().map(card => "pec:" + card.id);
    const attente = new Set(ENTRAINEMENT.reprises(store, DV()).map(item => item.notion));
    const ordre = (a, b) => Number(attente.has(b.notion)) - Number(attente.has(a.notion));
    const aRetester = due.filter(carte => reponses.get(carte.id)?.length === 1 && reponses.get(carte.id)[0] === 1);
    const echeances = due.filter(carte => !reponses.has(carte.id)).sort(ordre);
    const priorites = echeances.filter(carte => attente.has(carte.notion));
    const ordinaires = echeances.filter(carte => !attente.has(carte.notion));
    const nouvellesTriees = nouvelles.slice().sort(ordre);
    const medi = ordinaires.filter(carte => !carte.miniOrdo).map(carte => carte.id);
    const ordos = ordinaires.filter(carte => carte.miniOrdo).map(carte => carte.id);
    const lanes = [ordos, medi, pec];
    const file = priorites.map(carte => carte.id).slice(0, 8);
    while (file.length < 8 && lanes.some(lane => lane.length)) {
      for (let i = 0; i < lanes.length && file.length < 8; i++) {
        const lane = lanes[(d + i) % lanes.length];
        if (lane.length) file.push(lane.shift());
      }
    }
    file.push(...aRetester.map(carte => carte.id).slice(0, 8 - file.length));
    const dejaVues = Object.values(store.cards).filter(carte => carte.first === d).length;
    const quota = Math.min(8 - file.length, Math.max(0, 8 - dejaVues));
    if (quota > 0) {
      const axes = [nouvellesTriees.filter(carte => carte.miniOrdo), nouvellesTriees.filter(carte => !carte.miniOrdo)];
      const notions = new Set();
      const choisies = [];
      while (choisies.length < quota && axes.some(axe => axe.length)) {
        for (const axe of axes) {
          if (!axe.length || choisies.length >= quota) continue;
          const index = Math.max(0, axe.findIndex(carte => !notions.has(carte.notion)));
          const [carte] = axe.splice(index, 1);
          notions.add(carte.notion);
          choisies.push(carte.id);
        }
      }
      file.push(...choisies);
    }
    return file;
  }

  function vAccueil() {
    const { items } = programme();
    const reprises = reprisesCiblees();
    const count = fileSeanceDuJour().length;
    const r = D.REFLEXES[S.refl], fiche = r && FI[r.fiche];
    const reflexe = fiche ? `<article class="rflx home-reflex"><h1>Réflexe au comptoir</h1>
      <h2 class="rtit">${esc(fiche.nom)}</h2><p>${fmt(r.t)}</p>
      <div class="wrap"><button class="chip" data-a="cls-open" data-id="${r.fiche}">Voir la fiche</button>
      <button class="chip" data-a="refl-autre">Un autre réflexe</button></div></article>` : "";
    const jour = day();
    const prochaine = examensTries().find(e => Math.floor(Date.parse(e.date) / 86400000) >= jour);
    const jse = joursSansExport();
    const rappelExport = jse >= 7 ? `<button class="bandeau tap" data-a="sv-exporter" style="text-align:left;width:100%">${dernierExport() ? "Dernière sauvegarde exportée il y a " + jse + " jours." : "Aucune sauvegarde exportée pour l'instant."} Touchez ici pour l'exporter dans Fichiers ou iCloud.</button>` : "";
    return `<section class="hero"><div class="grow"><h2>Séance du jour</h2>
      <p>${count ? `${count} question${count > 1 ? "s" : ""} · Tu peux t’arrêter après chaque réponse.` : "Tu as fait les questions disponibles pour cette séance."}</p>
      ${count ? '<button class="btn" data-a="seance-du-jour">Lancer la séance</button>' : ""}</div></section>
    ${reflexe}
    <button class="card tap" data-a="tab" data-t="examens"><span class="tile">${ic("examens")}</span><span class="grow stack"><b>S’entraîner pour une épreuve</b><span class="small">Annales et ED du PH5 · oral de 6e année</span></span>${ic("chevron")}</button>
    ${prochaine ? `<button class="card tap" data-a="exam-calendrier">
      <span class="grow stack"><b>${esc(prochaine.title)}</b><span class="small">${dateExamen(prochaine)}</span></span>${ic("chevron")}</button>` : ""}
    <button class="card tap" data-a="tab" data-t="progres"><span class="grow stack"><b>À revoir</b><span class="small">${reprises.length ? `${reprises.length} notion${reprises.length > 1 ? "s" : ""} à retravailler` : "Tes exercices à reprendre et ta sauvegarde"}</span></span>${ic("chevron")}</button>
    ${rappelExport}
    <section class="stack"><h3>Au programme</h3>
      ${items.map((x) => `<button class="card tap ${x.fait ? "done" : ""}" data-a="${x.a}" data-id="${x.id || ""}"><span class="tile">${ic(x.fait ? "check" : x.icone)}</span><span class="grow"><span class="titre" style="font-weight:600;display:block">${esc(x.titre)}</span><span class="small">${esc(x.fait ? "Fait aujourd'hui" : x.sous)}</span></span>${ic("chevron").replace("<svg", '<svg width="18" height="18" style="color:var(--ink-3)"')}</button>`).join("")}
    </section>
    <p class="bandeau">Outil de formation. Il ne remplace ni le RCP ni la validation pharmaceutique.</p>`;
  }
  /* ---------- Ordonnances ---------- */
  function vOrdoListe() {
    const nivs = [...new Set(D.ORDOS.map((o) => o.niveau))].sort();
    const doms0 = [...new Set(D.ORDOS.flatMap((o) => o.domaines))];
    const liste = D.ORDOS.filter((o) => (!S.filtre.niveau || o.niveau === S.filtre.niveau) && (!S.filtre.dom || o.domaines.includes(S.filtre.dom)));
    if (S.ordoVue === "doses") return vDoses();
    if (EXO[S.ordoVue] && S.ordoVue !== "doses") return vCrListe();
    return `<header><h1>Ordonnances</h1><p class="muted">Analysez, signalez, puis comparez avec la correction.</p></header>${basculeOrdo()}
    <div class="wrap"><button class="chip" data-a="filtre" data-n="0" aria-pressed="${!S.filtre.niveau}">Tous les niveaux</button>${nivs.map((n) => `<button class="chip" data-a="filtre" data-n="${n}" aria-pressed="${S.filtre.niveau === n}">Niveau ${n}</button>`).join("")}</div>
    <div class="wrap"><button class="chip" data-a="dom" data-n="" aria-pressed="${!S.filtre.dom}">Tous les domaines</button>${doms0.map((t) => `<button class="chip" data-a="dom" data-n="${t}" aria-pressed="${S.filtre.dom === t}">${esc(D.DOMAINES[t].label)}</button>`).join("")}</div>
    <section class="stack">${liste.length ? "" : `<p class="muted">Aucune ordonnance pour ces filtres.</p>`}${liste.map((o) => { const a = dernier("ordo", o.id); return `<button class="card tap" data-a="ordo-open" data-id="${o.id}"><span class="tile">${ic("ordonnances")}</span><span class="grow stack" style="gap:4px"><span style="font-weight:600">${esc(o.titre)}</span><span class="small">${esc(o.resume)}</span><span class="wrap">${niv(o.niveau)}${doms(o.domaines)}${a ? `<span class="chip">Dernier essai ${Math.round(a.score / a.max * 100)} %</span>` : ""}</span></span></button>`; }).join("")}</section>
    <p class="small">${D.ORDOS.length} ordonnances pour l'instant. La banque s'agrandit par lots relus.</p>`;
  }
  const ordoCourante = () => D.ORDOS.find((o) => o.id === S.ordo.id);
  function patientCard(p) {
    return `<section class="card stack"><div><h2>${esc(p.nom)}</h2><p class="muted">${esc(p.details)}</p></div><div class="wrap">${p.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div><p class="muted">${esc(p.contexte)}</p></section>`;
  }
  function editeur(o, l) {
    const d = S.ordo.draft, existants = S.ordo.flags.map((f, i) => ({ f, i })).filter((x) => x.f.ligne === l.id);
    return `<div class="editeur">
      ${existants.map((x) => `<div class="row">${flagChip(x.f)}<span class="grow small">${x.f.partenaires.length ? "Avec " + x.f.partenaires.map((p) => esc(o.lignes.find((y) => y.id === p).libelle)).join(", ") : ""}</span><button class="chip" data-a="flag-del" data-i="${x.i}">Retirer</button></div>`).join("")}
      <div class="stack" style="gap:6px"><label>4 · Identification du problème</label><div class="wrap">${D.SFPC.problemes.map(([k, t]) => `<button class="chip" data-a="draft-cat" data-n="${k}" aria-pressed="${d.cat === k}">${k} · ${esc(t)}</button>`).join("")}</div>
        ${d.cat === "3" ? `<div class="wrap sous">${D.SFPC.inter.map(([k, t, g]) => g ? `<button class="grav ${g}" data-a="draft-sfpc" data-n="${k}" aria-pressed="${d.sfpc === k}">${forme(g)}${k} · ${esc(t)}</button>` : `<button class="chip" data-a="draft-sfpc" data-n="${k}" aria-pressed="${d.sfpc === k}">${k} · ${esc(t)}</button>`).join("")}</div>` : ""}</div>
      <div class="stack" style="gap:6px"><label>5 · Intervention (une seule)</label><div class="wrap">${D.SFPC.interventions.map(([k, t]) => `<button class="chip" data-a="draft-inter" data-n="${k}" aria-pressed="${d.inter === k}">${k} · ${esc(t)}</button>`).join("")}</div></div>
      <div class="stack" style="gap:6px"><label>Associé à (facultatif)</label><div class="wrap">${o.lignes.filter((x) => x.id !== l.id).map((x) => `<button class="chip" data-a="draft-part" data-l="${x.id}" aria-pressed="${d.partenaires.includes(x.id)}">${esc(x.libelle.split(" ")[0] === "Chlorure" ? "Potassium" : x.libelle.split(" ")[0])}</button>`).join("")}</div></div>
      <div class="stack" style="gap:6px"><label>Priorité</label><div class="wrap"><button class="chip" data-a="draft-prio" data-n="1" aria-pressed="${d.priorite === 1}">Appel avant délivrance</button><button class="chip" data-a="draft-prio" data-n="2" aria-pressed="${d.priorite === 2}">Délivrer et surveiller</button></div></div>
      <div class="stack" style="gap:6px"><label for="note-${l.id}">Mécanisme et conduite à tenir</label><textarea id="note-${l.id}" data-i="draft-note" placeholder="Inhibition du CYP3A4, risque musculaire. J'appelle le médecin.">${esc(d.note)}</textarea></div>
      ${S.ordo.err ? `<p class="erreur" role="alert">${esc(S.ordo.err)}</p>` : ""}
      <div class="row"><button class="btn primary grow" data-a="flag-add" data-l="${l.id}">Enregistrer le signalement</button><button class="btn ghost" data-a="ligne-close">Fermer</button></div>
    </div>`;
  }
  function blocOrdonnance(o, actif, flags = S.ordo?.flags || []) {
    const groupes = [...new Set(o.lignes.map((l) => l.origine))];
    let num = 0;
    return `<section class="ordonnance">${groupes.map((g) => `<p class="origine">${esc(g)}</p>${o.lignes.filter((l) => l.origine === g).map((l) => {
      num++; const fl = flags.filter((f) => f.ligne === l.id), ouv = actif && S.ordo.ouvert === l.id;
      const corps = `<span class="num">${num}</span><span class="grow"><span class="nom">${esc(l.libelle)}</span><br><span class="muted">${esc(l.poso)}${l.duree ? " · " + esc(l.duree) : ""}</span>${fl.length ? `<span class="wrap" style="margin-top:6px">${fl.map(flagChip).join("")}</span>` : ""}</span>`;
      return actif ? `<button class="ligne ${ouv ? "ouverte" : ""}" data-a="ligne-open" data-l="${l.id}" aria-expanded="${ouv}">${corps}</button>${ouv ? editeur(o, l) : ""}` : `<div class="ligne">${corps}</div>`;
    }).join("")}`).join("")}</section>`;
  }
  function vOrdoAnalyse() {
    const o = ordoCourante(), n = S.ordo.flags.length;
    return `<div><button class="back" data-a="ordo-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} Ordonnances</button><h1>${esc(o.titre)}</h1><div class="wrap" style="margin-top:8px">${niv(o.niveau)}${doms(o.domaines)}</div></div>
    ${patientCard(o.patient)}
    <details class="rappel"><summary><span class="grow">Méthode : commenter en 10 points</span></summary><div class="in"><ol class="methode">${D.METHODE.map(([t, x]) => `<li><strong>${esc(t)}.</strong> ${esc(x)}</li>`).join("")}</ol></div></details>
    <p class="muted">Touchez un médicament pour signaler un problème. Un même médicament peut en porter plusieurs.</p>
    ${blocOrdonnance(o, true)}
    <section class="stack">
      <p class="muted">${n ? `${n} signalement${n > 1 ? "s" : ""}` : "Aucun signalement pour l'instant"}</p>
      ${S.ordo.confirmVide ? `<p class="erreur" role="alert">Vous n'avez rien signalé. Certaines ordonnances sont sans problème : validez de nouveau si c'est votre réponse.</p>` : ""}
      <button class="btn primary block" data-a="ordo-valider">${S.ordo.confirmVide ? "Valider sans signalement" : "Valider mon analyse"}</button>
    </section>`;
  }
  const AUTO_LABEL = [["juste", "Juste"], ["incomplet", "Incomplet"], ["absent", "Absent"]];
  const autoEval = (pid, champ, label) => { const v = (S.ordo.auto[pid] || {})[champ]; return `<div class="stack" style="gap:5px"><span class="small">${label}</span><div class="auto">${AUTO_LABEL.map(([k, t]) => `<button data-a="auto" data-p="${pid}" data-c="${champ}" data-v="${k}" aria-pressed="${v === k}">${t}</button>`).join("")}</div></div>`; };
  function blocProbleme(o, c) {
    const p = c.p;
    return `<article class="corr bord-${p.niveau}">
      <div class="zone stack" style="gap:8px"><h3>1 · Problème</h3><h2>${esc(p.titre)}</h2><div class="wrap">${grav(p.niveau, true)}<span class="chip">${p.priorite === 1 ? "Appel avant délivrance" : "Délivrer et surveiller"}</span></div>
        <div class="criteres"><span class="crit ${c.trouve ? "oui" : ""}">${c.trouve ? "Trouvé" : "Non trouvé"}</span><span class="crit ${c.niveau ? "oui" : ""}">Problème ${c.niveau ? "bien classé" : "à reclasser"}</span><span class="crit ${c.interv ? "oui" : ""}">Intervention ${c.interv ? "juste" : "à revoir"}</span><span class="crit ${c.priorite ? "oui" : ""}">Priorité ${c.priorite ? "juste" : "à revoir"}</span></div>
        <dl class="pts"><div><dt>4 · Problème</dt><dd>${p.sfpc.map((x) => `<mark>${esc(sfpcLabel(x))}</mark>`).join(" ou ")}</dd></div><div><dt>5 · Intervention</dt><dd>${p.interv.map((x) => esc(lib(D.SFPC.interventions, x))).join(" ou ")}</dd></div></dl></div>
      ${p.devenir ? `<div class="zone stack" style="gap:6px"><h3>6 · Devenir de l'intervention</h3><p>${esc(p.devenir.scenario)}</p><div class="wrap">${D.SFPC.devenirs.map(([k, t]) => { const ch = (S.ordo.dev || {})[p.id]; return `<button class="chip ${ch && k === p.devenir.code ? "bon" : ""}" data-a="dev" data-p="${p.id}" data-n="${k}" aria-pressed="${ch === k}">${k} · ${esc(t)}</button>`; }).join("")}</div>${(S.ordo.dev || {})[p.id] ? `<p class="small">${(S.ordo.dev || {})[p.id] === p.devenir.code ? "Bien coté." : "À recoter : " + esc(lib(D.SFPC.devenirs, p.devenir.code)) + "."}</p>` : ""}</div>` : ""}
      <div class="zone"><h3>2 · Mécanisme</h3>${chaine(p.mecanisme)}</div>
      <div class="zone"><h3>3 · Conduite à tenir</h3><p>${esc(p.conduite)}</p></div>
      ${c.notes.length ? `<div class="zone stack" style="gap:6px"><h3>Votre analyse</h3>${c.notes.map((n) => `<p class="note-moi">${esc(n)}</p>`).join("")}</div>` : ""}
      ${c.trouve && !S.ordo.saved ? `<div class="zone stack" style="gap:8px"><h3>Comparez et évaluez-vous</h3>${autoEval(p.id, "mecanisme", "Mon mécanisme était")}${autoEval(p.id, "conduite", "Ma conduite à tenir était")}</div>` : ""}
      <p class="small">${statut(p.statut)} ${esc(p.note)}<br>${sources(p.sources)}</p>
    </article>`;
  }
  function vOrdoCorrection() {
    const o = ordoCourante(), cor = S.ordo.cor, sc = C.scoreOrdo(cor, S.ordo.auto);
    const tr = cor.problemes.filter((c) => c.trouve).length, p1 = cor.problemes.filter((c) => c.p.priorite === 1), p2 = cor.problemes.filter((c) => c.p.priorite === 2);
    const medIds = [...new Set(o.lignes.map((l) => l.drug).filter(Boolean))];
    return `<div><button class="back" data-a="ordo-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} Ordonnances</button><h1>Correction</h1><p class="muted">${esc(o.titre)}</p></div>
    <section class="jauges"><div class="jauge"><span class="small">Problèmes trouvés</span><b>${tr}/${cor.problemes.length}</b></div><div class="jauge"><span class="small">Score ${S.ordo.saved ? "" : "provisoire"}</span><b>${Math.round(sc.score / sc.max * 100)} %</b></div></section>
    ${blocOrdonnance(o, false)}
    ${p1.length ? `<section class="stack"><h2>Ce qui bloque la délivrance</h2>${p1.map((c) => blocProbleme(o, c)).join("")}</section>` : ""}
    ${p2.length ? `<section class="stack"><h2>Ce qui se surveille ou se corrige</h2>${p2.map((c) => blocProbleme(o, c)).join("")}</section>` : ""}
    ${(o.rappels || []).map(rappelCours).join("")}
    ${cor.nonAttendus.length ? `<section class="card stack"><h2>Signalements non attendus</h2>${cor.nonAttendus.map((f) => `<div class="row">${flagChip(f)}<span class="grow">${esc(o.lignes.find((l) => l.id === f.ligne).libelle)}</span></div>`).join("")}<p class="muted">Ils ne figurent pas dans cette correction. Si vous pensez avoir raison, vérifiez sur le RCP : la correction n'est pas exhaustive.</p></section>` : ""}
    <section class="card stack"><h2>Lignes sans problème</h2>${o.sansProbleme.map((t) => `<p>${esc(t)}</p>`).join("")}</section>
    ${o.patientDire ? `<section class="card stack"><h2>À dire au patient</h2><p>${esc(o.patientDire)}</p></section>` : ""}
    <section class="card stack" style="border-color:var(--ink)"><h2>À retenir</h2><p>${esc(o.retenir)}</p></section>
    ${rappels(medIds)}
    ${liensMedsSujet(o.id)}
    <section class="stack">${S.ordo.err ? `<p class="erreur" role="alert">${esc(S.ordo.err)}</p>` : ""}
      ${S.ordo.saved ? `<p class="bandeau">Résultat enregistré : ${Math.round(sc.score / sc.max * 100)} %.</p><button class="btn block" data-a="ordo-close">Retour aux ordonnances</button>` : `<button class="btn primary block" data-a="ordo-save">Enregistrer mon résultat</button>`}</section>`;
  }

  const noteLocale = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
  const dateEssai = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: "UTC" });
  function resultatsRecents(attempts) {
    return `<span class="notes-essais">${[0, 1].map(index => {
      const attempt = attempts[index];
      const date = Number.isFinite(attempt?.jour) ? dateEssai.format(attempt.jour * 86400000) : "";
      const note = Number.isFinite(attempt?.note) ? noteLocale.format(attempt.note) + "/20" : attempt ? "À noter" : "—";
      return `<span class="note-essai${index ? " note-precedente" : ""}"><span class="sr-only">${index ? "Essai précédent" : "Dernier essai"} </span><b>${note}</b>${date ? `<small>${date}</small>` : ""}</span>`;
    }).join("")}</span>`;
  }

  /* ---------- Cas ---------- */
  function listeCasFiltres() {
    const cours = S.filtre.cours;
    const ids = cours === "petit" ? COURS_PETIT.flatMap(id => D.CAS_COURS[id] || []) : D.CAS_COURS[cours];
    const liste = ids ? ids.map(id => D.CAS.find(c => c.id === id)).filter(Boolean)
      : D.CAS.filter(c => !S.filtre.theme || c.domaines.includes(S.filtre.theme));
    const query = norm((S.filtre.rechercheCas || "").trim());
    const resultats = query ? liste.filter(cas => {
      const index = norm([cas.titre, cas.resume, cas.demande, ...cas.domaines.map(id => D.DOMAINES[id].label)].join(" "));
      return query.split(/\s+/).every(terme => index.includes(terme));
    }) : liste;
    const cartes = resultats.map(cas => {
      const essais = store.attempts.filter(x => x.kind === "cas" && x.id === cas.id && x.max > 0).slice(-2).reverse()
        .map(x => ({ jour: x.day, note: 20 * x.score / x.max }));
      return `<button class="card tap" data-a="cas-open" data-id="${cas.id}"><span class="tile">${ic("cas")}</span>
        <span class="grow stack"><b>${esc(cas.titre)}</b><span class="small">${esc(cas.resume)}</span>
        <span class="wrap"><span class="chip">${esc(cas.type)}</span>${niv(cas.niveau)}${doms(cas.domaines)}
        </span></span>${resultatsRecents(essais)}</button>`;
    }).join("");
    return `<p class="small" role="status">${resultats.length ? resultats.length + " cas disponibles." : "Aucun cas ne correspond."}</p>${cartes}`;
  }
  function vCasListe() {
    const th = [...new Set(D.CAS.flatMap(cas => cas.domaines))];
    const cours = S.filtre.cours;
    const choixCours = FICHES_COURS.filter(f => D.CAS_COURS[f.id]?.length);
    return `<header><h1>Cas de comptoir</h1><p class="muted">Les deux derniers résultats sur 20 s’affichent à droite, du plus récent au plus ancien.</p></header>
    <div class="stack"><label for="cas-cours">Par cours</label>
      <select id="cas-cours" data-i="cas-cours">
        <option value="">Tous les cours</option>
        <option value="petit" ${cours === "petit" ? "selected" : ""}>Tous les cours de M. Petit</option>
        ${choixCours.map(f => `<option value="${f.id}" ${cours === f.id ? "selected" : ""}>${esc(f.title)}</option>`).join("")}
      </select>
      ${cours && cours !== "petit" ? `<button class="btn ghost" data-a="cas-apprendre" data-id="${cours}">Apprendre ce cours</button>` : ""}</div>
    ${cours ? "" : `<div class="wrap"><button class="chip" data-a="theme" data-n="" aria-pressed="${!S.filtre.theme}">Tous les thèmes</button>${th.map((t) => `<button class="chip" data-a="theme" data-n="${t}" aria-pressed="${S.filtre.theme === t}">${esc(D.DOMAINES[t].label)}</button>`).join("")}</div>`}
    <label class="stack" for="cas-recherche">Rechercher un cas<input id="cas-recherche" type="search" data-i="cas-recherche" value="${esc(S.filtre.rechercheCas || "")}" placeholder="Ex. tabac, cas n°37, œil rouge"></label>
    <section class="stack" id="cas-resultats">${listeCasFiltres()}</section>`;
  }
  const casCourant = () => D.CAS.find((c) => c.id === S.cas.id);
  function vCas() {
    const c = casCourant(), k = S.cas, e = k.etape;
    const tete = `<div><button class="back" data-a="cas-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} Cas</button><div class="row"><h1 class="grow">${esc(c.titre)}</h1><span class="small">Étape ${e} sur 5</span></div><div class="etapes" style="margin-top:10px">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= e ? "fait" : ""}"></i>`).join("")}</div></div>`;
    const demande = `<section class="card stack"><p class="citation">« ${esc(c.demande)} »</p><p class="muted">${esc(c.patient)}</p></section>`;
    const err = k.err ? `<p class="erreur" role="alert">${esc(k.err)}</p>` : "";
    const obtenu = () => `<section class="stack"><h3>Ce que vous avez appris</h3>${c.questions.filter((q) => k.posees.includes(q.id)).map((q) => `<div class="question posee"><span style="font-weight:600">${esc(q.q)}</span><span class="rep">${esc(q.r)}</span></div>`).join("")}</section>`;
    if (e === 1) return `${tete}${demande}<p class="muted">Le patient est devant vous. À vous de mener l'entretien avant de décider.</p><button class="btn primary block" data-a="cas-next">Interroger le patient</button>`;
    if (e === 2) return `${tete}${demande}<section class="stack"><h3>Vos questions</h3><p class="muted">Touchez une question pour la poser. Toutes ne sont pas utiles.</p>${c.questions.map((q) => { const p = k.posees.includes(q.id); return `<button class="question ${p ? "posee" : ""}" data-a="cas-q" data-q="${q.id}" aria-pressed="${p}"><span style="font-weight:600">${esc(q.q)}</span>${p ? `<span class="rep">${esc(q.r)}</span>` : ""}</button>`; }).join("")}</section>${err}<button class="btn primary block" data-a="cas-next">J'ai fini mes questions</button>`;
    if (e === 3) return `${tete}${obtenu()}<section class="stack champ"><label for="hyp">Votre hypothèse et son mécanisme</label><textarea id="hyp" data-i="cas-hyp" placeholder="Toux liée à…">${esc(k.hyp)}</textarea></section>${err}<button class="btn primary block" data-a="cas-next">Continuer</button>`;
    if (e === 4) return `${tete}${demande}<p class="bandeau">Critère éliminatoire à l'examen : prendre en charge la bonne situation, et orienter vers le médecin quand il le faut.</p><section class="stack"><h3>Votre décision</h3>${c.options.map((o) => `<button class="option" data-a="cas-opt" data-o="${o.id}" aria-pressed="${k.option === o.id}">${esc(o.texte)}</button>`).join("")}</section>${err}<button class="btn primary block" data-a="cas-next">Valider ma décision</button>`;
    const sc = C.scoreCas(c, k.posees, k.hypAuto, k.option), choix = c.options.find((o) => o.id === k.option);
    const oubli = c.questions.filter((q) => q.attendue && !k.posees.includes(q.id)), inut = c.questions.filter((q) => !q.attendue && k.posees.includes(q.id));
    return `${tete}
    ${sc.elimine ? `<p class="elim" role="status"><strong>Cas non validé.</strong> La décision est éliminatoire : une mauvaise prise en charge ou une orientation manquée annule le reste, même si tout le reste est juste.</p>` : ""}
    <article class="corr" style="border-radius:14px;border-left:5px solid ${sc.decisionOk ? "var(--ok)" : "var(--g-ci)"}"><div class="zone stack" style="gap:6px"><h3>1 · Votre décision</h3><h2>${sc.decisionOk ? "Bonne décision" : "Décision éliminatoire"}</h2><p class="note-moi">${esc(choix.texte)}</p></div>
      <div class="zone stack" style="gap:8px"><h3>Les options proposées</h3>${c.options.map((o) => `<p><strong>${o.correct ? "Oui" : "Non"} · ${esc(o.texte)}.</strong> ${esc(o.pourquoi)}</p>`).join("")}</div></article>
    <article class="corr" style="border-radius:14px"><div class="zone stack" style="gap:6px"><h3>2 · Raisonnement</h3><h2>${esc(c.hypothese.attendu)}</h2>${chaine(c.hypothese.mecanisme)}</div>
      <div class="zone stack" style="gap:6px"><h3>Votre hypothèse</h3><p class="note-moi">${esc(k.hyp)}</p>${k.saved ? "" : `<div class="auto">${[["juste", "Juste"], ["incomplet", "Incomplète"], ["absent", "Fausse"]].map(([v, t]) => `<button data-a="cas-auto" data-v="${v}" aria-pressed="${k.hypAuto === v}">${t}</button>`).join("")}</div>`}</div></article>
    <article class="corr" style="border-radius:14px"><div class="zone stack" style="gap:8px"><h3>3 · Vos questions</h3><h2>${sc.questionsOk} question${sc.questionsOk > 1 ? "s" : ""} utile${sc.questionsOk > 1 ? "s" : ""} sur ${sc.questionsAttendues}</h2>
      ${oubli.length ? `<div class="stack" style="gap:6px"><span class="small">Oubliées</span>${oubli.map((q) => `<p><strong>${esc(q.q)}</strong> ${esc(q.pourquoi)}.</p>`).join("")}</div>` : `<p>Aucune question utile oubliée.</p>`}
      ${inut.length ? `<div class="stack" style="gap:6px"><span class="small">Posées sans utilité ici</span>${inut.map((q) => `<p>${esc(q.q)}</p>`).join("")}</div>` : ""}</div></article>
    <p class="small">${statut(c.statut)} ${esc(c.note)}<br>${sources(c.sources)}</p>
    <section class="card stack" style="border-color:var(--ink)"><h2>À retenir</h2><ul style="margin:0;padding-left:18px" class="stack">${c.synthese.map((s) => `<li>${fmt(s)}</li>`).join("")}</ul></section>
    ${encartProduits(c.produits)}
    ${c.chapitre ? `<button class="btn ghost" data-a="cas-apprendre" data-id="${c.chapitre}">Relire le cours</button>` : ""}
    ${rappels(c.drugs)}
    ${liensMedsSujet(c.id)}
    <section class="stack">${err}${k.saved ? `<p class="bandeau">Résultat enregistré : ${Math.round(sc.score / sc.max * 100)} %.</p><button class="btn block" data-a="cas-close">Retour aux cas</button>` : `<button class="btn primary block" data-a="cas-save">Enregistrer mon résultat</button>`}</section>`;
  }

  /* Classes de conseil officinal : intégrées au classement, jamais en bloc sur l'accueil. */
  if (!D.FICHES.some(f=>f.id==="antifongiques-cutanes")) D.FICHES.push({
    id:"antifongiques-cutanes",nom:"Antifongiques cutanés et unguéaux",spe:"dermato",
    sous:"Azolés, hydroxypyridones, allylamines et vernis antifongiques",
    drugs:[],mols:[["Antifongiques cutanés"],["Éconazole","MYCOPAISYL®"],["Ciclopirox olamine","MYCOSTER®"],["Terbinafine","LAMISILATE®"],["Antifongiques unguéaux"],["Amorolfine","LOCERYL®"],["Ciclopirox","MYCONAIL®"],["Bifonazole + urée","AMYCOR ONYCHOSET®"]],
    refl:["**D'abord identifier la localisation et les critères d'orientation** (diabète, neuropathie, artériopathie, immunodépression, surinfection, échec).","**LOCERYL® ≠ MYCONAIL®** : fréquence et résistance à l'eau différentes."],
    meca:["Azolés (éconazole) : inhibition de la synthèse de l'ergostérol fongique.","Ciclopirox : activité antifongique locale ; vernis pour les ongles, crème pour la peau.","Amorolfine : antifongique morpholinique en vernis ; terbinafine : allylamine antifongique."],
    ind:["Mycoses cutanées superficielles : intertrigo, pied d'athlète selon diagnostic et spécialité.","Onychomycoses limitées : vernis après vérification des critères d'orientation."],
    poso:[["Amorolfine · LOCERYL®","1 à 2 applications","par semaine","CUT"],["Ciclopirox · MYCONAIL®","1 application","chaque soir","CUT"],["Éconazole / ciclopirox local","CM Petit : 2 applications/j pendant 7 jours puis prolonger 2 semaines si efficace","selon spécialité","CUT"],["Bifonazole + urée · AMYCOR ONYCHOSET®","1 application/j pendant 1 à 3 semaines puis antifongique sans urée 4 à 8 semaines","après consultation","CUT"]],
    adm:["**LOCERYL® :** dissolvant → limer avec lime neuve → lingette → appliquer vernis → nettoyer spatule. Résistant à l'eau.","**MYCONAIL® :** laver/sécher sans limage ni dissolvant → appliquer sur ongle, 5 mm autour et sous bord libre si possible → sécher 30 s → ne pas mouiller 6 h. Hydrosoluble.","**AMYCOR ONYCHOSET® :** pansement occlusif 24 h, bain chaud, retrait de la partie ramollie, puis antifongique sans urée selon prescription.","Mycose cutanée : nettoyer/sécher, crème ou gel sur peau, poudre dans les plis, solution/spray sur zones pileuses. **Adapter la durée à la spécialité.**"],
    ci:["Ne pas proposer une automédication unguéale si plus de 2 ongles, matrice atteinte, ongle très épaissi ou décollé, bande noire, surinfection ou échec.","Orienter en cas de diabète, artériopathie, neuropathie ou immunodépression ; vérifier les contre-indications propres à la spécialité."],
    inter:[],gr:["pe","Vérifier spécialité et grossesse avec le RCP","pe","Vérifier spécialité et allaitement avec le RCP"],
    ei:["Irritation locale possible ; surveiller rougeurs, brûlures et mauvaise tolérance."],eiG:[],
    surv:["Réévaluer si inefficacité, aggravation ou surinfection.","Repousse unguéale lente : environ 6 mois pour mains, plus de 12 mois pour pieds."],
    cin:[],asso:[],src:[],indS:[],admS:[],ciS:[],interS:[],eiS:[],survS:[],cinS:[],
    statut:"partiel",note:"Synthèse de conseil issue du CM Petit, p. 42–50. Vérifier le RCP de chaque spécialité ; schémas non interchangeables.",sources:[]
  });
  /* ---------- Médicaments : fiches de classe ---------- */
  const FI = Object.fromEntries(D.FICHES.map((f) => [f.id, f]));
  const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const molsDe = (f) => f.mols.filter((x) => x.length > 1);
  const specs = (a) => (a || []).map(([d, t]) => `<div class="spec"><span class="dci">${esc(d)}</span><span>${fmt(t)}</span></div>`).join("");
  const sousTitre = (t) => `<h3 class="stit">${esc(t)}</h3>`;
  const tabMols = (f) => `<table class="mtab">${f.mols.map((x) => x.length === 1 ? `<tr class="mg"><th colspan="2">${esc(x[0])}</th></tr>` : `<tr${S.hl && norm(x[0]).includes(norm(S.hl)) ? ' class="hl"' : ""}><td><b>${esc(x[0])}</b>${x[2] ? ' <span class="pro">prodrogue</span>' : ""}</td><td>${esc(x[1])}</td></tr>`).join("")}</table>`;
  const tabPoso = (f) => {
    const vs = Array.from(new Set([].concat(...f.poso.map((r) => r[3].split(/[ ,;]+/))).filter((v) => D.VOIES[v])));
    return `<div class="tablew"><table class="ptab"><thead><tr><th>Molécule</th><th>Dose</th><th>Rythme</th><th>Voie</th></tr></thead><tbody>${f.poso.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${fmt(r[1])}</td><td>${fmt(r[2])}</td><td class="voie">${esc(r[3])}</td></tr>`).join("")}</tbody></table></div>${vs.length ? `<p class="small">${vs.map((v) => v + " : " + D.VOIES[v]).join(" · ")}</p>` : ""}`;
  };
  const reflexeBox = (txts, tete) => `<article class="rflx"><div class="rtete"><span class="rlab">${ic("flamme").replace("<svg", '<svg width="18" height="18"')} Réflexe au comptoir</span>${tete || ""}</div>${txts.map((t) => `<p>${fmt(t)}</p>`).join("")}</article>`;
  function ficheClasse(f) {
    const g = f.gr, ul = (a) => (a && a.length ? ulf(a) : "");
    const secs = [
      ["mecanisme", "Mécanisme", chaine(f.meca) + (f.mecaNote ? `<p class="muted">${fmt(f.mecaNote)}</p>` : "")],
      ["indications", "Indications", ul(f.ind) + specs(f.indS)],
      ["posologies", "Posologies et administration", tabPoso(f) + sousTitre("Administration") + ul(f.adm) + specs(f.admS)],
      ["ci", "Contre-indications", ul(f.ci) + specs(f.ciS)],
      ["interactions", "Interactions", (f.inter.length ? `<div class="stack">${f.inter.map(([n, avec, quoi]) => `<div class="inter bord-${n}">${grav(n)}<p><strong>${esc(avec)}</strong></p><p class="muted">${fmt(quoi)}</p></div>`).join("")}</div>` : `<p class="small">Pas d'interaction notable retenue pour la classe.</p>`) + (f.interS.length ? sousTitre("Propres à une molécule") + specs(f.interS) : "")],
      ["grossesse", "Grossesse et allaitement", `<div class="gas"><div class="ga"><h3>Grossesse</h3><span class="grav ${g[0]}">${forme(g[0])}${GA[g[0]]}</span><p>${fmt(g[1])}</p></div><div class="ga"><h3>Allaitement</h3><span class="grav ${g[2]}">${forme(g[2])}${GA[g[2]]}</span><p>${fmt(g[3])}</p></div></div><p class="small">Pour aller plus loin : <a href="https://www.lecrat.fr" target="_blank" rel="noopener">CRAT</a>.</p>`],
      ["ei", "Effets indésirables", sousTitre("De la classe") + ul(f.ei) + (f.eiG.length ? sousTitre("Graves") + `<div class="graves">${ulf(f.eiG)}</div>` : "") + (f.eiS.length ? sousTitre("Propres à une molécule") + specs(f.eiS) : "")],
      ["surveillance", "Surveillance", ul(f.surv) + specs(f.survS)],
      ["cinetique", "Cinétique", (ul(f.cin) + specs(f.cinS)) || `<p class="small">Rien de particulier à retenir.</p>`]
    ];
    if (f.asso.length) secs.push(["asso", "Associations fixes", ulf(f.asso)]);
    return `<section class="fsec mols0" id="f-molecules"><h2>Molécules de la classe</h2>${tabMols(f)}${f.mols.some((x) => x[2]) ? "" : `<p class="small">Aucune prodrogue dans cette classe.</p>`}</section>
    <div class="wrap sommaire">${secs.map(([s, t]) => `<button class="chip" data-a="saut" data-s="${s}">${t}</button>`).join("")}</div>
    ${reflexeBox(f.refl)}
    ${secs.map(([s, t, corps]) => `<section class="fsec ${s}" id="f-${s}"><h2>${t}</h2>${corps}</section>`).join("")}
    ${(f.rappels || []).map(rappelCours).join("")}
    <p class="small">${statut(f.statut)} ${esc(f.note)}<br>${sources(f.sources)}</p>`;
  }
  const medsExercices = indexMedicamentsExercices(D, MEDICAMENTS_COURS, SPECIALITES_COURS);
  const noticesExercices = {
    "pancreatine": {
      brand: "Créon 25 000 U", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/61529057/extrait",
      points: [
        ["Indication", "Substitution enzymatique en cas d’insuffisance pancréatique exocrine, notamment dans la mucoviscidose."],
        ["Posologie", "Dans la mucoviscidose, le RCP indique une dose initiale de 500 unités de lipase/kg/repas chez l’adulte. La dose est ajustée au patient et à ses repas. Voir le RCP pour les plafonds et la pédiatrie."],
        ["Conseils", "Prendre pendant ou juste après le repas. Avaler les granules sans les mâcher ni les écraser."],
        ["Vigilance", "Hypersensibilité à la pancréatine ou aux excipients. Des troubles digestifs sont possibles. Le produit est d’origine porcine."],
      ],
    },
    "colistimethate": {
      brand: "Colobreathe", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/colobreathe",
      points: [
        ["Indication", "Infection pulmonaire chronique à Pseudomonas aeruginosa dans la mucoviscidose à partir de 6 ans."],
        ["Posologie", "Une gélule à inhaler deux fois par jour à environ 12 h d’intervalle. La première dose se prend sous surveillance médicale."],
        ["Conseils", "Inhaler la poudre avec le Turbospin. Ne pas avaler la gélule. Si d’autres traitements respiratoires sont prescrits, Colobreathe est administré après le bronchodilatateur, la kinésithérapie respiratoire et les autres traitements inhalés."],
        ["Vigilance", "Toux, mauvais goût, irritation ou bronchospasme. Contre-indiqué en cas d’hypersensibilité au colistiméthate sodique, au sulfate de colistine ou à la polymyxine B."],
      ],
    },
    "cotrimoxazole": {
      brand: "Bactrim Forte", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/64121235/extrait",
      points: [
        ["Indication", "Sulfaméthoxazole 800 mg et triméthoprime 160 mg. Traitement de certaines infections à germes sensibles et prophylaxie selon le terrain."],
        ["Posologie", "Schéma habituel adulte avec fonction rénale normale selon le RCP : un comprimé toutes les 12 h. Vérifier l’indication et la clairance, qui peuvent modifier ce schéma."],
        ["Conseils", "Prendre de préférence pendant un repas. Signaler une éruption ou une atteinte des muqueuses."],
        ["Vigilance", "Association avec le méthotrexate contre-indiquée. Repérer le risque d’hyperkaliémie et revoir les médicaments associés qui l’augmentent."],
      ],
    },
    "daridorexant": {
      brand: "Quviviq", url: "https://www.ema.europa.eu/fr/documents/product-information/quviviq-epar-product-information_fr.pdf",
      points: [
        ["Indication", "Insomnie de l’adulte présente depuis au moins trois mois, avec retentissement marqué en journée."],
        ["Posologie", "Le RCP recommande généralement 50 mg par voie orale environ 30 min avant le coucher. La dose peut être de 25 mg selon le terrain ou les associations. Réévaluer dans les trois mois."],
        ["Conseils", "Ne pas reprendre une dose oubliée au milieu de la nuit. Éviter l’alcool. Vérifier le niveau d’éveil avant de conduire."],
        ["Vigilance", "Contre-indiqué en cas de narcolepsie ou avec un inhibiteur puissant du CYP3A4. Prudence avec les autres dépresseurs du système nerveux central et chez les personnes âgées."],
      ],
    },
    "fidaxomicine": {
      brand: "Dificlir 200 mg", url: "https://www.ema.europa.eu/fr/documents/product-information/dificlir-epar-product-information_fr.pdf",
      points: [
        ["Indication", "Traitement d’une infection à Clostridioides difficile. Le comprimé est également indiqué en pédiatrie à partir de 12,5 kg."],
        ["Posologie", "Schéma adulte standard : 200 mg par voie orale toutes les 12 heures pendant 10 jours. Le RCP décrit aussi un schéma prolongé-pulsé."],
        ["Au comptoir", "Vérifier la durée et le schéma de l’ordonnance. Une suspension buvable existe pour les patients qui ont du mal à avaler le comprimé."],
      ],
    },
    "naloxegol": {
      brand: "Moventig", url: "https://www.ema.europa.eu/fr/documents/product-information/moventig-epar-product-information_fr.pdf",
      points: [
        ["Indication", "Constipation induite par les opioïdes chez l’adulte insuffisamment soulagé par un laxatif."],
        ["Posologie", "La dose recommandée est de 25 mg une fois par jour. Vérifier la fonction rénale et les interactions avant de valider la dose."],
        ["Vigilance", "Rechercher une obstruction digestive et vérifier les médicaments associés qui modifient l’activité du CYP3A4. Le traitement s’arrête avec l’opioïde."],
      ],
    },
    "medrogestone": {
      brand: "Colprone 5 mg", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/69346531/extrait",
      points: [
        ["Indication", "Progestatif utilisé dans certaines affections gynécologiques. Le schéma dépend de l’indication. Colprone ne constitue pas une contraception fiable."],
        ["Vigilance", "Le méningiome actuel ou passé est une contre-indication. Le risque augmente notamment avec la durée d’exposition."],
        ["Délivrance", "Vérifier la mention requise sur l’ordonnance ou, au-delà d’un an de traitement, l’attestation annuelle d’information cosignée. Le RCP précise le suivi par IRM."],
      ],
    },
    "tixocortol": {
      brand: "Pivalone 1 %", url: "https://base-donnees-publique.medicaments.gouv.fr/medicament/65832411/extrait",
      points: [
        ["Indication", "Corticoïde local nasal pour certaines rhinites, dont la rhinite allergique."],
        ["Administration", "Uniquement par voie nasale. La notice montre comment préparer la pompe et utiliser l’embout."],
        ["Au comptoir", "Identifier le produit et sa voie. Relire le RCP pour la fréquence et les précautions de cette présentation avant d’expliquer son usage."],
      ],
    },
  };
  // BDPM, fichier des spécialités publié le 30 novembre 2026.
  const specialitesExercices = {
    "acetylsalicylate de lysine equivalent aspirine + metoclopramide": [["61751232", "MIGPRIV, poudre pour solution buvable en sachet", "poudre pour solution buvable", "orale"]],
    "acide folique": [["64732689", "SPECIAFOLDINE 0,4 mg, comprimé", "comprimé", "orale"]],
    "allium cepa": [["60881995", "ALLIUM CEPA BOIRON, degré de dilution compris entre 2CH et 30CH ou entre 4DH et 60DH", "comprimé et solution(s) et granules et poudre et pommade", "cutanée;orale;sublinguale"]],
    "amantadine": [["67703803", "MANTADIX 100 mg, capsule", "capsule", "orale"]],
    "baclofene": [["60304050", "LIORESAL 10 mg, comprimé sécable", "comprimé sécable", "orale"]],
    "calcifediol": [["68280975", "DEDROGYL 15 mg/100 ml, solution buvable en gouttes", "solution buvable en gouttes", "orale"]],
    "calcium": [["68756577", "CALCIDOSE 500, poudre pour suspension buvable en sachet", "poudre pour suspension buvable", "orale"]],
    "calcium + cholecalciferol": [["61817860", "CALCIDOSE VITAMINE D3 500 mg/400 UI, poudre pour solution buvable en sachet", "poudre pour solution buvable", "orale"]],
    "chlorhexidine": [["67960413", "ELUDRILPERIO 0,20 %, solution pour bain de bouche", "solution pour bain de bouche", "voie buccale autre"]],
    "chondroitine": [["67545424", "CHONDROSULF 400 mg, gélule", "gélule", "orale"]],
    "ezetimibe + atorvastatine": [["69289176", "LIPTRUZET 10 mg/20 mg, comprimé pelliculé", "comprimé pelliculé", "orale"]],
    "fidaxomicine": [["61973350", "DIFICLIR 200 mg, comprimé pelliculé", "comprimé pelliculé", "orale"]],
    "filgrastim": [["69908842", "NIVESTIM 48 MU/0,5 ml, solution injectable/pour perfusion", "solution injectable ou pour perfusion", "intraveineuse;sous-cutanée"]],
    "fludrocortisone": [["64199305", "FLUCORTAC 50 microgrammes, comprimé sécable", "comprimé sécable", "orale"]],
    "fluticasone + salmeterol": [["60569419", "SERETIDE DISKUS 500 microgrammes/50 microgrammes/dose, poudre pour inhalation en récipient unidose", "poudre pour inhalation", "inhalée"], ["61073237", "SERETIDE 250 microgrammes/25 microgrammes/dose, suspension pour inhalation en flacon pressurisé avec valve doseuse", "suspension pour inhalation", "inhalée"]],
    "helicidine": [["61404858", "HELICIDINE 10 POUR CENT SANS SUCRE, sirop édulcoré à la saccharine sodique et au maltitol liquide", "sirop", "orale"]],
    "imiquimod": [["66916232", "ALDARA 5 %, crème", "crème", "cutanée"]],
    "lidocaine prilocaine": [["63396602", "EMLA 5 POUR CENT, crème", "crème", "cutanée"]],
    "macrogol": [["69298346", "FORLAX 10 g, poudre pour solution buvable en sachet", "poudre pour solution buvable", "orale"]],
    "magnesium": [["68633852", "MAG 2 100 mg, comprimé", "comprimé", "orale"], ["64801797", "MAG 2 SANS SUCRE 122 mg, solution buvable en ampoule édulcoré à la saccharine sodique", "solution buvable", "orale"], ["64799780", "MAG 2, poudre pour solution buvable en sachet", "poudre pour solution buvable", "orale"]],
    "medrogestone": [["69346531", "COLPRONE 5 mg, comprimé", "comprimé", "orale"]],
    "melatonine": [["64061763", "SLENYTO 1 mg, comprimé à libération prolongée", "comprimé à libération prolongée", "orale"]],
    "metformine + sitagliptine": [["66010671", "JANUMET 50 mg/1000 mg, comprimé pelliculé", "comprimé pelliculé", "orale"]],
    "moclobemide": [["62439997", "MOCLAMINE 150 mg, comprimé pelliculé sécable", "comprimé pelliculé sécable", "orale"]],
    "naloxegol": [["62964361", "MOVENTIG 25 mg, comprimé pelliculé", "comprimé pelliculé", "orale"]],
    "nefopam": [["62580656", "ACUPAN 20 mg/2 mL, solution injectable", "solution injectable", "intramusculaire;intraveineuse"]],
    "nicotine": [["62155071", "NICOPATCHLIB 21 mg/24 heures, dispositif transdermique", "dispositif", "transdermique"]],
    "oxomemazine": [["62982231", "TOPLEXIL 0,33 mg/ml, sirop", "sirop", "orale"]],
    "paracetamol + codeine": [["66003374", "DAFALGAN CODEINE, comprimé pelliculé", "comprimé pelliculé", "orale"], ["61109911", "DAFALGAN CODEINE, comprimé effervescent sécable", "comprimé effervescent(e) sécable", "orale"]],
    "sacubitril + valsartan": [["61816438", "ENTRESTO 49 mg/51 mg, comprimé pelliculé", "comprimé pelliculé", "orale"]],
    "tixocortol": [["65832411", "PIVALONE 1 POUR CENT, suspension nasale", "suspension", "nasale"]],
    "tolcapone": [["67077388", "TASMAR 100 mg, comprimé pelliculé", "comprimé pelliculé", "orale"]],
    "vitamine a": [["62869109", "A 313 50 000 U.I., capsule molle", "capsule molle", "orale"]],
    "vitamine b12 gerda": [["61247741", "VITAMINE B12 GERDA 250 microgrammes, comprimé sécable", "comprimé sécable", "orale"], ["65647512", "VITAMINE B12 GERDA 1000 µg/4 ml, solution injectable (IM) et buvable", "solution injectable et buvable", "intramusculaire;orale"]],
    "vitamine e": [["67657448", "TOCO 500 mg, capsule molle", "capsule molle", "orale"]],
    "vitamines b1 b6": [["67202735", "VITAMINE B1 B6 BAYER, comprimé pelliculé", "comprimé pelliculé", "orale"]],
  };
  function liensMedsSujet(id) {
    const items = medsExercices.bySubject.get(id);
    return items?.size ? `<section class="card stack"><h2>Médicaments à réviser</h2>
      <div class="wrap">${[...items].sort((a, b) => a.name.localeCompare(b.name, "fr")).map(item => `<button class="chip" data-a="med-exercice" data-id="${esc(item.key)}">${esc(item.name)}</button>`).join("")}</div></section>` : "";
  }
  const medsParDrug = new Map([...medsExercices.catalog.values()].filter(item => item.drug).map(item => [item.drug, item]));
  const repertoireMedicaments = [...new Set([...medsExercices.entries, ...medsParDrug.values()])].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const classeParMedicament = new Map(repertoireMedicaments
    .filter(item => item.classe && FI[item.classe]).map(item => [item.key, item.classe]));
  for (const [id, spe, nom, , meca] of NOUVELLES_CLASSES_MEDICAMENTS) {
    FI[id] = { id, spe, nom, meca, mols: [], drugs: [], nouvelle: true };
  }
  for (const [id, keys] of [...Object.entries(RATTACHEMENTS_MEDICAMENTS),
    ...NOUVELLES_CLASSES_MEDICAMENTS.map(([id, , , keys]) => [id, keys])]) {
    for (const key of keys) classeParMedicament.set(key, id);
  }
  const membresParClasse = new Map();
  for (const item of repertoireMedicaments) {
    const id = classeParMedicament.get(item.key);
    if (!membresParClasse.has(id)) membresParClasse.set(id, []);
    membresParClasse.get(id).push(item);
  }
  const specialitesCourtes = item => [...new Set([...(item.names || [])])]
    .filter(name => norm(name) !== norm(item.name) && !/\d|\+|dci|generiques/i.test(name)).slice(0, 5);
  for (const [id, membres] of membresParClasse) {
    const f = FI[id];
    if (!f) continue;
    const listed = new Set(molsDe(f).map(([name]) => norm(name)));
    const extras = membres.filter(item => !listed.has(norm(item.name)))
      .map(item => [item.name, specialitesCourtes(item).join(", ")]);
    FI[id] = { ...f, mols: [...f.mols, ...(extras.length && f.mols.some(row => row.length === 1) ? [["Autres molécules et associations"]] : []), ...extras],
      drugs: [...new Set([...f.drugs, ...membres.map(item => item.drug).filter(Boolean)])] };
  }
  const classesRecherche = Object.values(FI).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const corrigesParOrdonnance = new Map(ENTRAINEMENT.groupes.ed.flatMap(([label, ids]) => ids.map(id => [id, label])));
  const correctionsParClasse = new Map();
  for (const item of repertoireMedicaments) {
    const id = classeParMedicament.get(item.key);
    for (const { subject, lines } of item.uses.values()) {
      if (!corrigesParOrdonnance.has(subject.id) || !lines.length) continue;
      for (const p of subject.problemes || []) {
        if (!p.conduite || !["verifie", "partiel"].includes(p.statut) || !lines.some(l => (p.cle || p.lignes).includes(l.id))) continue;
        if (!correctionsParClasse.has(id)) correctionsParClasse.set(id, new Map());
        correctionsParClasse.get(id).set(subject.id + ":" + p.id, { p, subject });
      }
    }
  }
  function rappelsCorrections(f) {
    const notes = REMARQUES_CLASSES_MEDICAMENTS[f.id] || [];
    const cas = [...(correctionsParClasse.get(f.id)?.values() || [])]
      .sort((a, b) => (a.p.priorite || 3) - (b.p.priorite || 3) || Number(b.p.statut === "verifie") - Number(a.p.statut === "verifie"));
    if (!notes.length && !cas.length) return "";
    return `<section class="fsec stack"><h2>À retenir en analyse d’ordonnance</h2>
      ${notes.map(([source, title, conseil, url]) => `<article class="card stack"><h3>${esc(title)}</h3><p>${fmt(conseil)}</p>
        <p class="small">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(source)}</a>` : esc(source)}</p></article>`).join("")}
      ${cas.length ? `<details class="card stack"><summary>${cas.length} remarque${cas.length === 1 ? "" : "s"} issue${cas.length === 1 ? "" : "s"} des corrections d’ED</summary>
        ${cas.map(({p, subject}) => `<article class="stack"><h3><mark>${esc(p.titre)}</mark></h3>${p.mecanisme?.length ? ulf(p.mecanisme) : ""}
          <p><strong>Conduite dans ce cas</strong> · ${fmt(p.conduite)}</p>
          <p class="small">${esc(corrigesParOrdonnance.get(subject.id))} · ${statut(p.statut)} ${sources(p.sources || [])}</p></article>`).join("")}
        </details>` : ""}</section>`;
  }
  function presentationsMedicament(item, openFirst) {
    const rows = IDENTITES_MEDICAMENTS[item.key] || [];
    const programmed = new Set(rows.map(row => row[0]));
    const other = new Map((specialitesExercices[item.key] || []).map(row => [row[0], row]));
    for (const [cis, [id, name, route]] of item.specialites || []) {
      if (!other.has(cis)) other.set(cis, [id, name, "", route]);
    }
    const renderRows = rows.map(([cis, name, form, route, substances, conditions, commercialisation], index) =>
      `<details class="card stack"${openFirst && index === 0 ? " open" : ""}><summary>${esc(name)}</summary>
        <div class="stack">${dlf([["Forme", form], ["Voie", route], ["Statut de la présentation", commercialisation]].filter(([, value]) => value))}
          ${substances.length ? `<div><h3>Composition et dosage</h3>${ulf(substances.map(([substance, amount, unit]) => [substance, amount, unit].filter(Boolean).join(" · ")))}</div>` : ""}
          ${conditions.length ? `<div><h3>Prescription et délivrance</h3>${ulf(conditions)}</div>` : ""}
          <p><a href="https://base-donnees-publique.medicaments.gouv.fr/medicament/${cis}/extrait" target="_blank" rel="noopener">RCP et notice de cette présentation</a></p></div></details>`);
    for (const [cis, name, form, route] of other.values()) if (!programmed.has(cis)) {
      renderRows.push(`<p><a href="https://base-donnees-publique.medicaments.gouv.fr/medicament/${cis}/extrait" target="_blank" rel="noopener">${esc(name)}</a>
        <span class="small">${[form, route].filter(Boolean).map(esc).join(" · ")}</span></p>`);
    }
    return renderRows.length ? `<section class="stack"><h2>Exemples de présentations et sources</h2>${renderRows.join("")}
      <p class="small">Base de données publique des médicaments, édition du 30 novembre 2026.</p></section>` : "";
  }
  function ficheClasseAjoutee(f) {
    const rubriques = [
      ["Indications", /^indication/i],
      ["Posologies et administration", /^posologie|^administration/i],
      ["Contre-indications et interactions", /^contre-indication|^interaction/i],
      ["Effets indésirables et surveillance", /^effet|^surveillance|^vigilance/i],
      ["Conseils de délivrance", /^conseil|^au comptoir|^délivrance/i],
    ];
    const membres = membresParClasse.get(f.id) || [];
    const points = membres.flatMap(item => {
      if (item.name === S.hl) return [];
      const fiche = FICHES_INDIVIDUELLES[item.key] || noticesExercices[item.key];
      return (fiche?.points || []).map(([label, point]) => [item.name, label, point]);
    });
    return `<section class="fsec mols0"><h2>Molécules de la classe</h2>${tabMols(f)}</section>
      ${f.meca ? `<section class="fsec"><h2>Mécanisme</h2><p>${fmt(f.meca)}</p></section>` : ""}
      ${rubriques.map(([titre, pattern]) => {
        const lignes = points.filter(([, label]) => pattern.test(label)).map(([nom, , point]) => [nom, point]);
        return lignes.length ? `<section class="fsec"><h2>${titre}</h2>${specs(lignes)}</section>` : "";
      }).join("")}`;
  }
  function detailsMolecules(f, selected = false) {
    const membres = (membresParClasse.get(f.id) || []).filter(item => (item.name === S.hl) === selected);
    if (!membres.length) return "";
    return `<section class="fsec stack"><h2>${selected ? "Médicament recherché" : "Points propres aux molécules"}</h2>
      ${membres.map(item => {
        const med = D.DRUGS[item.drug], notice = noticesExercices[item.key], summary = FICHES_INDIVIDUELLES[item.key];
        const presentations = presentationsMedicament(item, false);
        if (!med && !notice && !summary && !item.product && !presentations) return "";
        return `<details class="card stack" ${S.hl === item.name ? "open" : ""}><summary>${esc(item.name)}</summary>
          <div class="stack">${med ? fiche(item.drug) : ""}
          ${item.product ? encartProduits([item.product]) : ""}
          ${[summary, notice].filter(Boolean).map(data => `<section class="stack">${data.brand ? `<h3>${esc(data.brand)}</h3>` : ""}
            ${dlf(data.points)}${data.url ? `<p><a href="${esc(data.url)}" target="_blank" rel="noopener">RCP ou notice</a></p>` : ""}</section>`).join("")}
          ${presentations}</div></details>`;
      }).join("")}</section>`;
  }
  const medsFiltres = () => {
    const query = cleMedicament(S.q.trim());
    const withoutDose = cleMedicament(S.q.replace(/\b\d+(?:[., ]\d+)?\s*(?:mg|[µμu]g|g|ml|ui|%)\s*/gi, " "));
    const exact = term => cleMedicament(term) === query || cleMedicament(term) === withoutDose;
    const matches = term => {
      const label = cleMedicament(term);
      const compact = label.replace(/[ +]/g, "");
      return [query, withoutDose].some(q => {
        const joined = q.replace(/[ +]/g, "");
        return q && (label.includes(q) || (joined && compact.includes(joined)));
      });
    };
    return classesRecherche.flatMap(f => {
      if (!query) return [{ f, hits: [] }];
      const hits = new Set(molsDe(f).filter(([name, brands]) => matches(name) || matches(brands)).map(([name]) => name));
      const primary = [];
      for (const item of membresParClasse.get(f.id) || []) {
        const terms = [item.name, ...item.names, ...(IDENTITES_MEDICAMENTS[item.key] || []).map(row => row[1])];
        if (terms.some(exact)) primary.push(item.name);
        else if (terms.some(matches)) hits.add(item.name);
      }
      return hits.size || primary.length || matches(f.nom + " " + (f.sous || ""))
        ? [{ f, hits: [...new Set([...primary, ...hits])], exact: primary.length > 0 }] : [];
    }).sort((a, b) => Number(!!b.exact) - Number(!!a.exact));
  };
  const carteFiche = ({ f, hits }) => {
    const ms = molsDe(f);
    return `<button class="card tap" data-a="cls-open" data-id="${f.id}"${hits.length ? ` data-med="${esc(hits[0])}"` : ""}>
      <span class="grow stack"><b>${esc(f.nom)}</b><span class="small">${esc(hits.length ? hits.slice(0, 3).join(" · ") : ms.slice(0, 4).map(x => x[0]).join(", ") + (ms.length > 4 ? "…" : ""))}</span></span>
      <span class="nmol">${ms.length}</span></button>`;
  };
  const medsListe = () => {
    const classes = medsFiltres();
    if (!classes.length) return `<p class="muted">Aucune fiche ne correspond à la recherche.</p>`;
    return D.SPE.map(([s, nom]) => {
      const r = classes.filter(({f}) => f.spe === s);
      return r.length ? `<section class="stack"><h2>${esc(nom)}</h2>${r.map(carteFiche).join("")}</section>` : "";
    }).join("");
  };
  const retour = (a, t) => `<button class="back" data-a="${a}">${ic("retour").replace("<svg", '<svg width="18" height="18"')} ${esc(t)}</button>`;
  const entrainement = (ids) => D.ORDOS.filter((o) => o.lignes.some((l) => ids.includes(l.drug))).map((o) => `<button class="chip" data-a="ordo-open" data-id="${o.id}">Ordonnance : ${esc(o.titre)}</button>`).concat(D.CAS.filter((c) => c.drugs.some((d) => ids.includes(d))).map((c) => `<button class="chip" data-a="cas-open" data-id="${c.id}">Cas : ${esc(c.titre)}</button>`));
  function vMeds() {
    if (S.cls) {
      const f = FI[S.cls], ou = entrainement(f.drugs), nc = toutesCartes().filter((x) => f.drugs.includes(x.drug)).length;
      const spe = (D.SPE.find((x) => x[0] === f.spe) || [0, ""])[1];
      return `<div>${retour("cls-close", "Médicaments")}<h1>${esc(f.nom)}</h1><p class="muted">${esc(spe)}${f.sous ? " · " + esc(f.sous) : ""}</p></div>
      ${nc ? `<button class="btn block" data-a="cartes-cls" data-id="${f.id}">${ic("cartes").replace("<svg", '<svg width="18" height="18" style="vertical-align:-3px"')} Cartes liées (${nc})</button>` : ""}
      
      ${S.hl ? detailsMolecules(f, true) : ""}
      ${f.nouvelle ? ficheClasseAjoutee(f) : ficheClasse(f)}
      ${rappelsCorrections(f)}${detailsMolecules(f)}${ou.length ? `<section class="stack"><h3>Pour s'entraîner</h3><div class="wrap">${ou.join("")}</div></section>` : ""}`;
    }
    return `<header><h1>Médicaments</h1></header>
    <input type="search" id="recherche" data-i="med-q" placeholder="Classe, molécule ou nom commercial (Prolia, Triatec…)" value="${esc(S.q)}" aria-label="Rechercher une classe, une molécule ou un nom commercial">
    <div class="stack" id="liste-meds">${medsListe()}</div>`;
  }

  /* ---------- Révisions ---------- */
  const fmtJ = (n) => (n <= 0 ? "ce jour" : n === 1 ? "1 jour" : n < 30 ? n + " jours" : Math.round(n / 30) + " mois");
  function vRev() {
    const r = S.rev;
    const retour = r.seul ? "À revoir" : "Accueil";
    const ecrire = `<label class="stack" for="rev-reponse">Ta réponse (facultatif)<textarea id="rev-reponse" data-i="rev-reponse" rows="3" placeholder="Écris les mots-clés ou réponds à voix haute.">${esc(r.reponse)}</textarea></label>`;
    const maReponse = r.reponse?.trim() ? `<p class="copie-texte"><b>Ta réponse</b><br>${esc(r.reponse)}</p>` : "";
    const tete = `<div><button class="back" data-a="rev-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} ${retour}</button><h1>${r.daily ? "Séance du jour" : "Révisions"}</h1></div>`;
    if (!r.file.length) return `${tete}<section class="card stack"><h2>${r.fait ? "Séance terminée" : "Rien à réviser aujourd'hui"}</h2><p class="muted">${r.fait ? `${r.fait} réponse${r.fait > 1 ? "s" : ""} enregistrée${r.fait > 1 ? "s" : ""}. Les cartes reviendront au bon moment.` : "Les prochaines cartes arriveront à leur date."}</p></section><button class="btn block" data-a="rev-close">Retour · ${retour}</button>`;
    const current = r.file[0];
    if (r.daily && current.startsWith("pec:")) {
      const card = pecRecallCatalog().cards.get(current.slice(4));
      const intervals = pecIntervals(store.pecRecall?.[card.id]);
      return `${tete}<p class="muted">${r.fait + 1} / ${r.fait + r.file.length} · ${esc(card.path.join(" › "))}</p>
        <section class="flash"><p class="q">${esc(card.title)}</p>${r.montre ? `<div class="r pec-content">${maReponse}${pecRecallAnswer(card)}</div>` : ""}</section>
        ${r.montre ? `<div class="notes4">${PEC_GRADES.map((label, grade) => `<button data-a="seance-pec-note" data-g="${grade}">${label}<span>${pecTimeLabel(intervals[grade])}</span></button>`).join("")}</div>` :
          ecrire + '<button class="btn primary block" data-a="rev-montrer">Voir la réponse</button>'}`;
    }
    const c = toutesCartes().find((x) => x.id === current);
    if (!c) { r.file.shift(); return vRev(); }
    const pv = C.FSRS.preview(store.cards[c.id], day());
    return `${tete}<p class="muted">${r.daily ? `${r.fait + 1} / ${r.fait + r.file.length}` : `Encore ${r.file.length} carte${r.file.length > 1 ? "s" : ""}`} · ${c.miniOrdo ? "Mini-ordonnance" : esc(D.NOTIONS[c.notion] || "Mes cartes")}</p>
    <section class="flash"><p class="q">${esc(c.recto)}</p>${r.montre ? `<div class="r">${maReponse}${verso(c)}${c.sources?.length ? `<p class="small">${sources(c.sources)}</p>` : ""}${exempleOrdo(c)}</div>` : ""}</section>
    ${r.montre ? `<div class="notes4">${[["À revoir", 1], ["Difficile", 2], ["Correct", 3], ["Facile", 4]].map(([t, g]) => `<button data-a="rev-note" data-g="${g}">${t}<span>${g === 1 && !r.daily && !r.seul ? "tout de suite" : fmtJ(pv[g - 1])}</span></button>`).join("")}</div><p class="small">À revoir si un point essentiel manque. Difficile si tu as hésité ou oublié un détail. Correct si tu as retrouvé les points clés. Facile si tu les as retrouvés sans hésiter. <button class="lien" data-a="carte-edit" data-id="${c.id}">Modifier cette carte</button></p>` : ecrire + '<button class="btn primary block" data-a="rev-montrer">Voir la réponse</button>'}`;
  }

  /* ---------- Cartes : parcourir, trier, modifier, ajouter ---------- */
  const etatCarte = (c) => {
    const k = store.cards[c.id];
    if (store.susp[c.id]) return { code: "susp", txt: "Suspendue", ord: 1e9, d: 0 };
    if (!k || !k.reps) return { code: "nouv", txt: "Nouvelle", ord: 1e8, d: 0 };
    const j = k.due - day();
    return { code: j <= 0 ? "due" : "appr", txt: j <= 0 ? "À réviser" : "Dans " + fmtJ(j), ord: j, d: k.d };
  };
  const ETATS = [["toutes", "Toutes"], ["due", "À réviser"], ["nouv", "Nouvelles"], ["appr", "Apprises"], ["susp", "Suspendues"], ["perso", "Mes cartes"]];
  function cartesFiltrees() {
    const f = S.cartes, q = f.q.trim().toLowerCase();
    const l = toutesCartes().map((c) => ({ c, e: etatCarte(c) })).filter(({ c, e }) =>
      (!f.drug || (f.drug.indexOf("cls:") === 0 ? FI[f.drug.slice(4)].drugs.includes(c.drug) : c.drug === f.drug)) && (f.etat === "toutes" || (f.etat === "perso" ? c.perso : e.code === f.etat)) &&
      (!q || (c.recto + " " + c.cle + " " + pointsVersTexte(c.points) + " " + (D.NOTIONS[c.notion] || "") + " " + (c.drug ? D.DRUGS[c.drug].dci : "")).toLowerCase().includes(q)));
    const tri = { echeance: (a, b) => a.e.ord - b.e.ord, notion: (a, b) => (D.NOTIONS[a.c.notion] || "").localeCompare(D.NOTIONS[b.c.notion] || "", "fr"), difficulte: (a, b) => b.e.d - a.e.d, medicament: (a, b) => (a.c.drug || "zz").localeCompare(b.c.drug || "zz", "fr") }[f.tri];
    if (tri) l.sort(tri);
    f.ids = l.map((x) => x.c.id);
    return l;
  }
  const listeCartes = () => { const l = cartesFiltrees(); return `<p class="small">${l.length} carte${l.length > 1 ? "s" : ""}</p>` + (l.length ? l.map(({ c, e }) => `<button class="card tap carte-l" data-a="carte-open" data-id="${c.id}"><span class="grow stack" style="gap:5px"><span style="font-weight:600">${esc(c.recto)}</span><span class="wrap"><span class="chip e-${e.code}">${e.txt}</span><span class="chip">${esc(D.NOTIONS[c.notion] || "Mes cartes")}</span>${c.perso ? `<span class="chip">Ma carte</span>` : c.modifiee ? `<span class="chip">Modifiée</span>` : ""}</span></span></button>`).join("") : `<p class="muted">Aucune carte ne correspond à ces filtres.</p>`); };
  function vCartes() {
    const f = S.cartes;
    if (f.edit) {
      const e = f.edit, opt = (v, t, cur) => `<option value="${v}" ${v === cur ? "selected" : ""}>${esc(t)}</option>`;
      return `<div><button class="back" data-a="carte-cancel">${ic("retour").replace("<svg", '<svg width="18" height="18"')} Annuler</button><h1>${e.id ? "Modifier la carte" : "Nouvelle carte"}</h1></div>
      <div class="stack champ"><label for="ce-recto">Question</label><textarea id="ce-recto" data-i="ce-recto" placeholder="Une question précise, qui annonce ce qu'on attend">${esc(e.recto)}</textarea></div>
      <div class="stack champ"><label for="ce-cle">Réponse clé</label><input type="text" id="ce-cle" data-i="ce-cle" value="${esc(e.cle)}" placeholder="Ce qu'il faut retenir en premier"></div>
      <div class="stack champ"><label for="ce-details">Détails, un par ligne</label><textarea id="ce-details" data-i="ce-details" style="min-height:130px" placeholder="Mécanisme : inhibition du CYP3A4">${esc(e.details)}</textarea><p class="small">Écrivez « Libellé : texte » pour créer une ligne titrée. Entourez de deux astérisques **ce qu'il faut mettre en valeur**.</p></div>
      <div class="stack champ"><label for="ce-notion">Notion</label><select id="ce-notion" data-i="ce-notion">${Object.keys(D.NOTIONS).map((n) => opt(n, D.NOTIONS[n], e.notion)).join("")}</select></div>
      <div class="stack champ"><label for="ce-drug">Médicament lié</label><select id="ce-drug" data-i="ce-drug">${opt("", "Aucun", e.drug)}${Object.keys(D.DRUGS).map((n) => opt(n, D.DRUGS[n].dci, e.drug)).join("")}</select></div>
      ${e.err ? `<p class="erreur" role="alert">${esc(e.err)}</p>` : ""}
      <button class="btn primary block" data-a="carte-save">Enregistrer la carte</button>`;
    }
    if (f.ouvert) {
      const c = toutesCartes().find((x) => x.id === f.ouvert);
      if (!c) { f.ouvert = null; return vCartes(); }
      if (!f.ids.includes(c.id)) cartesFiltrees();
      const e = etatCarte(c), k = store.cards[c.id], i = f.ids.indexOf(c.id);
      return `<div><button class="back" data-a="carte-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} Cartes</button><p class="small">${i >= 0 ? `Carte ${i + 1} sur ${f.ids.length}` : ""}</p></div>
      <section class="flash"><p class="q">${esc(c.recto)}</p><div class="r">${verso(c)}${exempleOrdo(c)}</div></section>
      <div class="row"><button class="btn grow" data-a="carte-nav" data-d="-1">Précédente</button><button class="btn grow" data-a="carte-nav" data-d="1">Suivante</button></div>
      <div class="wrap"><span class="chip e-${e.code}">${e.txt}</span><span class="chip">${esc(D.NOTIONS[c.notion] || "Mes cartes")}</span>${c.drug ? `<button class="chip" data-a="med-open" data-id="${c.drug}">Fiche ${esc(D.DRUGS[c.drug].dci)}</button>` : ""}${k && k.reps ? `<span class="chip">${k.reps} révision${k.reps > 1 ? "s" : ""}, ${k.lapses} oubli${k.lapses > 1 ? "s" : ""}</span>` : ""}</div>
      <div class="wrap"><button class="btn" data-a="carte-edit" data-id="${c.id}">Modifier</button><button class="btn" data-a="carte-susp" data-id="${c.id}">${store.susp[c.id] ? "Réactiver" : "Suspendre"}</button>${c.modifiee ? `<button class="btn ghost" data-a="carte-reset" data-id="${c.id}">Rétablir l'original</button>` : ""}${c.perso ? `<button class="btn ghost" data-a="carte-del">Supprimer</button>` : ""}</div>
      ${f.suppr ? `<p class="erreur" role="alert">Cette carte et son historique seront supprimés.</p><div class="row"><button class="btn primary" data-a="carte-del-ok" data-id="${c.id}">Supprimer</button><button class="btn ghost" data-a="carte-del-non">Annuler</button></div>` : ""}`;
    }
    const tris = [["echeance", "Échéance"], ["notion", "Notion"], ["medicament", "Médicament"], ["difficulte", "Difficulté"]];
    return `<header class="row"><div class="grow"><h1>Cartes</h1><p class="muted">Parcourir, modifier, ajouter.</p></div><button class="btn primary" data-a="carte-new">Nouvelle</button></header>
    <input type="search" id="carte-q" data-i="carte-q" placeholder="Rhabdomyolyse, apixaban, kaliémie" value="${esc(f.q)}" aria-label="Rechercher dans les cartes">
    ${f.drug ? `<div class="wrap"><span class="chip">${f.drug.indexOf("cls:") === 0 ? "Classe : " + esc(FI[f.drug.slice(4)].nom) : "Médicament : " + esc(D.DRUGS[f.drug].dci)}</span><button class="chip" data-a="cartes-drug-clear">Voir toutes les cartes</button></div>` : ""}
    <div class="wrap">${ETATS.map(([k, t]) => `<button class="chip" data-a="cartes-etat" data-e="${k}" aria-pressed="${f.etat === k}">${t}</button>`).join("")}</div>
    <div class="row"><label class="small" for="carte-tri">Trier par</label><select id="carte-tri" data-i="carte-tri" class="grow">${tris.map(([k, t]) => `<option value="${k}" ${f.tri === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <section class="stack" id="liste-cartes">${listeCartes()}</section>`;
  }

  /* ---------- Révisions ciblées ---------- */
  function reprisesCiblees() {
    return ENTRAINEMENT.reprises(store, DV()).map(({ notion, erreurs }) => {
      const ordoRatee = erreurs.find(x => x.essai?.kind === "ordo")?.essai;
      const casRate = erreurs.find(x => x.essai?.kind === "cas")?.essai;
      const carteRatee = erreurs.find(x => x.carte)?.carte;
      const copie = erreurs.find(x => x.copie)?.copie;
      const sujetRate = ordoRatee?.id || copie?.sujet;
      const ordos = D.ORDOS.filter(o => o.problemes.some(p => p.notion === notion && p.statut === "verifie"));
      const cas = D.CAS.filter(c => c.notion === notion && c.statut === "verifie");
      const alternative = ordos.find(o => o.id !== sujetRate && !dernier("ordo", o.id)) ||
        ordos.find(o => o.id !== sujetRate);
      const autreCas = cas.find(c => c.id !== casRate?.id && c.id !== copie?.sujet);
      const carte = carteRatee || cartesActives().find(c => c.notion === notion);
      const exercice = alternative ? [ "ordo-open", alternative.id, "Appliquer dans une ordonnance" ]
        : autreCas ? [ "cas-open", autreCas.id, "Appliquer dans un cas" ]
        : ordoRatee ? [ "ordo-open", ordoRatee.id, "Reprendre l’ordonnance" ]
        : casRate ? [ "cas-open", casRate.id, "Reprendre le cas" ]
        : copie ? [ "epreuve-copie", cleCopie(copie.mode, copie.sujet), "Relire ma copie" ] : null;
      const boutons = [carte && ["revoir-carte", carte.id, "Revoir une carte"], exercice].filter(Boolean);
      return { notion, boutons };
    }).filter(element => element.boutons.length);
  }

  function cartesARevoir(reprises) {
    return reprises.map(({ notion, boutons }) => `<article class="card stack"><b>${esc(D.NOTIONS[notion])}</b>
      <div class="wrap">${boutons.map(([action, id, label]) => `<button class="chip" data-a="${action}" data-id="${esc(id)}">${label}</button>`).join("")}</div></article>`).join("");
  }

  function vProgres() {
    const reprises = reprisesCiblees(), o = S.outil || {};
    return `<header><button class="back" data-a="tab" data-t="accueil">‹ Accueil</button><h1>À revoir</h1></header>
    ${reprises.length ? `<section class="stack">${cartesARevoir(reprises)}</section>` : `<section class="card stack"><p>Aucune notion signalée dans tes dernières réponses. Après une carte difficile ou un exercice, reviens ici pour choisir quoi reprendre.</p><button class="btn ghost" data-a="tab" data-t="accueil">Aller à l’accueil</button></section>`}
    <section class="card stack"><h2>Sauvegarde</h2>
      <p class="muted">${etatNuage === "ok" ? "Votre progression est enregistrée dans votre compte, à chaque réponse. Vous la retrouvez en rouvrant l'application, sur n'importe quel appareil connecté au même compte." : etatNuage === "attente" ? "Connexion à la sauvegarde en cours…" : etatNuage === "erreur" ? "Le dernier enregistrement dans votre compte a échoué. La progression reste sur cet appareil ; il sera retenté à la prochaine réponse." : stockageOk ? "Votre progression est enregistrée sur ce téléphone, à chaque réponse. Elle ne dépend d'aucun compte. Pour ne jamais la perdre, exportez-la régulièrement." : "Aucun enregistrement possible ici : la progression sera perdue en fermant la page."}</p>
      <p class="small">${dernierExport() ? "Dernier fichier exporté le " + new Date(dernierExport()).toLocaleDateString("fr-FR") + "." : "Aucun fichier exporté pour l'instant."} Exportez une fois par semaine : c'est la copie qui survit à un changement de téléphone.</p>
      <button class="btn primary block" data-a="sv-exporter">Exporter ma sauvegarde</button>
      <label class="btn block" for="sv-fichier" style="text-align:center">Restaurer depuis un fichier<input type="file" id="sv-fichier" accept=".json,application/json,text/plain" style="position:absolute;opacity:0;width:1px;height:1px"></label>
      <div class="wrap"><button class="btn ghost" data-a="sv-copier">Copier en texte</button><button class="btn ghost" data-a="sv-ouvrir">Coller un texte</button><button class="btn ghost" data-a="sv-reset">Tout effacer</button></div>
      ${o.msg ? `<p class="bandeau" role="status">${esc(o.msg)}</p>` : ""}
      ${o.mode === "copie" ? `<label class="small" for="sv-out">Copie automatique impossible ici. Sélectionnez ce texte et copiez-le.</label><textarea id="sv-out" readonly>${esc(JSON.stringify(store))}</textarea>` : ""}
      ${o.mode === "restaurer" ? `<label class="small" for="sv-in">Collez ici une sauvegarde copiée plus tôt.</label><textarea id="sv-in" data-i="sv-in"></textarea>${o.err ? `<p class="erreur" role="alert">${esc(o.err)}</p>` : ""}<button class="btn primary" data-a="sv-restaurer">Restaurer cette sauvegarde</button>` : ""}
      ${o.mode === "reset" ? `<p class="erreur" role="alert">Toute la progression sera effacée de cet appareil.</p><div class="row"><button class="btn primary" data-a="sv-reset-ok">Effacer</button><button class="btn ghost" data-a="sv-annuler">Annuler</button></div>` : ""}
    </section>
    <p class="bandeau">Outil de formation. Chaque donnée porte son statut et sa source ; le RCP et le jugement professionnel font foi.</p>`;
  }

  /* ---------- Exercices écrits (courriers, questions courtes, déprescription) et calculs de dose ---------- */
  const EXO = {
    courriers: { kind: "courrier", nom: "Courrier au médecin", titre: "Courriers", intro: "Écrivez au médecin, puis comparez avec le modèle et évaluez-vous sur la grille.", liste: () => D.COURRIERS, base: () => D.CRIT_BASE.map(([k, t]) => ["b-" + k, t]), baseNom: "Méthode (tous les courriers)", label: "Votre courrier", ph: "Pharmacie…, le…&#10;Objet :…&#10;Cher Confrère,&#10;Je me permets de vous contacter au sujet de…", modele: "Courrier modèle", notion: () => "courrier", retour: "Retour aux courriers" },
    qroc: { kind: "qroc", nom: "Questions courtes", titre: "Questions courtes", intro: "Répondez par écrit comme à l'oral, puis cochez les points clés présents dans votre réponse.", liste: () => D.QROC, base: () => [], label: "Votre réponse", ph: "Répondez en quelques lignes, avec les mots-clés attendus…", modele: "Réponse attendue", notion: (c) => c.notion, retour: "Retour aux questions" },
    depresc: { kind: "deprescription", nom: "Déprescription", titre: "Déprescription", intro: "Rédigez un protocole d'arrêt progressif, puis comparez avec le modèle et la grille.", liste: () => D.DEPRESC, base: () => D.CRIT_DEP.map(([k, t]) => ["p-" + k, t]), baseNom: "Méthode (tous les protocoles)", label: "Votre protocole", ph: "Pourquoi déprescrire…&#10;Accord du patient…&#10;Palier 1 :…", modele: "Protocole modèle", notion: () => "deprescription", retour: "Retour aux protocoles" },
    doses: { nom: "Calcul de dose" }
  };
  const VUES = [["ordos", "Analyse d'ordonnance"], ["courriers", EXO.courriers.nom], ["qroc", EXO.qroc.nom], ["depresc", EXO.depresc.nom], ["doses", EXO.doses.nom]];
  const basculeOrdo = () => `<div class="wrap" role="group" aria-label="Exercices">${VUES.map(([v, t]) => `<button class="chip" data-a="ordo-vue" data-v="${v}" aria-pressed="${(S.ordoVue || "ordos") === v}">${t}</button>`).join("")}</div>`;
  const crCourant = () => EXO[S.cr.t].liste().find((c) => c.id === S.cr.id);
  const crCriteres = (c) => EXO[S.cr.t].base().concat(c.crit);
  function vCrListe() {
    const e = EXO[S.ordoVue], L = e.liste();
    return `<header><h1>${e.titre}</h1><p class="muted">${e.intro}</p></header>${basculeOrdo()}
    <section class="stack">${L.map((c) => { const a = dernier(e.kind, c.id); return `<button class="card tap" data-a="cr-open" data-t="${S.ordoVue}" data-id="${c.id}"><span class="tile">${ic("ordonnances")}</span><span class="grow stack" style="gap:4px"><span style="font-weight:600">${esc(c.titre)}</span><span class="small">${c.dest ? esc(c.dest) + " · " : ""}${niv(c.niveau)}${a ? " · Dernier essai : " + Math.round(a.score / a.max * 100) + " %" : ""}</span></span>${ic("chevron")}</button>`; }).join("")}</section>
    <p class="small">${L.length} exercices. Chaque correction indique son statut et ses sources.</p>`;
  }
  function vCourrier() {
    const e = EXO[S.cr.t], c = crCourant(), k = S.cr, o = c.ordo ? D.ORDOS.find((x) => x.id === c.ordo) : null;
    const tete = `<header class="row"><button class="btn ghost" data-a="cr-close" aria-label="Retour">${ic("retour")}</button><div class="grow"><h1>${esc(c.titre)}</h1><p class="small">${c.dest ? "À : " + esc(c.dest) + " · " : ""}${niv(c.niveau)}</p></div></header>
      <section class="card stack"><h2>Situation</h2><p>${fmt(c.contexte)}</p>${o ? `<details><summary class="small">Voir l'ordonnance (${o.lignes.length} lignes)</summary><ul>${o.lignes.map((l) => `<li><b>${esc(l.libelle)}</b> : ${esc(l.poso)}</li>`).join("")}</ul></details>` : ""}<p><b>Consigne.</b> ${fmt(c.consigne)}</p></section>`;
    if (k.phase === "redaction") return `${tete}
      <section class="stack"><label for="cr-txt">${e.label}</label><textarea id="cr-txt" data-i="cr-txt" style="min-height:${e.kind === "qroc" ? 160 : 260}px" placeholder="${e.ph}">${esc(k.txt)}</textarea>
      ${k.err ? `<p class="erreur" role="alert">${esc(k.err)}</p>` : ""}<button class="btn primary block" data-a="cr-voir">Voir la correction et la grille</button></section>`;
    const crit = crCriteres(c), nb = e.base().length, n = crit.filter(([id]) => k.coche[id]).length;
    return `${tete}
      <section class="card stack"><h2>${e.label}</h2><div class="lettre">${k.txt.split("\n").map((x) => `<p>${esc(x) || "&nbsp;"}</p>`).join("")}</div></section>
      <section class="card stack"><h2>${e.modele}</h2><div class="lettre">${c.modele.map((x) => `<p>${fmt(x)}</p>`).join("")}</div>
        ${c.court ? `<h3>Version courte (messagerie sécurisée)</h3><p class="lettre">${fmt(c.court)}</p>` : ""}
        <p class="small">${statut(c.statut)} ${esc(c.note)}</p>${c.sources.length ? `<p class="small">${sources(c.sources)}</p>` : ""}</section>
      <section class="card stack"><h2>Grille d'auto-évaluation</h2><p class="small">Cochez ce que votre réponse contient vraiment.</p>
        ${nb ? `<h3>${e.baseNom}</h3><div class="stack" style="gap:6px">${crit.slice(0, nb).map(([id, t]) => critBtn(id, t)).join("")}</div><h3>Propre à ce cas</h3>` : ""}<div class="stack" style="gap:6px">${crit.slice(nb).map(([id, t]) => critBtn(id, t)).join("")}</div>
        <p><b>${n} / ${crit.length}</b> critères remplis.</p>
        ${k.saved ? `<p class="small" role="status">Enregistré. Le score compte dans la notion « ${esc(D.NOTIONS[e.notion(c)])} ».</p>` : `<button class="btn primary block" data-a="cr-save">Enregistrer mon auto-évaluation</button>`}</section>
      <section class="card stack"><h2>À retenir</h2><p>${fmt(c.retenir)}</p></section>
      ${e.kind === "courrier" && D.RAPPELS["lettre-prescripteur"] ? rappelCours("lettre-prescripteur") : ""}
      <button class="btn ghost block" data-a="cr-close">${e.retour}</button>`;
  }
  const critBtn = (id, t) => `<button class="crit" data-a="cr-crit" data-c="${id}" aria-pressed="${!!S.cr.coche[id]}"><span class="case">${S.cr.coche[id] ? ic("check") : ""}</span><span>${fmt(t)}</span></button>`;
  const nombre = (s) => { const x = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return isFinite(x) ? x : null; };
  const chiffre = (x) => String(x).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  function vDoses() {
    if (!S.dose) return `<header><h1>Calcul de dose</h1><p class="muted">De tête, sans calculatrice : comme au comptoir et à l'examen.</p></header>${basculeOrdo()}
      <section class="stack">${D.DOSES.map((x) => { const a = dernier("dose", x.id); return `<button class="card tap" data-a="dose-open" data-id="${x.id}"><span class="tile">${ic("ordonnances")}</span><span class="grow stack" style="gap:4px"><span style="font-weight:600">${esc(x.titre)}</span><span class="small">${a ? (a.score ? "Réussi" : "À refaire") : "Pas encore fait"}</span></span>${ic("chevron")}</button>`; }).join("")}</section>
      <p class="small">${D.DOSES.length} calculs. Chaque correction détaille le calcul mental.</p>`;
    const x = D.DOSES.find((y) => y.id === S.dose.id), k = S.dose;
    const tete = `<header class="row"><button class="btn ghost" data-a="dose-close" aria-label="Retour">${ic("retour")}</button><div class="grow"><h1>${esc(x.titre)}</h1></div></header>
      <section class="card stack"><p>${fmt(x.enonce)}</p></section>`;
    if (!k.fait) return `${tete}<section class="stack"><label for="dose-val">Votre réponse (${esc(x.u)})</label><input type="text" inputmode="decimal" id="dose-val" data-i="dose-val" value="${esc(k.val)}" autocomplete="off">
      ${k.err ? `<p class="erreur" role="alert">${esc(k.err)}</p>` : ""}<button class="btn primary block" data-a="dose-ok">Vérifier</button></section>`;
    const v = nombre(k.val), bon = Math.abs(v - x.r) <= x.tol;
    return `${tete}<section class="card stack" role="status"><h2>${bon ? "Juste" : "À revoir"}</h2><p>Votre réponse : <b>${chiffre(v)} ${esc(x.u)}</b> · Attendu : <b>${chiffre(x.r)} ${esc(x.u)}</b>${x.tol ? ` (à ${chiffre(x.tol)} près)` : ""}</p></section>
      <section class="card stack"><h2>Le calcul</h2><ol>${x.etapes.map((t) => `<li>${fmt(t)}</li>`).join("")}</ol>${x.src.length ? `<p class="small">${sources(x.src)}</p>` : ""}</section>
      <div class="row"><button class="btn ghost grow" data-a="dose-close">Tous les calculs</button>${D.DOSES.indexOf(x) < D.DOSES.length - 1 ? `<button class="btn primary grow" data-a="dose-open" data-id="${D.DOSES[D.DOSES.indexOf(x) + 1].id}">Calcul suivant</button>` : ""}</div>`;
  }

  /* ---------- Annales, ED et oral ---------- */
  const modesEpreuve = { calendrier: "Mes examens", annales: "Annales", ed: "ED et cas de cours", oral: "Oral de 6e année", perso: "Mes sujets" };
  const corpusOral = () => D.ORDOS.filter(o => o.lignes.length >= 4);
  const simulations = () => {
    store.simulations ??= { active: null, copies: {}, sujets: {} };
    store.simulations.sujets ??= {};
    return store.simulations;
  };
  const cleCopie = (mode, sujet) => mode + ":" + sujet;
  const sujetPour = (id) => id?.startsWith("perso-") ? simulations().sujets[id]
    : D.ORDOS.find(sujet => sujet.id === id) || D.CAS.find(sujet => sujet.id === id);
  const libelleSujet = (sujet, index) => sujet?.numeroED ? `Cas n°${sujet.numeroED}` : `Sujet ${index + 1}`;
  const informationsSujet = (mode, id) => {
    if (mode === "perso") {
      const sujet = sujetPour(id);
      return sujet ? { groupe: modesEpreuve.perso, libelle: sujet.titre } : null;
    }
    if (mode === "oral") {
      const index = corpusOral().findIndex(sujet => sujet.id === id);
      return index < 0 ? null : { groupe: modesEpreuve.oral, libelle: "Ordonnance " + (index + 1) };
    }
    for (const [groupe, ids] of ENTRAINEMENT.groupes[mode] || []) {
      const index = ids.indexOf(id);
      if (index >= 0) return { groupe, libelle: libelleSujet(sujetPour(id), index) };
    }
    return null;
  };
  const dureeEpreuve = ms => {
    const secondes = Math.ceil(Math.max(0, ms) / 1000);
    const minutes = Math.floor(secondes / 60);
    return minutes + ":" + String(secondes % 60).padStart(2, "0");
  };
  function soumettreEpreuve(maintenant = Date.now()) {
    const historique = simulations(), copie = historique.active;
    if (!copie) return;
    copie.fin = ENTRAINEMENT.ecoule(copie, maintenant);
    copie.jour = day();
    const cle = cleCopie(copie.mode, copie.sujet);
    const previous = historique.copies[cle];
    if (previous) copie.precedente = { jour: previous.jour ?? Math.floor(previous.fin / 86400000), note: previous.note };
    historique.copies[cle] = copie;
    historique.active = null;
    S.epreuve.copie = cle;
    S.epreuve.confirme = false;
    S.epreuve.annulation = null;
    marquerJour();
    save();
  }
  function actualiserChrono() {
    const copie = simulations().active;
    if (!copie || copie.limite === null) return;
    const restant = copie.limite - Date.now();
    const visible = S.tab === "examens" && !S.epreuve.liste && !S.epreuve.copie && !S.epreuve.choix && !S.epreuve.nouveau;
    if (restant <= 0) {
      soumettreEpreuve();
      if (visible) render(true);
      else {
        S.epreuve.copie = null;
        if (S.tab === "examens" && !S.epreuve.choix && !S.epreuve.nouveau && editingExam === null) render();
      }
    } else if (visible) {
      const chrono = document.getElementById("epreuve-temps");
      if (chrono) chrono.textContent = dureeEpreuve(restant);
    }
  }

  const EXAM_FORMATS = new Map([
    ["", "Format à confirmer"], ["annales", "Annale"], ["ed", "ED ou sujet de cours"], ["oral", "Oral de dispensation"], ["ordos", "Analyse d’ordonnance"], ["cas", "Cas de comptoir"],
    ["qroc", "Questions courtes (QROC)"], ["courriers", "Courrier au prescripteur"],
    ["doses", "Calcul de dose"], ["autre", "Autre ou plusieurs formats"]
  ]);
  const exams = () => Array.isArray(store.exams)
    ? store.exams.filter(e => e && typeof e.id === "string" && typeof e.title === "string" && typeof e.date === "string")
    : [];
  const examensTries = () => exams().sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  const formatDateExamen = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
  function dateExamen(e) {
    const date = Date.parse(e.date);
    if (!Number.isFinite(date)) return "Date à confirmer";
    const reste = Math.floor(date / 86400000) - day();
    const delai = reste > 0 ? ` · J−${reste}` : reste === 0 ? " · Aujourd’hui" : "";
    return formatDateExamen.format(date) + delai;
  }
  let editingExam = null;

  function vCalendrierExamens() {
    const listed = examensTries();
    const current = listed.find(e => e.id === editingExam);
    const form = editingExam !== null ? `<form id="exam-form" class="stack">
      <label>Matière ou épreuve<input name="title" type="text" required maxlength="100" value="${esc(current?.title)}"></label>
      <label>Date (si connue)<input name="date" type="date" value="${esc(current?.date)}"></label>
      <div class="stack"><label for="exam-format">Format</label><select id="exam-format" name="format">${[...EXAM_FORMATS].map(([key, label]) => `<option value="${key}" ${key === (current?.format || "") ? "selected" : ""}>${label}</option>`).join("")}</select></div>
      <div class="stack"><label for="exam-fiche">Fiche à réviser</label><select id="exam-fiche" name="fiche"><option value="">Choisir plus tard</option>${FICHES_COURS.map(f => `<option value="${f.id}" ${f.id === current?.fiche ? "selected" : ""}>${esc(f.title)}</option>`).join("")}</select></div>
      <label>Chapitres prioritaires et consignes<textarea name="notes" rows="3" maxlength="500">${esc(current?.notes)}</textarea></label>
      <div class="wrap"><button class="btn primary" type="submit">Enregistrer</button><button class="btn ghost" type="button" data-a="exam-fermer">Annuler</button></div>
      ${current ? `<details><summary>Retirer cette épreuve</summary><button type="button" class="btn ghost" data-a="exam-retirer">Confirmer le retrait</button></details>` : ""}
    </form>` : "";
    return `<section class="card stack exam-plan" aria-labelledby="exam-titre">
      <div class="row"><h2 class="grow" id="exam-titre">Mes examens</h2>
      ${editingExam === null ? '<button class="btn ghost" data-a="exam-ouvrir">Ajouter une épreuve</button>' : ""}</div>
      ${form || (!listed.length ? '<p class="muted">Ajoute tes épreuves et les chapitres à travailler. Tu peux renseigner la date et le format plus tard.</p>' : "")}
      ${listed.map(e => {
        const practice = EXAM_FORMATS.has(e.format) && e.format && e.format !== "autre";
        const fiche = FICHES_COURS.find(f => f.id === e.fiche);
        return `<article class="card stack">
          <strong>${esc(e.title)}</strong><p class="muted">${dateExamen(e)} · ${EXAM_FORMATS.get(e.format) || "Format à confirmer"}</p>
          ${e.notes ? `<p class="exam-notes">${esc(e.notes)}</p>` : ""}
          <div class="wrap">${fiche ? `<button class="btn ghost" data-a="cas-apprendre" data-id="${fiche.id}">Réviser la fiche</button>` : ""}
          ${practice ? `<button class="btn" data-a="exam-pratiquer" data-v="${e.format}">S’entraîner</button>` : ""}
          <button class="btn ghost" data-a="exam-ouvrir" data-id="${esc(e.id)}">Modifier</button></div>
        </article>`;
      }).join("")}
    </section>`;
  }

  function listeEpreuves() {
    const mode = S.epreuve.mode, { active, copies, sujets } = simulations();
    const perso = mode === "perso";
    const entree = (id, index) => {
      const sujet = sujetPour(id);
      if (!sujet) return "";
      const libelle = perso ? sujet.titre : mode === "oral" ? "Ordonnance " + (index + 1) : libelleSujet(sujet, index);
      const contenu = perso ? "Sujet personnel" : sujet.lignes ? sujet.lignes.length + " lignes d’ordonnance" : "Cas de prise en charge";
      const cle = cleCopie(mode, id);
      const copy = copies[cle];
      const last = copy && { jour: copy.jour ?? Math.floor(copy.fin / 86400000), note: copy.note };
      return `<div class="row epreuve-ligne"><div class="grow stack epreuve-actions"><button class="btn ghost epreuve-sujet" data-a="epreuve-choix" data-id="${id}" ${active ? "disabled" : ""}>${esc(libelle)}<span class="small">${contenu}</span></button>
        ${copy ? `<button class="chip" data-a="epreuve-copie" data-id="${cle}" aria-label="Relire la dernière copie · ${esc(libelle)}">Dernière copie</button>` : ""}</div>
        ${resultatsRecents([last, copy?.precedente])}</div>`;
    };
    return `<header><h1>Examens</h1><p class="muted">PH5 · premier semestre et préparation à l’oral de 6e année</p></header>
      ${active ? `<section class="card stack"><h2>Simulation en cours</h2>
        <p class="muted">Reprends ta copie ou annule la simulation pour choisir un autre sujet.</p>
        <button class="btn primary block" data-a="epreuve-reprendre">Reprendre ma simulation</button>
        ${boutonAnnulation(active)}</section>` : ""}
      <div class="wrap" role="group" aria-label="Type d’entraînement">${Object.entries(modesEpreuve).map(([id, libelle]) =>
        `<button class="chip" data-a="epreuve-mode" data-mode="${id}" aria-pressed="${mode === id}">${libelle}</button>`).join("")}</div>
      ${mode !== "calendrier" ? '<p class="small">Les deux derniers essais s’affichent à droite. Tu peux saisir ta note sur 20 dans chaque copie.</p>' : ""}
      ${mode === "ed" && S.epreuve.fiche ? `<div class="row"><strong class="grow">${esc(FICHES_COURS.find(f => f.id === S.epreuve.fiche)?.title)}</strong><button class="chip" data-a="epreuve-mode" data-mode="ed">Tous les ED et cas</button></div>` : ""}
      ${mode === "calendrier" ? vCalendrierExamens() : perso ? `<p class="muted">Colle l’énoncé et les consignes d’un sujet complet. Tu peux aussi ajouter le corrigé, qui s’affichera après la remise.</p>
        <button class="btn primary block" data-a="epreuve-nouveau">Ajouter un sujet</button>
        ${Object.keys(sujets).map(entree).join("")}`
        : mode === "oral" ? `<p class="muted">Prépare puis présente une ordonnance complète à voix haute. Toutes les lignes de l’ordonnance sont affichées, puis la correction donne accès aux fiches de médicaments disponibles.</p>
        <button class="btn ghost block" data-a="tab" data-t="medicaments">Réviser les médicaments par classe</button>
        <button class="btn primary block" data-a="epreuve-tirage" ${active ? "disabled" : ""}>Tirer une ordonnance</button>
        <details class="card"><summary>Choisir une ordonnance</summary><div class="stack">${corpusOral().map((sujet, index) => entree(sujet.id, index)).join("")}</div></details>`
        : `<p class="muted">${mode === "annales" ? "Exercices tirés d’anciennes annales de commentaire d’ordonnance, proposés sujet par sujet." : "Ordonnances d’ED et cas des supports transmis, utilisables comme sujets d’examen potentiels."}</p>
          <section class="card stack">
            <h2>Commentaire d’ordonnance · À imprimer</h2>
            <p class="muted">Cahiers A4 sans corrigé, avec espaces de réponse.</p>
            <a class="btn" href="./assets/cahiers/Annales.pdf" target="_blank" rel="noopener">Annales officielles · Cransac · 13 pages</a>
            <p>2021–2022 (p. 1–4), 2022–2023 (p. 5–8) et 2024–2025 (p. 9–13). Les cinq questions du cas de diabète sont en page 5.</p>
            <a class="btn" href="./assets/cahiers/ED.pdf" target="_blank" rel="noopener">Sujet blanc · 4 ED de Cransac · 4 pages</a>
            <p>Questions et barème sur 20 créés pour l’entraînement. Les annales de M. Petit restent à venir.</p>
            <details><summary>Hors annales · Source et semestre à confirmer</summary>
              <p>Deux pages photographiées, questions 6 à 10. Le second semestre est une hypothèse.</p>
              <a class="btn" href="./assets/cahiers/Extraits.pdf" target="_blank" rel="noopener">Lucentis et Prolia · 2 pages</a>
            </details>
          </section>
          ${ENTRAINEMENT.groupes[mode].map(([groupe, ids]) => {
            const visibles = mode === "ed" && S.epreuve.fiche ? ids.filter(id => examensDuCours(S.epreuve.fiche).includes(id)) : ids;
            return visibles.length ? `<section class="card stack"><h2>${esc(groupe)}</h2>${visibles.map(entree).join("")}</section>` : "";
          }).join("")}`}
      <p class="small">Le chronomètre est réglable. Les consignes générales servent à l’entraînement. Les barèmes et durées officiels dépendent de l’épreuve.</p>`;
  }

  function correctionEpreuve(copie, sujet) {
    const problemes = sujet.problemes || [];
    const critere = (id, notion) => {
      if (!notion) return "";
      const status = copie.relecture?.[id]?.manque;
      return `<div class="auto" role="group" aria-label="Évaluer ce point">${[["oui", "Présent dans ma réponse"], ["non", "À retravailler"]].map(([valeur, texte]) =>
        `<button data-a="epreuve-relire" data-id="${id}" data-v="${valeur}" aria-pressed="${status === (valeur === "non")}">${texte}</button>`).join("")}</div>`;
    };
    const correction = sujet.enonce
      ? `<section class="card stack"><p class="copie-texte">${esc(sujet.corrige) || "Aucun corrigé ajouté à ce sujet."}</p></section>`
      : sujet.lignes ? problemes.map(p =>
      `<article class="card stack"><h3>${fmt(p.titre)}</h3><p>${fmt(p.conduite)}</p>${ulf(p.mecanisme || [])}
        <p class="small">${statut(p.statut)} ${esc(p.note)} ${sources(p.sources)}</p>${critere(p.id, p.notion)}</article>`).join("")
      + `<section class="card stack"><h3>Lignes sans problème dans le corrigé</h3>${ulf(sujet.sansProbleme)}
        ${sujet.patientDire ? `<h3>Conseils au patient</h3><p>${fmt(sujet.patientDire)}</p>` : ""}</section>`
      : `<section class="card stack"><h3>Questions attendues</h3>${ulf(sujet.questions.filter(q => q.attendue).map(q => q.q + " · " + q.r))}
        <h3>Raisonnement et décision</h3><p>${fmt(sujet.hypothese.attendu)}</p>${ulf(sujet.hypothese.mecanisme || [])}
        ${sujet.options.filter(o => o.correct).map(o => `<p>${fmt(o.texte)} ${fmt(o.pourquoi)}</p>`).join("")}${ulf(sujet.synthese)}
        <p class="small">${statut(sujet.statut)} ${esc(sujet.note)} ${sources(sujet.sources)}</p>${critere("cas", sujet.notion)}</section>`;
    return `<section class="card stack"><h2>Ta copie</h2><p class="small">Temps utilisé · ${dureeEpreuve(copie.fin - copie.debut)}</p><p class="copie-texte">${esc(copie.texte) || "Aucune réponse rédigée."}</p></section>
      <section class="card stack"><h2>Ma note sur 20</h2>
      <p class="small">Après la relecture, saisis ta propre note ou celle que tu as reçue.</p>
      <form class="row" data-form="epreuve-note"><input class="grow" name="note" type="number" min="0" max="20" step="0.1" inputmode="decimal" aria-label="Ma note sur 20" value="${esc(copie.note ?? "")}" required>
      <button type="submit" class="btn ghost">Enregistrer la note</button></form>
      ${Number.isFinite(copie.note) ? `<p class="small" role="status">Note enregistrée · ${noteLocale.format(copie.note)}/20</p>` : ""}</section>
      <h2>Correction et relecture</h2>${sujet.enonce ? "" : '<p class="muted">Compare ta réponse aux points attendus. Les points à retravailler alimentent la liste « À revoir ».</p>'}${correction}
      ${encartProduits(sujet.produits)}
      ${liensMedsSujet(sujet.id)}`;
  }

  function boutonAnnulation(active) {
    if (S.epreuve.annulation !== active.debut) {
      return '<button class="btn ghost epreuve-abandon" data-a="epreuve-annuler">Annuler la simulation</button>';
    }
    return `<section class="card stack epreuve-annulation" role="group" aria-label="Confirmer l’annulation">
      <p>Le brouillon de ce sujet sera effacé. Tes copies déjà remises restent disponibles.</p>
      <div class="wrap"><button class="btn ghost" data-a="epreuve-garder">Garder le brouillon</button>
      <button class="btn primary" data-a="epreuve-annuler-ok">Confirmer l’annulation</button></div></section>`;
  }

  function vExamens() {
    const k = S.epreuve, { active, copies } = simulations();
    if (k.nouveau) {
      const n = k.nouveau;
      return `<header><button class="back" data-a="epreuve-liste">‹ Examens</button><h1>Ajouter un sujet</h1></header>
        <section class="card stack">
          <label for="sujet-titre">Titre du sujet</label><input id="sujet-titre" data-i="sujet-titre" maxlength="160" value="${esc(n.titre)}">
          <label for="sujet-enonce">Énoncé et consignes</label><textarea id="sujet-enonce" data-i="sujet-enonce" rows="8" maxlength="60000">${esc(n.enonce)}</textarea>
          <label for="sujet-corrige">Corrigé (facultatif)</label><textarea id="sujet-corrige" data-i="sujet-corrige" rows="5" maxlength="60000">${esc(n.corrige)}</textarea>
          ${n.err ? `<p role="alert" class="erreur">${esc(n.err)}</p>` : ""}
          <button class="btn primary block" data-a="epreuve-ajouter">Enregistrer le sujet</button>
        </section>`;
    }
    const copie = k.copie && copies[k.copie];
    const choix = k.choix;
    const current = copie || (!choix && !k.liste ? active : null) || choix;
    if (!current) return listeEpreuves();
    const { mode, sujet: id } = current;
    const infos = informationsSujet(mode, id), sujet = sujetPour(id);
    if (!infos || !sujet) return listeEpreuves();
    const tete = `<header class="stack"><div><button class="back" data-a="epreuve-liste">‹ Examens</button><h1>${esc(infos.libelle)}</h1></div><p class="muted">${esc(infos.groupe)}</p></header>`;
    if (choix) return `${tete}<section class="card stack"><label for="epreuve-duree">Durée de la simulation (minutes)</label>
      <input id="epreuve-duree" data-i="epreuve-duree" type="number" min="1" max="240" inputmode="numeric" placeholder="Sans limite" value="${esc(choix.minutes)}">
      <p class="small">Laisse vide pour t’entraîner sans limite. Le corrigé est disponible après remise de la copie.</p>
      ${choix.err ? `<p class="erreur" role="alert">${esc(choix.err)}</p>` : ""}
      <button class="btn primary block" data-a="epreuve-lancer">Commencer</button></section>`;
    const enonce = sujet.enonce
      ? `<section class="card stack"><h2>Énoncé et consignes</h2><p class="copie-texte">${esc(sujet.enonce)}</p></section>`
      : sujet.lignes
      ? patientCard(sujet.patient) + blocOrdonnance(sujet, false, [])
      : `<section class="card stack"><h2>Situation</h2><p>${esc(sujet.patient)}</p><p>${esc(sujet.demande)}</p></section>`;
    if (copie) return `${tete}<details class="card"><summary>Relire l’énoncé</summary>${enonce}</details>${correctionEpreuve(copie, sujet)}`;
    const consigne = !sujet.lignes ? "Rédige les questions utiles, tes hypothèses, ta décision et les conseils à donner."
      : mode === "oral" ? "Prépare ta présentation, puis explique à voix haute chaque ligne, la cohérence du traitement, les points de vigilance, tes interventions et tes conseils. Tu peux conserver tes notes ci-dessous."
      : "Analyse l’ordonnance. Justifie les problèmes repérés et leur priorité, explique ce que tu ferais et formule tes conseils au patient.";
    return `${tete}${boutonAnnulation(active)}${active.limite !== null ? `<p class="bandeau">Temps restant · <strong id="epreuve-temps" role="timer">${dureeEpreuve(active.limite - Date.now())}</strong></p>` : ""}
      ${enonce}<section class="card stack">${sujet.enonce ? "" : `<h2>Consigne d’entraînement</h2><p>${consigne}</p>`}
      <label for="epreuve-texte">${mode === "oral" ? "Tes notes d’oral" : "Ta réponse"}</label>
      <textarea id="epreuve-texte" data-i="epreuve-texte" rows="8" maxlength="16000">${esc(active.texte)}</textarea>
      ${k.confirme ? `<p class="muted">Une fois remise, la copie est verrouillée.</p><div class="row"><button class="btn ghost grow" data-a="epreuve-annuler-remise">Continuer</button><button class="btn primary grow" data-a="epreuve-remettre">Confirmer la remise</button></div>`
        : '<button class="btn primary block" data-a="epreuve-confirmer">Remettre ma copie</button>'}</section>`;
  }

  /* ---------- Rendu ---------- */
  const app = document.getElementById("app");
  function vue() {
    if (S.rev) return vRev();
    if (S.tab === "ordonnances" && S.cr) return vCourrier();
    if (S.tab === "ordonnances") return S.ordo ? (S.ordo.phase === "analyse" ? vOrdoAnalyse() : vOrdoCorrection()) : vOrdoListe();
    if (S.tab === "cas") return S.cas ? vCas() : vCasListe();
    if (S.tab === "medicaments") return vMeds();
    if (S.tab === "fiches") return vFichesCours();
    if (S.tab === "cartes") return vCartes();
    if (S.tab === "progres") return vProgres();
    if (S.tab === "examens") return vExamens();
    return vAccueil();
  }
  function render(haut) {
    app.innerHTML = `<main id="contenu" tabindex="-1">${vue()}</main><nav class="tabs" aria-label="Sections">${TABS.map((t) => `<button data-a="tab" data-t="${t}" ${S.tab === t && !S.rev ? 'aria-current="page"' : ""}>${ic(t)}${TAB_LABEL[t]}</button>`).join("")}</nav>`;
    if (haut) window.scrollTo(0, 0);
  }
  const autreReflexe = () => { if (D.REFLEXES.length > 1) { let i; do { i = Math.floor(Math.random() * D.REFLEXES.length); } while (i === S.refl); S.refl = i; } };
  const aller = (tab) => { S.tab = tab; S.rev = null; try { if (location.hash !== "#" + tab) location.hash = tab; } catch (e) { /* cadre sans accès à l'adresse */ } };
  const draftVide = () => ({ cat: null, sfpc: null, inter: null, partenaires: [], priorite: null, note: "" });

  function finirCarteRevision() {
    S.rev.montre = false;
    S.rev.reponse = "";
    S.rev.fait++;
    marquerJour(); save(); render(true);
  }

  /* ---------- Actions ---------- */
  const A = {
    "exam-calendrier": () => { aller("examens"); A["epreuve-mode"]({ mode: "calendrier" }); },
    "exam-ouvrir": (d) => { editingExam = d.id || ""; render(); app.querySelector("#exam-form [name=title]")?.focus(); },
    "exam-fermer": () => { editingExam = null; render(); app.querySelector("[data-a=exam-ouvrir]")?.focus(); },
    "exam-retirer": () => {
      store.exams = exams().filter(e => e.id !== editingExam);
      save();
      A["exam-fermer"]();
    },
    "exam-pratiquer": (d) => {
      if (!EXAM_FORMATS.has(d.v) || !d.v || d.v === "autre") return;
      if (["oral", "annales", "ed"].includes(d.v)) {
        A["epreuve-mode"]({ mode: d.v });
        app.querySelector(`[data-a="epreuve-mode"][data-mode="${d.v}"]`)?.focus();
        return;
      }
      if (d.v === "cas") {
        S.cas = null;
        aller("cas");
      } else {
        S.ordo = null; S.cr = null; S.dose = null; S.ordoVue = d.v;
        aller("ordonnances");
      }
      render(true);
    },
    "cours-examens": (d) => {
      aller("examens");
      const linked = examensDuCours(d.id).length > 0;
      A["epreuve-mode"]({ mode: linked ? "ed" : "annales", fiche: linked ? d.id : null });
    },
    "epreuve-mode": (d) => {
      Object.assign(S.epreuve, { mode: d.mode, fiche: d.fiche || null, liste: true, choix: null, copie: null, nouveau: null }); render(true);
    },
    "epreuve-annuler": () => {
      const active = simulations().active;
      if (!active) return;
      S.epreuve.annulation = active.debut;
      render();
    },
    "epreuve-garder": () => { S.epreuve.annulation = null; render(); },
    "epreuve-annuler-ok": () => {
      const active = simulations().active;
      if (!active || S.epreuve.annulation !== active.debut) return;
      simulations().active = null;
      S.epreuve.mode = active.mode;
      S.epreuve.annulation = null;
      save();
      A["epreuve-liste"]();
    },
    "epreuve-liste": () => {
      Object.assign(S.epreuve, { liste: true, choix: null, copie: null, nouveau: null, confirme: false, annulation: null }); render(true);
    },
    "epreuve-reprendre": () => {
      Object.assign(S.epreuve, { liste: false, choix: null, copie: null, nouveau: null, confirme: false, annulation: null }); actualiserChrono(); render(true);
    },
    "epreuve-nouveau": () => { S.epreuve.nouveau = { titre: "", enonce: "", corrige: "" }; render(true); },
    "epreuve-ajouter": () => {
      const n = S.epreuve.nouveau;
      if (!n) return;
      const titre = n.titre.trim(), enonce = n.enonce.trim(), corrige = n.corrige.trim();
      if (!titre || !enonce) { n.err = "Ajoute un titre et l’énoncé."; return render(); }
      const id = "perso-" + Date.now().toString(36);
      simulations().sujets[id] = { titre, enonce, corrige };
      S.epreuve.nouveau = null;
      save(); render(true);
    },
    "epreuve-choix": (d) => {
      const mode = S.epreuve.mode;
      if (simulations().active || !informationsSujet(mode, d.id)) return;
      Object.assign(S.epreuve, { choix: { mode, sujet: d.id, minutes: "" }, copie: null }); render(true);
    },
    "epreuve-tirage": () => {
      const historique = simulations().copies, tous = corpusOral();
      const nouveaux = tous.filter(sujet => !historique[cleCopie("oral", sujet.id)]);
      const candidats = nouveaux.length ? nouveaux : tous;
      if (candidats.length) A["epreuve-choix"]({ id: candidats[Math.floor(Math.random() * candidats.length)].id });
    },
    "epreuve-lancer": () => {
      const choix = S.epreuve.choix;
      if (!choix || simulations().active) return;
      const minutes = Number(choix.minutes);
      if (choix.minutes !== "" && (!Number.isInteger(minutes) || minutes < 1 || minutes > 240)) {
        choix.err = "Indique entre 1 et 240 minutes, ou laisse le champ vide.";
        return render();
      }
      const debut = Date.now();
      simulations().active = { mode: choix.mode, sujet: choix.sujet, debut, limite: ENTRAINEMENT.limite(debut, minutes), texte: "", relecture: {} };
      Object.assign(S.epreuve, { liste: false, choix: null, copie: null, nouveau: null, confirme: false, annulation: null }); save(); render(true);
    },
    "epreuve-confirmer": () => { S.epreuve.confirme = true; render(); },
    "epreuve-annuler-remise": () => { S.epreuve.confirme = false; render(); },
    "epreuve-remettre": () => {
      if (!S.epreuve.confirme) return;
      soumettreEpreuve(); render(true);
    },
    "epreuve-copie": (d) => {
      const copie = simulations().copies[d.id];
      if (!copie) return;
      aller("examens");
      Object.assign(S.epreuve, { mode: copie.mode, liste: true, choix: null, copie: d.id, confirme: false }); render(true);
    },
    "epreuve-relire": (d) => {
      const copie = simulations().copies[S.epreuve.copie];
      const sujet = sujetPour(copie?.sujet);
      if (d.v !== "oui" && d.v !== "non" || !sujet) return;
      const notion = sujet.problemes ? sujet.problemes.find(p => p.id === d.id)?.notion : sujet.notion;
      if (!notion) return;
      const relecture = copie.relecture[d.id];
      const manque = d.v === "non";
      if (relecture?.manque === manque) delete copie.relecture[d.id];
      else copie.relecture[d.id] = { notion, manque };
      save(); render();
    },
    "revoir-carte": (d) => {
      if (!cartesActives().some(carte => carte.id === d.id)) return;
      S.rev = { file: [d.id], seul: true, montre: false, fait: 0 };
      render(true);
    },
    "pec-mode": (d) => {
      if (!["cours", "actif", "jour"].includes(d.mode)) return;
      S.pecMode = d.mode; render(true);
    },
    "pec-grade": pecRecallGrade,
    "fiche-ouvrir": (d) => { if (S.pecMode === "jour") S.pecMode = "cours"; S.ficheCours = d.id; history.pushState({officinaFiche:d.id}, "", "#fiches/" + encodeURIComponent(d.id)); render(true); },
    "med-vers-fiche": (d) => { S.pecMode="cours"; S.tab="fiches"; S.ficheCours=d.id; history.pushState({officinaFiche:d.id},"","#fiches/"+encodeURIComponent(d.id)); render(true); },
    "fiche-retour": () => { S.ficheCours = null; history.replaceState({officinaFiche:null}, "", "#fiches"); render(true); },
    tab: (d) => {
      aller(d.t);
      if (d.t !== "fiches") S.ficheCours = null;
      if (d.t === "ordonnances") { S.cr = null; S.dose = null; }
      if (d.t !== "medicaments") { S.cls = null; S.hl = null; }
      if (d.t === "examens") Object.assign(S.epreuve, { liste: false, choix: null, copie: null, nouveau: null, confirme: false, annulation: null });
      render(true);
    },
    "cas-par-cours": (d) => {
      aller("cas");
      S.cas = null;
      S.filtre.theme = null;
      S.filtre.cours = d.id;
      S.filtre.rechercheCas = "";
      render(true);
    },
    "cas-apprendre": (d) => {
      S.rev = null;
      S.tab = "fiches";
      S.ficheCours = d.id;
      S.pecMode = "cours";
      history.pushState({ officinaFiche: d.id }, "", "#fiches/" + encodeURIComponent(d.id));
      render(true);
    },
    filtre: (d) => { S.filtre.niveau = +d.n; render(); },
    theme: (d) => { S.filtre.theme = d.n || null; render(); },
    dom: (d) => { S.filtre.dom = d.n || null; render(); },
    "ordo-vue": (d) => { S.ordoVue = d.v; S.dose = null; render(true); },
    "cr-open": (d) => { const t = d.t || "courriers"; aller("ordonnances"); S.ordoVue = t; S.cr = { t, id: d.id, phase: "redaction", txt: "", coche: {}, err: "", saved: false }; render(true); },
    "dose-open": (d) => { aller("ordonnances"); S.ordoVue = "doses"; S.dose = { id: d.id, val: "", fait: false, err: "" }; render(true); },
    "dose-close": () => { S.dose = null; render(true); },
    "dose-ok": () => {
      const x = D.DOSES.find((y) => y.id === S.dose.id), v = nombre(S.dose.val);
      if (v === null) { S.dose.err = "Entrez un nombre (la virgule est acceptée)."; return render(); }
      const bon = Math.abs(v - x.r) <= x.tol ? 1 : 0;
      store.attempts.push({ kind: "dose", id: x.id, day: day(), score: bon, max: 1, val: v, details: [{ notion: "dose-calcul", score: bon, max: 1, trouve: !!bon }] });
      marquerJour(); save(); S.dose.fait = true; S.dose.err = ""; render(true);
    },
    "cr-close": () => { S.cr = null; render(true); },
    "cr-voir": () => { if (S.cr.txt.trim().length < (S.cr.t === "qroc" ? 15 : 40)) { S.cr.err = "Écrivez votre réponse avant de voir la correction."; return render(); } S.cr.err = ""; S.cr.phase = "correction"; render(true); },
    "cr-crit": (d) => { if (S.cr.saved) return; S.cr.coche[d.c] = !S.cr.coche[d.c]; S.cr.err = ""; render(); },
    "cr-save": () => {
      const c = crCourant(), crit = crCriteres(c), score = crit.filter(([id]) => S.cr.coche[id]).length;
      const e = EXO[S.cr.t];
      store.attempts.push({ kind: e.kind, id: c.id, day: day(), score, max: crit.length, txt: S.cr.txt, details: [{ notion: e.notion(c), score, max: crit.length, trouve: score / crit.length >= 0.7 }] });
      marquerJour(); save(); S.cr.saved = true; render();
    },
    "ordo-open": (d) => { aller("ordonnances"); S.ordo = { id: d.id, phase: "analyse", flags: [], ouvert: null, draft: draftVide(), err: "", auto: {}, saved: false, confirmVide: false }; render(true); },
    "ordo-close": () => { S.ordo = null; render(true); },
    "ligne-open": (d) => { S.ordo.ouvert = S.ordo.ouvert === d.l ? null : d.l; S.ordo.draft = draftVide(); S.ordo.err = ""; S.ordo.confirmVide = false; render(); },
    "ligne-close": () => { S.ordo.ouvert = null; S.ordo.err = ""; render(); },
    "draft-cat": (d) => { S.ordo.draft.cat = d.n; S.ordo.draft.sfpc = d.n === "3" ? null : d.n; S.ordo.err = ""; render(); },
    "draft-sfpc": (d) => { S.ordo.draft.sfpc = d.n; S.ordo.err = ""; render(); },
    "draft-inter": (d) => { S.ordo.draft.inter = d.n; S.ordo.err = ""; render(); },
    dev: (d) => { (S.ordo.dev = S.ordo.dev || {})[d.p] = d.n; render(); },
    "draft-part": (d) => { const p = S.ordo.draft.partenaires, i = p.indexOf(d.l); if (i < 0) p.push(d.l); else p.splice(i, 1); render(); },
    "draft-prio": (d) => { S.ordo.draft.priorite = +d.n; S.ordo.err = ""; render(); },
    "flag-add": (d) => {
      const f = S.ordo.draft;
      if (!f.cat) { S.ordo.err = "Choisissez un type de problème."; return render(); }
      if (!f.sfpc) { S.ordo.err = "Précisez le niveau de l'interaction."; return render(); }
      if (!f.inter) { S.ordo.err = "Choisissez l'intervention."; return render(); }
      if (!f.priorite) { S.ordo.err = "Indiquez la priorité."; return render(); }
      S.ordo.flags.push({ ligne: d.l, sfpc: f.sfpc, inter: f.inter, partenaires: f.partenaires.slice(), priorite: f.priorite, note: f.note.trim() });
      S.ordo.ouvert = null; S.ordo.draft = draftVide(); S.ordo.err = ""; S.ordo.confirmVide = false; render();
    },
    "flag-del": (d) => { S.ordo.flags.splice(+d.i, 1); render(); },
    "ordo-valider": () => {
      if (!S.ordo.flags.length && !S.ordo.confirmVide) { S.ordo.confirmVide = true; return render(); }
      S.ordo.cor = C.corrigerOrdo(ordoCourante(), S.ordo.flags); S.ordo.phase = "correction"; S.ordo.err = ""; render(true);
    },
    auto: (d) => { (S.ordo.auto[d.p] = S.ordo.auto[d.p] || {})[d.c] = d.v; S.ordo.err = ""; render(); },
    "ordo-save": () => {
      const manque = S.ordo.cor.problemes.some((c) => c.trouve && !((S.ordo.auto[c.p.id] || {}).mecanisme && (S.ordo.auto[c.p.id] || {}).conduite));
      if (manque) { S.ordo.err = "Évaluez votre mécanisme et votre conduite pour chaque problème trouvé."; return render(); }
      const sc = C.scoreOrdo(S.ordo.cor, S.ordo.auto);
      store.attempts.push({ kind: "ordo", id: S.ordo.id, day: day(), score: sc.score, max: sc.max, details: sc.details });
      marquerJour(); save(); S.ordo.saved = true; S.ordo.err = ""; render();
    },
    "cas-open": (d) => { aller("cas"); S.cas = { id: d.id, etape: 1, posees: [], hyp: "", option: null, hypAuto: null, err: "", saved: false }; render(true); },
    "cas-close": () => { S.cas = null; render(true); },
    "cas-q": (d) => { if (!S.cas.posees.includes(d.q)) S.cas.posees.push(d.q); S.cas.err = ""; render(); },
    "cas-opt": (d) => { S.cas.option = d.o; S.cas.err = ""; render(); },
    "cas-auto": (d) => { S.cas.hypAuto = d.v; S.cas.err = ""; render(); },
    "cas-next": () => {
      const k = S.cas;
      if (k.etape === 2 && !k.posees.length) { k.err = "Posez au moins une question avant de continuer."; return render(); }
      if (k.etape === 3 && !k.hyp.trim()) { k.err = "Écrivez votre hypothèse, même en quelques mots."; return render(); }
      if (k.etape === 4 && !k.option) { k.err = "Choisissez une décision."; return render(); }
      k.err = ""; k.etape++; render(true);
    },
    "cas-save": () => {
      const k = S.cas;
      if (!k.hypAuto) { k.err = "Évaluez votre hypothèse avant d'enregistrer."; return render(); }
      const sc = C.scoreCas(casCourant(), k.posees, k.hypAuto, k.option);
      store.attempts.push({ kind: "cas", id: k.id, day: day(), score: sc.score, max: sc.max, details: sc.details });
      marquerJour(); save(); k.saved = true; k.err = ""; render();
    },
    "med-exercice": (d) => {
      const item = medsExercices.catalog.get(d.id);
      if (item) A["cls-open"]({ id: classeParMedicament.get(item.key), med: item.name });
    },
    "med-open": (d) => {
      const item = medsParDrug.get(d.id);
      if (item) A["med-exercice"]({ id: item.key });
    },
    "cls-open": (d) => {
      if (!FI[d.id]) return;
      aller("medicaments"); S.cls = d.id; S.hl = d.med || null; render(true);
    },
    "cls-close": () => { S.cls = null; S.hl = null; render(true); },
    "cartes-cls": (d) => { aller("cartes"); Object.assign(S.cartes, { drug: "cls:" + d.id, etat: "toutes", q: "", ouvert: null, edit: null }); render(true); },
    "refl-autre": () => { autreReflexe(); render(); },
    "seance-du-jour": () => { S.rev = { file: fileSeanceDuJour(), daily: true, montre: false, fait: 0 }; render(true); },
    "seance-pec-note": (d) => {
      const r = S.rev, grade = Number(d.g);
      if (!r?.daily || !r.montre || !r.file[0]?.startsWith("pec:") || !Number.isInteger(grade) || grade < 0 || grade > 3) return;
      const id = r.file.shift().slice(4);
      store.pecRecall = { ...store.pecRecall, [id]: pecSchedule(store.pecRecall?.[id], grade, Date.now()) };
      finirCarteRevision();
    },
    "rev-start": () => { S.rev = { file: C.fileRevision(store, DV(), day(), 8), montre: false, fait: 0 }; render(true); },
    "rev-close": () => { aller(S.rev.seul ? "progres" : "accueil"); render(true); },
    "rev-montrer": () => { S.rev.montre = true; render(); },
    "rev-note": (d) => {
      const g = +d.g, id = S.rev.file.shift();
      store.cards[id] = C.FSRS.review(store.cards[id], g, day()); store.reviews.push({ id, g, day: day() });
      if (g === 1 && !S.rev.daily && !S.rev.seul) S.rev.file.push(id);
      finirCarteRevision();
    },
    saut: (d) => { const el = document.getElementById("f-" + d.s); if (el) el.scrollIntoView({ block: "start" }); },
    "cartes-drug": (d) => { aller("cartes"); Object.assign(S.cartes, { drug: d.id, etat: "toutes", q: "", ouvert: null, edit: null }); render(true); },
    "cartes-drug-clear": () => { S.cartes.drug = null; render(); },
    "cartes-etat": (d) => { S.cartes.etat = d.e; render(); },
    "carte-open": (d) => { S.cartes.ouvert = d.id; S.cartes.suppr = false; render(true); },
    "carte-close": () => { S.cartes.ouvert = null; render(true); },
    "carte-nav": (d) => { const i = S.cartes.ids.indexOf(S.cartes.ouvert) + +d.d; if (i >= 0 && i < S.cartes.ids.length) { S.cartes.ouvert = S.cartes.ids[i]; S.cartes.suppr = false; render(true); } },
    "carte-new": () => { S.cartes.edit = { id: null, recto: "", cle: "", details: "", notion: "perso", drug: S.cartes.drug && S.cartes.drug.indexOf("cls:") !== 0 ? S.cartes.drug : "", err: "" }; render(true); },
    "carte-edit": (d) => { const c = toutesCartes().find((x) => x.id === d.id); if (!c) return; aller("cartes"); S.cartes.ouvert = c.id; S.cartes.edit = { id: c.id, recto: c.recto, cle: c.cle, details: pointsVersTexte(c.points), notion: c.notion, drug: c.drug || "", err: "" }; render(true); },
    "carte-cancel": () => { S.cartes.edit = null; render(true); },
    "carte-save": () => {
      const e = S.cartes.edit;
      if (!e.recto.trim()) { e.err = "Écrivez la question."; return render(); }
      if (!e.cle.trim()) { e.err = "Écrivez la réponse clé : ce qu'il faut retenir en premier."; return render(); }
      const corps = { recto: e.recto.trim(), cle: e.cle.trim(), points: texteVersPoints(e.details), notion: e.notion, drug: e.drug || null };
      if (!e.id) { const id = "u" + Date.now().toString(36); store.custom.push(Object.assign({ id }, corps)); S.cartes.ouvert = id; }
      else if (D.CARDS.some((c) => c.id === e.id)) store.edits[e.id] = corps;
      else { const i = store.custom.findIndex((c) => c.id === e.id); if (i >= 0) store.custom[i] = Object.assign({ id: e.id }, corps); }
      save(); S.cartes.edit = null; render(true);
    },
    "carte-susp": (d) => { if (store.susp[d.id]) delete store.susp[d.id]; else store.susp[d.id] = 1; save(); render(); },
    "carte-reset": (d) => { delete store.edits[d.id]; save(); render(); },
    "carte-del": () => { S.cartes.suppr = true; render(); },
    "carte-del-non": () => { S.cartes.suppr = false; render(); },
    "carte-del-ok": (d) => { store.custom = store.custom.filter((c) => c.id !== d.id); delete store.cards[d.id]; delete store.susp[d.id]; save(); S.cartes.ouvert = null; S.cartes.suppr = false; render(true); },
    "sv-copier": () => {
      const txt = JSON.stringify(store), ok = () => { S.outil = { msg: "Sauvegarde copiée. Collez-la dans une note pour la garder." }; render(); }, ko = () => { S.outil = { mode: "copie" }; render(); };
      try { navigator.clipboard.writeText(txt).then(ok, ko); } catch (e) { ko(); }
    },
    "sv-ouvrir": () => { S.outil = { mode: "restaurer", txt: "" }; render(); },
    "sv-restaurer": () => {
      try { restaurerTexte(S.outil.txt); S.outil = { msg: "Progression restaurée." }; }
      catch (e) { S.outil.err = "Ce texte n'est pas une sauvegarde valide. Collez le texte complet, sans le modifier."; }
      render();
    },
    "sv-exporter": () => { exporter(); },
    "sv-reset": () => { S.outil = { mode: "reset" }; render(); },
    "sv-reset-ok": () => { store = { ...vide(), exams: exams() }; save(); S.outil = { msg: "Progression effacée." }; render(); },
    "sv-annuler": () => { S.outil = null; render(); }
  };
  app.addEventListener("click", (e) => { const el = e.target.closest("[data-a]"); if (el && A[el.dataset.a]) A[el.dataset.a](el.dataset, el); });
  app.addEventListener("submit", (event) => {
    if (event.target.id !== "exam-form") return;
    event.preventDefault();
    const fields = new FormData(event.target);
    const title = fields.get("title").trim();
    if (!title) {
      const input = event.target.elements.title;
      input.setCustomValidity("Indique le nom de l’épreuve.");
      input.reportValidity();
      return;
    }
    const all = exams();
    const index = all.findIndex(e => e.id === editingExam);
    const entry = {
      id: index < 0 ? Date.now().toString(36) + Math.random().toString(36).slice(2) : all[index].id,
      title, date: fields.get("date"), format: fields.get("format"), fiche: fields.get("fiche"), notes: fields.get("notes").trim()
    };
    if (index < 0) all.push(entry);
    else all[index] = entry;
    store.exams = all;
    save();
    A["exam-fermer"]();
  });
  app.addEventListener("change", (e) => {
    if (e.target.id !== "sv-fichier" || !e.target.files || !e.target.files[0]) return;
    e.target.files[0].text().then((t) => { try { restaurerTexte(t); S.outil = { msg: "Progression restaurée depuis le fichier." }; } catch (er) { S.outil = { err: "", msg: "Ce fichier n'est pas une sauvegarde Officina valide." }; } render(); });
  });
  app.addEventListener("input", (e) => {
    if (e.target.closest?.("#exam-form")) {
      if (e.target.name === "title") e.target.setCustomValidity("");
      return;
    }
    const k = e.target.dataset.i, v = e.target.value;
    if (k === "draft-note") S.ordo.draft.note = v;
    else if (k === "cas-hyp") S.cas.hyp = v;
    else if (k === "cr-txt") S.cr.txt = v;
    else if (k === "dose-val") S.dose.val = v;
    else if (k === "sv-in") S.outil.txt = v;
    else if (k === "cas-recherche") {
      S.filtre.rechercheCas = v;
      document.getElementById("cas-resultats").innerHTML = listeCasFiltres();
    }
    else if (k === "cas-cours") {
      S.filtre.theme = null;
      S.filtre.cours = v;
      render();
      document.getElementById("cas-cours")?.focus({ preventScroll: true });
    }
    else if (k?.startsWith("sujet-") && S.epreuve.nouveau) S.epreuve.nouveau[k.slice(6)] = v;
    else if (k === "epreuve-duree" && S.epreuve.choix) S.epreuve.choix.minutes = v;
    else if (k === "epreuve-texte" && simulations().active) {
      const copie = simulations().active;
      if (copie.limite !== null && Date.now() >= copie.limite) return actualiserChrono();
      copie.texte = v;
      save();
    }
    else if (k === "rev-reponse" && S.rev) S.rev.reponse = v;
    else if (k === "fiche-q") { S.ficheRecherche = v; const q = norm(v); document.getElementById("fc-liste").innerHTML = FICHES_COURS.filter(x => norm(x.title + " " + x.source + " " + x.sections.map(y => y.title).join(" ")).includes(q)).map(x => `<button class="card tap fc-entry" data-a="fiche-ouvrir" data-id="${x.id}"><span><strong>${esc(x.title)}</strong><small>${esc(x.source)}</small></span>${ic("chevron")}</button>`).join("") || '<p class="muted">Aucune fiche trouvée.</p>'; }
    else if (k === "med-q") { S.q = v; document.getElementById("liste-meds").innerHTML = medsListe(); }
    else if (k === "carte-q") { S.cartes.q = v; document.getElementById("liste-cartes").innerHTML = listeCartes(); }
    else if (k === "carte-tri") { S.cartes.tri = v; document.getElementById("liste-cartes").innerHTML = listeCartes(); }
    else if (k && k.indexOf("ce-") === 0 && S.cartes.edit) S.cartes.edit[k.slice(3)] = v;
  });
  app.addEventListener("submit", event => {
    if (event.target.dataset.form !== "epreuve-note") return;
    event.preventDefault();
    const copie = simulations().copies[S.epreuve.copie];
    const note = event.target.elements.note.valueAsNumber;
    if (!copie || !Number.isFinite(note) || note < 0 || note > 20) return;
    copie.note = note;
    save(); render();
  });
  const depuisHash = () => {
    const h = decodeURIComponent((location.hash || "").slice(1));
    if (h.startsWith("fiches/")) { if (S.pecMode === "jour") S.pecMode = "cours"; const id = h.slice(7); if (FICHES_COURS.some(f=>f.id===id)) { S.tab="fiches"; S.ficheCours=id; S.rev=null; render(true); } return; }
    if (h === "progres" || TABS.includes(h)) { S.tab=h; S.ficheCours=null; S.rev=null; render(true); }
  };
  window.addEventListener("hashchange", depuisHash);
  window.addEventListener("popstate", depuisHash);
  let ficheTouch = null;
  app.addEventListener("touchstart", e => { if (S.tab !== "fiches" || !S.ficheCours || e.touches.length !== 1) { ficheTouch=null; return; } const t=e.touches[0]; ficheTouch=t.clientX < 28 ? {x:t.clientX,y:t.clientY} : null; }, {passive:true});
  app.addEventListener("touchend", e => { if (!ficheTouch || !S.ficheCours || !e.changedTouches.length) return; const t=e.changedTouches[0], dx=t.clientX-ficheTouch.x,dy=t.clientY-ficheTouch.y; ficheTouch=null; if(dx>85 && Math.abs(dy)<Math.abs(dx)*0.65) { S.ficheCours=null; history.replaceState({officinaFiche:null},"","#fiches"); render(true); } }, {passive:true});
  const h0 = decodeURIComponent((location.hash || "").slice(1)); if (h0 === "progres" || TABS.includes(h0)) S.tab = h0; else if (h0.startsWith("fiches/") && FICHES_COURS.some(f=>f.id===h0.slice(7))) { S.tab="fiches"; S.ficheCours=h0.slice(7); }
  app.addEventListener("toggle", (e) => {
    if (S.pecMode === "jour" && e.target.matches("details[data-pec-card]") && !e.target.open) pecRefreshQueue();
  }, true);
  window.addEventListener("focus", pecRefreshQueue);
  setInterval(pecRefreshQueue, 30000);
  render(true);
  actualiserChrono();
  setInterval(actualiserChrono, 250);
  brancherNuage();
})();
