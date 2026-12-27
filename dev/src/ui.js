/* Interface. Rendu par chaînes HTML, un seul écouteur de clics délégué. */
for (const med of NEUROPSY_PH3.drugs) {
  const key = cleMedicament(med.name);
  const existing = FICHES_INDIVIDUELLES[key];
  const points = [
    ["Classe", med.family],
    ["Indications et posologies adultes", med.dose],
    ["Vigilance et délivrance", med.reflex],
    ...(med.tobacco ? [["Arrêt ou reprise du tabac", med.tobacco]] : []),
  ];
  if (existing?.points.length) {
    points.push(...existing.points.map(([title, value]) => [
      existing.brand ? title + " · " + existing.brand : title, value
    ]));
  }
  FICHES_INDIVIDUELLES[key] = { brand: med.brand, url: med.source, points };
}

(() => {
  const C = CORE;
  const D = {
    ...DATA,
    ORDOS: DATA.ORDOS.concat(CAS_SANS_ANOMALIE),
    NOTIONS: {...DATA.NOTIONS, validation:"Valider une ordonnance conforme"},
    get CAS() {
      return DATA.CAS.filter(cas => casDisponible(store, cas.id));
    }
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const pct = (v) => (v === null || v === undefined ? "–" : v + " %");
  /* **texte** = information clé, mise en valeur. */
  const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<mark>$1</mark>");

  /* ---------- Sauvegarde locale ---------- */
  const KEY = "officina.v1";
  const vide = () => ({ v: 1, maitrise: {}, cards: {}, reviews: [], attempts: [], days: {}, pecRecall: {}, simulations: { active: null, copies: {}, sujets: {} }, custom: [], edits: {}, susp: {}, exams: [], maj: 0 });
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
  const aDuContenu = (o) => !!(o && (o.plans?.length || Object.keys(o.maitrise||{}).length || (o.reviews || []).length || (o.attempts || []).length || (o.custom || []).length || (o.exams || []).length || Object.keys(o.pecRecall || {}).length || o.simulations?.active || Object.keys(o.simulations?.copies || {}).length || Object.keys(o.simulations?.sujets || {}).length || Object.keys(o.edits || {}).length));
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
    if(o.dailyPlan&&(!Array.isArray(o.dailyPlan.file)||!o.dailyPlan.file.every(id=>typeof id==="string")||!Number.isInteger(o.dailyPlan.fait)||!Array.isArray(o.dailyPlan.round)))throw Error();
    if(!o.plans&&store.plans){o.plans=store.plans;o.planKey=store.planKey}
    planning.restore(o); S.cas=S.ordo=S.dose=S.cr=null;S.clinique=false;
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
    suivi: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 4h2v5H7zm0 6h2v2H7z"/>',
    poso: '<rect x="2" y="2" width="12" height="12" rx="1"/>',
    inap: '<polygon points="8,1 15,6.5 12.5,15 3.5,15 1,6.5"/>',
    reg: '<path d="M3 1h7l3 3v11H3z"/>',
    ok: '<path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm3.6 5.3L7.3 10.9 4.5 8.2l1-1 1.8 1.7 3.3-3.6z"/>'
  };
  const SIGLES_VIDAL = { ci: "X", asdec: "III", pe: "II", apec: "I" };
  const sigleVidal = (n, seul = false) => `<span class="sigle-vidal ${n}${seul ? " inline" : ""}"${seul ? ` role="img" aria-label="${esc(D.NIVEAUX[n].label)}" title="${esc(D.NIVEAUX[n].label)}"` : ' aria-hidden="true"'}>${SIGLES_VIDAL[n]}</span>`;
  const forme = (n) => SIGLES_VIDAL[n] ? sigleVidal(n) : `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${FORME[n]}</svg>`;
  const grav = (n, long) => `<span class="grav ${n}">${forme(n)}${esc(long ? D.NIVEAUX[n].label : D.NIVEAUX[n].court)}</span>`;
  const legendeVidal = () => `<details class="legende-vidal"><summary>Légende X · III · II · I</summary><div class="stack">
    <p>${grav("ci", true)} Ne pas utiliser dans la situation indiquée.</p>
    <p>${grav("asdec", true)} À éviter. Si indispensable, décision médicale et surveillance adaptée.</p>
    <p>${grav("pe", true)} Respecter les adaptations ou la surveillance précisées.</p>
    <p>${grav("apec", true)} Risque à évaluer au cas par cas, sans conduite standard.</p>
    <p>Pour la grossesse et l’allaitement, III signifie « contre-indication relative » et II « précaution ».</p>
    <p><a href="https://www.ameli.fr/assure/sante/medicaments/effets-indesirables-et-interactions-lies-aux-medicaments/interactions-medicamenteuses" target="_blank" rel="noopener">Niveaux d’interaction · Assurance Maladie</a></p>
  </div></details>`;

  // Repères dans les textes de correction qui nomment explicitement le niveau.
  const RANG_TEXTE = /^(?:(?:\*\*)?)(association (?:déconseillée|contre[-‑ ]indiquée)|contre[-‑ ]indiqu[ée](?:e?s?)|contre[-‑ ]indication(?: absolue| relative)?|pr[ée]caution d['’]emploi|[àa] prendre en compte)(?![\p{L}-])([^.!?;\n]*)/iu;
  function texteRisque(texte) {
    return String(texte ?? "").split(/([.!?;]\s+|:\s+|\n)/).map(segment => {
      const match = segment.trimStart().match(RANG_TEXTE);
      if (!match || /^\s*(?:\*\*)?\s*(?:[?]|ou non[- ]conformité|à vérifier|à confirmer|à exclure)/i.test(match[2]) || /^(?:s\s|s?:|s?$)/i.test(match[2]) && /^contre.*indication$/i.test(match[1])) return fmt(segment);
      const libelle = match[1].toLowerCase();
      const n = libelle.includes("relative") || libelle === "association déconseillée" ? "asdec"
        : libelle.includes("contre") ? "ci" : libelle.startsWith("pr") ? "pe" : "apec";
      return sigleVidal(n, true) + fmt(segment);
    }).join("");
  }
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
  const DISPENSATION_S1_2027 = {"avc-ait":{"title":"AVC et AIT","source":"Fagnoni · Dispensation · Ronéo CM1 du 29/10/2026, p. 2–12","priority":"Face, bras, parole et début brutal : appeler immédiatement le 15 ou le 112, même si les signes régressent.","sections":[{"title":"De la suspicion à la prévention secondaire","items":["Visage asymétrique, faiblesse d’un bras, trouble soudain de la parole ou de la vision → appeler le 15/112, même si les signes régressent. Donner l’heure de début ou la dernière heure connue sans symptôme. Pas de boisson, alimentation ni aspirine en attendant les consignes. L’imagerie distingue ischémie et hémorragie et guide la stratégie hospitalière.","En ischémie, distinguer mécanisme athérothrombotique et cardioembolique (fibrillation atriale). Un antiagrégant plaquettaire ou un anticoagulant répond à un objectif précis. Après une hémorragie, la reprise de ces traitements se décide avec l’équipe spécialisée."]},{"title":"Antiagrégants et anticoagulants : lire l’indication","items":["**Antiagrégants** (acide acétylsalicylique — Kardégic/Aspirine Protect ; clopidogrel — Plavix). Sous Plavix, repère d’entretien 75 mg/j selon indication ; vérifier si une éventuelle bithérapie avec aspirine est temporaire, pourquoi et jusqu’à quand. **CYP2C19** : le clopidogrel est une prodrogue. Oméprazole (Mopral) et ésoméprazole (Inexium) réduisent son activation ; association déconseillée dans le RCP. Espacer les prises ne résout pas l’interaction. Si protection gastrique nécessaire, discuter l’alternative, souvent pantoprazole (Eupantol), avec le prescripteur.","**Anticoagulants oraux directs** (apixaban — Eliquis ; rivaroxaban — Xarelto ; dabigatran — Pradaxa). En FANV, apixaban usuel 5 mg deux fois/j, réduit à 2,5 mg deux fois/j si au moins deux critères parmi âge ≥ 80 ans, poids ≤ 60 kg, créatinine ≥ 133 µmol/L ; règle spécifique si ClCr 15–29 mL/min selon RCP européen. Ne pas appliquer ces critères au traitement initial d’une TVP/EP. Xarelto à 15 mg et 20 mg : prendre avec nourriture. Vérifier la clairance demandée par le RCP, l’indication et la phase.","**AVK** (warfarine — Coumadine ; acénocoumarol — Sintrom/Minisintrom) · INR cible souvent 2–3 en FANV, à confirmer selon indication. **CYP2C9** : le fluconazole (Triflucan) peut réduire le métabolisme de la S-warfarine, faire monter l’INR et augmenter le risque hémorragique. Contrôler le plan de surveillance plutôt que modifier à l’aveugle."]},{"title":"Repères CYP à réutiliser dans les autres fiches","items":["**CYP3A4** · Inhibiteurs puissants à reconnaître : clarithromycine (Zeclar), itraconazole (Sporanox), ritonavir (Norvir). Inducteurs à repérer : rifampicine (Rifadine), carbamazépine (Tégrétol) et millepertuis (Mildac, selon présentation). Apixaban (Eliquis) et rivaroxaban (Xarelto) sont aussi concernés par la P-gp ; dabigatran étexilate (Pradaxa) est surtout concerné par la P-gp. Chaque couple a sa propre conduite.","**CYP2C9** · Exemple fluconazole (Triflucan) → warfarine (Coumadine), exposition et INR augmentent. **CYP2C19** · Exemples oméprazole/ésoméprazole (Mopral/Inexium) → activation du clopidogrel (Plavix) diminuée. Une inhibition n’a donc pas le même effet sur un médicament actif et sur une prodrogue.","**Autres lignes de prévention** · Statines (atorvastatine — Tahor ; rosuvastatine — Crestor). L’atorvastatine est plus dépendante du CYP3A4 que la rosuvastatine ; cette dernière a aussi des interactions, notamment de transporteurs. IEC/ARA II (ramipril — Triatec ; candésartan — Atacand) et inhibiteur calcique (amlodipine — Amlor) : rappeler leurs rôles et surveiller ce qui est indiqué sur le plan de sortie."]},{"title":"Contrôles avant délivrance","items":["Vérifier la raison d’une association AOD + antiagrégant, le mois de début et la date d’arrêt. Rechercher AINS (ibuprofène — Advil), saignement, chute, problème d’observance ou de déglutition et organiser le suivi prévu."]},{"title":"Question de révision","items":["Une faiblesse du bras et un trouble de la parole ont disparu au bout de dix minutes. Quelle action immédiate et quelles informations transmettre ?"]}],"group":"dispensation","exam":"ED1 Fagnoni · Rattacher la prévention secondaire au type d’AVC. Revoir la différence entre antiagrégant et anticoagulant, les objectifs du suivi et le risque de chute.","references":[],"publicSources":[["Assurance Maladie · AVC, urgence","https://www.ameli.fr/assure/sante/urgence/pathologies/avc"],["EMA · Eliquis","https://www.ema.europa.eu/en/medicines/human/EPAR/eliquis"],["EMA · Xarelto","https://www.ema.europa.eu/en/medicines/human/EPAR/xarelto"],["RCP · clopidogrel","https://base-donnees-publique.medicaments.gouv.fr/medicament/62806062/extrait"],["RCP · fluconazole","https://base-donnees-publique.medicaments.gouv.fr/medicament/68528029/extrait"],["FDA · Exemples cliniques de substrats, inhibiteurs et inducteurs du CYP et des transporteurs","https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems"]],"answer":"Urgence même si les signes régressent. Appeler le 15/112, préciser la dernière heure connue sans symptôme et ne rien faire prendre par la bouche.","relatedDispensation":["goutte","osteite-fagnoni","inf-gyn"],"reperesOrdo":[["Kardégic · aspirine / Plavix · clopidogrel","Antiagrégants plaquettaires","Retrouver l’indication, le début et la fin d’une éventuelle double antiagrégation. Ne rien faire prendre devant des signes d’AVC en attendant le 15."],["Mopral · oméprazole / Inexium · ésoméprazole","IPP inhibant le CYP2C19","Avec Plavix (clopidogrel), réduire l’activation est un risque. Espacer les prises ne résout pas l’interaction."],["Eliquis · apixaban / Xarelto · rivaroxaban","AOD anti-Xa","Contrôler indication et phase, clairance, âge et poids. Xarelto 15 ou 20 mg se prend avec un repas."],["Coumadine · warfarine / Triflucan · fluconazole","AVK / antifongique inhibiteur du CYP2C9","Penser exposition accrue, hausse de l’INR et risque de saignement. Vérifier l’organisation du contrôle."],["Rifadine · rifampicine / Tégrétol · carbamazépine","Inducteurs enzymatiques","Rechercher un AOD, un AVK et d’autres traitements sensibles. Penser perte d’efficacité au début et réévaluation à l’arrêt."]]},"goutte":{"title":"Goutte","source":"Cransac · Dispensation · Ronéo CM3 du 23/09/2026, p. 2–13","priority":"Sur une ordonnance, identifier ce qui traite la crise, ce qui baisse l’uricémie et ce qui prévient les crises lors de l’introduction du traitement de fond.","sections":[{"title":"Reconnaître la goutte et séparer les objectifs","items":["**Cristaux d’urate monosodique** · Crise brutale, souvent nocturne, articulation très douloureuse, rouge et chaude (souvent MTP du gros orteil). L’uricémie peut être normale pendant une crise. Fièvre, prothèse ou première arthrite très inflammatoire : faire éliminer une infection articulaire en urgence.","**Crise / prévention / fond** · La colchicine (Colchicine Opocalcium), un AINS (kétoprofène — Profénid/Bi-Profénid ; indométacine — Indocid) ou un corticoïde (prednisone — Cortancyl ; prednisolone — Solupred) contrôle l’inflammation. Les inhibiteurs de la xanthine oxydase (allopurinol — Zyloric ; fébuxostat — Adenuric) abaissent l’uricémie. La colchicine à faible dose peut prévenir les crises à leur instauration."]},{"title":"Crise : quoi vérifier sur la dose et le terrain","items":["**Colchicine (Colchicine Opocalcium 1 mg, comprimé sécable)** · Repère de sécurité ANSM/CNOP : J1, 1 mg puis 0,5 mg une heure après ; jours suivants, 0,5 à 1 mg/j chez l’adulte sans insuffisance rénale ou hépatique. Le ronéo 2026–2027 (p. 7) et le RCP en ligne de Colchicine Opocalcium affichent 0,5 mg deux à trois fois/j après J1, alors que le repère ANSM/CNOP indique 0,5 à 1 mg/j. Distinguer ces sources au moment de réviser. En dispensation, faire clarifier la posologie avec le prescripteur si les repères divergent. Sujet âgé, insuffisance modérée ou intolérance : schéma réduit à valider ; insuffisance rénale sévère (ClCr < 30 mL/min) ou hépatique sévère : CI selon le RCP.","**Kétoprofène et indométacine** · Vérifier indication, forme et dose de la prescription. Repères de RCP adulte pour les formes citées : Bi-Profénid LP 100 mg, plafond 200 mg/j ; Indocid 25 mg, généralement 50–150 mg/j en prises fractionnées, augmentation exceptionnelle jusqu’à 200 mg/j dans certaines arthrites microcristallines. Ne pas utiliser ces plafonds comme dose de départ. Sur un AINS, contrôler rein, antécédent d’ulcère, hémorragie, insuffisance cardiaque, grossesse, anticoagulant (apixaban — Eliquis) et doublons (ibuprofène — Advil, kétoprofène — Profénid).","**Corticoïde** (prednisone — Cortancyl) · Alternative selon terrain. Contrôler durée courte, hyperglycémie (diabète), tension, infection suspectée et prise simultanée d’un AINS. Une articulation potentiellement infectée doit être évaluée avant de la traiter comme une goutte."]},{"title":"Colchicine : nommer les interactions qui changent la délivrance","items":["**X Contre-indication, RCP de Colchicine Opocalcium** · Macrolides sauf spiramycine : clarithromycine (Zeclar), érythromycine (Érythrocine), azithromycine (Zithromax) notamment. **Pristinamycine (Pyostacine)**, une synergistine, est aussi contre-indiquée. **Clindamycine (Dalacine)** = lincosamide : elle ne figure pas dans cette liste de CI du RCP de la colchicine.","**III Associations déconseillées dans ce RCP** · Vérapamil (Isoptine), ciclosporine (Néoral), azolés dont itraconazole (Sporanox), et inhibiteurs de protéase boostés par ritonavir (Norvir). La colchicine est un substrat du **CYP3A4 et de la P-gp**. La force d’inhibition et le niveau réglementaire de chaque association ne se confondent pas : l’azithromycine est dans la CI française même si ce n’est pas le prototype d’inhibiteur puissant du CYP3A4.","**Toxicité** · Diarrhée, vomissements, nausées ou douleurs abdominales : penser surdosage et contacter rapidement un professionnel pour la conduite, particulièrement si association à risque ou symptômes marqués. Colchimax contient aussi du tiémonium (antimuscarinique) et de la poudre d’opium : vérifier doublon de colchicine, sédation, constipation et lecture des signes digestifs."]},{"title":"Fond : allopurinol, fébuxostat et titration","items":["**Allopurinol (Zyloric)** · Instauration usuelle faible, p. ex. 50–100 mg/j selon terrain et présentation. Ajuster à la **fonction rénale** et titrer en fonction de l’uricémie et de la tolérance. Ne pas augmenter d’emblée au vu d’une uricémie isolée. Si une crise survient sous traitement déjà instauré, le fond se poursuit habituellement ; distinguer de l’instauration en pleine crise selon le RCP.","**Alerte majeure** · Azathioprine (Imurel) et mercaptopurine (Purinethol) sont concernées par l’inhibition de la xanthine oxydase : risque de myélotoxicité importante. Généralement éviter, ou protocole spécialisé avec forte réduction et surveillance hématologique ; faire valider avant délivrance. Toute éruption sous allopurinol doit faire arrêter et demander un avis médical immédiat.","**Fébuxostat (Adenuric)** · Autre inhibiteur de la xanthine oxydase, à identifier en cas d’allopurinol inadapté. Contrôler antécédents cardiovasculaires, surveillance hépatique et interaction avec azathioprine/mercaptopurine. Le ronéo donne une cible < 360 µmol/L (≈ 60 mg/L), parfois plus basse dans les formes sévères. Il présente une prévention des accès par colchicine à faible dose pendant au moins 6 mois à l’instauration du fond, selon terrain. La rasburicase (Fasturtec, urate oxydase) est utilisée notamment en lyse tumorale et ne remplace pas un traitement de fond en ville."]},{"title":"Question de révision","items":["Colchicine Opocalcium, allopurinol et nouvelle prescription de Zeclar. Le patient rapporte des diarrhées. Que hiérarchises-tu ?"]}],"group":"dispensation","exam":"CM3 Cransac · Séparer crise et fond. Retrouver la place des interactions de la colchicine et la gravité d’une éruption sous allopurinol.","references":[],"publicSources":[["RCP · Colchicine Opocalcium","https://base-donnees-publique.medicaments.gouv.fr/medicament/68066715/extrait"],["RCP · Colchimax","https://base-donnees-publique.medicaments.gouv.fr/medicament/61331730/extrait"],["RCP · Zyloric","https://base-donnees-publique.medicaments.gouv.fr/medicament/64148136/extrait"],["RCP · Bi-Profénid LP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61165486/extrait"],["RCP · Indocid","https://base-donnees-publique.medicaments.gouv.fr/medicament/66664685/extrait"],["CNOP · Posologie de sécurité demandée par l’ANSM","https://www.ordre.pharmacien.fr/les-communications/focus-sur/les-actualites/prise-en-charge-par-colchicine-de-la-goutte-une-nouvelle-posologie-plus-faible-et-un-message-d-alerte-sur-les-boites-pour-reduire-le-risque-de-su"],["FDA · Exemples cliniques de substrats, inhibiteurs et inducteurs du CYP et des transporteurs","https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems"]],"answer":"Clarifier immédiatement l’association contre-indiquée colchicine + clarithromycine (Zeclar) et faire évaluer les diarrhées comme toxicité possible. Relever doses, chronologie, fonction rénale et symptômes. Allopurinol = traitement de fond, distinct de la prise en charge de crise.","relatedDispensation":["osteite-fagnoni","hbp"],"reperesOrdo":[["Colchicine Opocalcium · colchicine","Anti-inflammatoire de crise et prophylaxie","Marge étroite. Vérifier indication, charge de J1, suite du schéma, clairance et interactions. Diarrhée ou vomissements = toxicité possible."],["Zeclar · clarithromycine / Pyostacine · pristinamycine","Macrolide / synergistine","Contre-indiqués avec la colchicine. Ne pas confondre Pyostacine avec Dalacine (clindamycine, lincosamide)."],["Bi-Profénid · kétoprofène / Indocid · indométacine","AINS","Avant délivrance, vérifier rein, ulcère, hémorragie, insuffisance cardiaque, grossesse, anticoagulant et doublon d’AINS."],["Zyloric · allopurinol","Inhibiteur de la xanthine oxydase, traitement de fond","Dose de départ basse puis titration selon rein, uricémie et tolérance. Anticiper la prophylaxie. Éruption nouvelle = arrêt et avis médical immédiat."],["Imurel · azathioprine / Purinethol · mercaptopurine","Thiopurines","Si allopurinol (Zyloric) ou fébuxostat (Adenuric) sur la même ordonnance : risque de myélotoxicité. Faire valider le schéma par le spécialiste."]]},"osteoporose":{"title":"Ostéoporose","source":"Cransac · Dispensation · Ronéo CM2 du 15/09/2026, p. 2–19","priority":"Repérer une fracture de fragilité, sécuriser la prise du bisphosphonate et vérifier le relais prévu en cas d’arrêt du dénosumab.","sections":[{"title":"Évaluer le risque de fracture","items":["Fracture après faible traumatisme, chutes, âge, corticothérapie (prednisone — Cortancyl), antécédents et DMO. Un T-score ≤ −2,5 est un repère diagnostique densitométrique dans la population concernée. Le FRAX aide à intégrer le risque, sans se substituer à l’analyse du type de fracture et du contexte.","Deux logiques : diminuer la résorption osseuse (alendronate — Fosamax, zolédronate — Aclasta, dénosumab — Prolia) ou stimuler la formation (tériparatide — Forsteo). Le romosozumab (Evenity) combine un effet sur formation et résorption."]},{"title":"Bisphosphonates : formulations et gestes qui changent","items":["**Alendronate (Fosamax) 70 mg** · 1 fois/semaine, au lever, avec eau plate, au moins 30 min avant aliments ou médicaments, en restant debout/assise. Rechercher troubles œsophagiens ou incapacité de rester verticale, hypocalcémie et fonction rénale.","**Risédronate (Actonel) 35 mg** · 1 fois/semaine. Le comprimé standard se prend avant le petit-déjeuner selon RCP ; le **gastro-résistant** se prend juste après le petit-déjeuner. Séparer calcium (Orocal) et autres cations. Ne pas transposer les consignes à partir de la seule DCI.","**Acide zolédronique (Aclasta) 5 mg IV** · Repère annuel en ostéoporose selon l’indication. Contrôler présentation, hydratation, créatinine, calcémie et soins dentaires. Aclasta et Zometa (zolédronate en oncologie) relèvent de protocoles différents."]},{"title":"Autres traitements et ordonnance","items":["**Dénosumab (Prolia) 60 mg SC tous les 6 mois** · Anti-RANKL. Vérifier la dernière injection, la prochaine, la calcémie et la correction des carences. En insuffisance rénale sévère, risque d’hypocalcémie accru. Anticiper un relais à l’arrêt avec le prescripteur pour prévenir les fractures de rebond. Xgeva = dénosumab aussi, dans un autre contexte.","**Tériparatide (Forsteo) 20 µg SC/j** · Anabolique osseux ; revoir geste, conservation et durée prévue. **Romosozumab (Evenity) 210 mg SC/mois, 12 mois** · CI sur antécédent d’infarctus ou d’AVC selon RCP européen. **Raloxifène (Evista) 60 mg/j** · Modulateur des récepteurs aux œstrogènes, risque thromboembolique veineux.","Contrôler la présence d’un suivi dentaire, les douleurs inexpliquées de cuisse ou d’aine et le risque de chute. Vérifier l’apport total de calcium (Orocal) et de cholécalciférol (ZymaD), ainsi que la présentation et la fréquence de vitamine D pour éviter une erreur de cumul."]},{"title":"Question de révision","items":["Une patiente veut arrêter le dénosumab après deux ans depuis qu’elle se sent mieux. Quel risque spécifique faut-il prévenir ?"]}],"group":"dispensation","exam":"ED2 Cransac du 16/09/2026 · Reprendre le cas des chutes répétées : score de risque, traitements favorisant les chutes et continuité du traitement osseux.","references":[],"publicSources":[["RCP · Fosamax","https://base-donnees-publique.medicaments.gouv.fr/medicament/62158815/extrait"],["RCP · Actonel gastro-résistant","https://base-donnees-publique.medicaments.gouv.fr/medicament/64392560/extrait"],["EMA · Aclasta","https://www.ema.europa.eu/en/medicines/human/EPAR/aclasta"],["EMA · Prolia","https://www.ema.europa.eu/en/medicines/human/EPAR/prolia"],["EMA · Evenity","https://www.ema.europa.eu/en/medicines/human/EPAR/evenity"]],"answer":"Un arrêt ou retard de dénosumab peut exposer à un rebond avec fractures vertébrales. Vérifier le calendrier et prendre contact avec le prescripteur pour le relais.","relatedDispensation":["anemies","avc-ait"],"reperesOrdo":[["Fosamax · alendronate","Bisphosphonate oral","70 mg hebdomadaires pour cette présentation. Eau plate au lever, attendre au moins 30 minutes avant aliments ou médicaments, rester vertical."],["Actonel · risédronate","Bisphosphonate oral","Lire la galénique. La forme standard se prend avant le petit-déjeuner, la forme gastro-résistante après."],["Aclasta · acide zolédronique","Bisphosphonate IV","Repère 5 mg annuel en ostéoporose selon l’indication. Vérifier fonction rénale, calcémie, hydratation et suivi dentaire."],["Prolia · dénosumab","Anticorps anti-RANKL","60 mg SC tous les 6 mois. Vérifier injection précédente et suivante, calcémie et relais si arrêt."],["Evenity · romosozumab / Forsteo · tériparatide","Anti-sclérostine / analogue de la PTH","Evenity : cycle de 12 mois, antécédent d’AVC ou d’infarctus contre-indiqué. Forsteo : vérifier injection quotidienne et durée."]]},"inf-gyn":{"title":"Infections gynécologiques","source":"Cransac · Dispensation · Ronéo CM4 du 22/10/2026, p. 2–17","priority":"La fièvre, la douleur pelvienne, une grossesse possible ou un doute sur une IST changent l’orientation.","sections":[{"title":"Distinguer ce que le traitement cible","items":["**Vaginose bactérienne** · Pertes homogènes et odeur évocatrice. **Trichomonase** · IST à protozoaire avec pertes possibles, prise en charge du ou des partenaires et dépistage selon contexte. Pour ces deux indications le **métronidazole (Flagyl)** appartient aux nitro-imidazolés, mais schéma et prise en charge des partenaires dépendent du diagnostic.","**Candidose vulvovaginale** · Prurit et pertes blanchâtres possibles. Azolés locaux (sertaconazole — Monazole ovule 300 mg ; éconazole — Gyno-Pevaryl). Vérifier diagnostic, grossesse, récidives, forme et modalités. Monazole crème s’applique sur la zone atteinte externe selon prescription, distinct de l’ovule. Fluconazole (Triflucan) systémique : vérifier indication, grossesse et interactions.","**Herpès génital** · Vésicules/ulcérations douloureuses ; distinguer premier épisode, récidive et prévention. Antiviraux (aciclovir — Zovirax ; valaciclovir — Zelitrex), adaptation selon fonction rénale. **Condylomes HPV** · Imiquimod (Aldara) dans certaines indications externes après diagnostic ; vérifier site, durée, tolérance et protection."]},{"title":"Douleur pelvienne : penser infection haute et analyser le schéma","items":["Douleur pelvienne, fièvre, saignement, grossesse possible, premier épisode ou signe général → orientation. Une salpingite ou endométrite peut être peu symptomatique. Exclure une grossesse extra-utérine si douleur et retard de règles ou saignement.","**IGH non compliquée, schéma HAS adulte** · Ceftriaxone (Rocéphine, C3G) 1 g IM dose unique + doxycycline (Doxy, cycline) 100 mg deux fois/j et métronidazole (Flagyl) 500 mg deux fois/j, ces deux derniers pendant 10 jours. Schéma de référence de la fiche HAS, à distinguer d’un cas compliqué, d’une grossesse, d’une allergie ou d’un protocole hospitalier. Vérifier documentation et réévaluation.","**Doxycycline (Doxy)** · Espacer fer, calcium et antiacides selon RCP, prendre avec assez d’eau sans s’allonger immédiatement, prévenir de la photosensibilisation. Avec métronidazole (Flagyl) et warfarine (Coumadine), vérifier le risque d’augmentation d’INR et le suivi."]},{"title":"Interactions et conseil de dispensation","items":["**Fluconazole (Triflucan)** · Inhibe les CYP2C9 et 3A à un degré modéré et le CYP2C19 fortement selon le tableau FDA. Rechercher warfarine (Coumadine, CYP2C9 → INR/saignement), substrats à risque et QT. Vérifier l’association même si la prise d’azole est unique.","Au comptoir : confidentialité, pas de traitement répété sans réévaluation si persistance ou récidives, vérifier la compatibilité des formes vaginales avec les préservatifs. Revoir durée, technique d’application et signaux nécessitant un examen."]},{"title":"Question de révision","items":["Des pertes, une douleur pelvienne et de la fièvre sont rapportées en demandant un ovule. Quelle décision et pourquoi ?"]}],"group":"dispensation","exam":"ED4 Cransac du 22/10/2026 · Vérifier indication et forme de l’antifongique, antalgiques associés et doublons sur l’ordonnance.","references":[],"publicSources":[["HAS · Infections génitales hautes non compliquées","https://www.has-sante.fr/jcms/p_3575605/fr/choix-et-durees-d-antibiotherapies-infections-genitales-hautes-non-compliquees"],["HAS · Infections génitales hautes non compliquées","https://www.has-sante.fr/jcms/p_3575605"],["RCP · fluconazole","https://base-donnees-publique.medicaments.gouv.fr/medicament/68528029/extrait"],["FDA · Exemples cliniques de substrats, inhibiteurs et inducteurs du CYP et des transporteurs","https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems"]],"answer":"Orienter rapidement pour évaluer une infection génitale haute ou une autre cause. Vérifier grossesse possible et signes de gravité. Un ovule ne couvre pas ce tableau.","relatedDispensation":["anemies","avc-ait"],"reperesOrdo":[["Flagyl · métronidazole","Nitro-imidazolé","Distinguer vaginose, trichomonase et participation au schéma d’IGH. Vérifier partenaire selon diagnostic et INR si Coumadine (warfarine)."],["Monazole · sertaconazole","Antifongique azolé local","Identifier ovule versus crème et confirmer les symptômes compatibles. Fièvre ou douleur pelvienne : orienter."],["Triflucan · fluconazole","Antifongique azolé systémique, inhibiteur CYP","Chercher grossesse, QT et interactions. Avec Coumadine (warfarine), penser CYP2C9 et augmentation de l’INR."],["Rocéphine · ceftriaxone / Doxy · doxycycline","Céphalosporine de 3e génération / cycline","En cas d’IGH, identifier le schéma prescrit et le métronidazole associé selon indication. Doxycycline : espacer le fer et autres cations."],["Zelitrex · valaciclovir / Zovirax · aciclovir","Antiviraux anti-HSV","Repérer premier épisode, récidive ou prévention. Vérifier la fonction rénale et le schéma associé."]]},"hbp":{"title":"Hypertrophie bénigne de la prostate","source":"Boulin · Dispensation · Ronéo CM3 du 13/11/2026, p. 2–10","priority":"Reconnaître les symptômes de stockage et de vidange. Une rétention aiguë, du sang visible dans les urines ou de la fièvre changent la conduite.","sections":[{"title":"Reconnaître le profil urinaire","items":["**Vidange** · Jet faible, retard au démarrage, intermittence, sensation de résidu. **Stockage** · Pollakiurie, urgence, nycturie. Distinguer HBP, vessie hyperactive, infection, médicament et complication. IPSS 0–7 léger, 8–19 modéré, 20–35 sévère. Rétention aiguë douloureuse = urgence. Hématurie, fièvre ou douleur lombaire imposent une évaluation.","Repérer les médicaments qui perturbent la vidange : antimuscariniques (oxybutynine — Ditropan ; solifénacine — Vesicare ; trospium — Ceris), certains psychotropes anticholinergiques (amitriptyline — Laroxyl) et sympathomimétiques (pseudoéphédrine — présente dans certaines spécialités antirhume)."]},{"title":"Traitements de l’HBP : classe, délai et dose","items":["**α1-bloquants** (tamsulosine — Omix LP 0,4 mg ; alfuzosine — Xatral LP 10 mg ; silodosine — Urorec 8 mg) · Relâchent la musculature prostatique et du col vésical. Soulagement plus rapide, risque de vertiges, hypotension orthostatique et troubles de l’éjaculation. Omix LP : 1 gélule/j après le petit-déjeuner ou le premier repas selon son RCP. Pour Urorec, vérifier fonction rénale et prise avec un repas ; l’initiation en insuffisance rénale modérée utilise 4 mg selon le RCP.","**Inhibiteurs de la 5α-réductase** (finastéride — Chibro-Proscar 5 mg/j ; dutastéride — Avodart 0,5 mg/j) · Diminuent la dihydrotestostérone. Indiqués dans certains profils avec augmentation du volume de prostate, action en plusieurs mois. Contrôler effets sexuels et baisse du PSA sous traitement. Finastéride 1 mg (Propecia) correspond à l’alopécie. Combodart = dutastéride + tamsulosine.","**Autres options** · Tadalafil (Cialis 5 mg/j dans l’HBP selon RCP, inhibiteur PDE5) : CI avec dérivés nitrés (trinitrine — Natispray) et vérifier baisse de tension avec α1-bloquant. Phytothérapie (Serenoa repens — Permixon ; Prunus africana — Tadenan) : repérer le contexte et les signes d’alerte, même si le patient renouvelle seul."]},{"title":"Vessie hyperactive et analyse d’ordonnance","items":["**Antimuscariniques urinaires** (solifénacine — Vesicare ; oxybutynine — Ditropan ; trospium — Ceris) : ciblent l’urgenturie et non l’obstacle prostatique. Vérifier résidu/rétention, constipation, effets cognitifs, angle fermé et charge anticholinergique. **Agoniste β3** (mirabégron — Betmiga) : vérifier tension artérielle, rétention et interactions liées notamment au CYP2D6 (métoprolol — Lopressor).","**CYP3A4** · Tamsulosine (Omix) et silodosine (Urorec) : vérifier les inhibiteurs puissants (clarithromycine — Zeclar ; itraconazole — Sporanox ; ritonavir — Norvir). Pour la tamsulosine, le CYP2D6 intervient aussi. Préciser produit et terrain avant de conclure au niveau d’interaction.","**À la dispensation** · Si Combodart arrive après Omix, faire préciser le remplacement plutôt qu’additionner les deux. Faire lever progressivement, vérifier chutes et hypotenseurs. Prévenir le chirurgien si cataracte, même en cas d’ancien traitement par α1-bloquant."]},{"title":"Question de révision","items":["Le patient prend déjà de la tamsulosine et apporte une ordonnance de dutastéride + tamsulosine. Quel problème et quelle intervention ?"]}],"group":"dispensation","exam":"ED3 Boulin du 13/11/2026 · Reconstituer la gêne urinaire et les comorbidités cardiovasculaires, puis vérifier les médicaments favorisant hypotension ou rétention.","references":[],"publicSources":[["RCP · Omix LP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63729537/extrait"],["RCP · Urorec 8 mg","https://base-donnees-publique.medicaments.gouv.fr/medicament/69141416/extrait"],["RCP · Avodart","https://base-donnees-publique.medicaments.gouv.fr/medicament/60051234/extrait"],["RCP · solifénacine","https://base-donnees-publique.medicaments.gouv.fr/medicament/68821950/extrait"],["RCP · Ceris","https://base-donnees-publique.medicaments.gouv.fr/medicament/67289786/extrait"],["EMA · Betmiga","https://www.ema.europa.eu/en/medicines/human/EPAR/betmiga"],["FDA · Exemples cliniques de substrats, inhibiteurs et inducteurs du CYP et des transporteurs","https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems"]],"answer":"La nouvelle association contient déjà de la tamsulosine. Faire préciser quel produit remplace l’autre et contrôler hypotension, chutes et posologie.","relatedDispensation":["glaucome-dmla","avc-ait"],"reperesOrdo":[["Omix LP · tamsulosine / Xatral LP · alfuzosine / Urorec · silodosine","Alpha-1-bloquants","Améliorent la vidange. Repérer vertiges, chutes, autres hypotenseurs et chirurgie de cataracte. Tamsulosine et silodosine : vérifier inhibiteurs du CYP3A4."],["Avodart · dutastéride / Chibro-Proscar · finastéride","Inhibiteurs de la 5α-réductase","Effet en plusieurs mois. Contrôler indication, tolérance sexuelle et interprétation du PSA sous traitement."],["Combodart · dutastéride + tamsulosine","Traitement combiné de l’HBP","Identifier les deux DCI. Si Omix est encore prescrit, vérifier le remplacement pour éviter deux prises de tamsulosine."],["Vesicare · solifénacine / Ceris · trospium","Antimuscariniques urinaires","Ciblent l’urgenturie. Avant de délivrer, vérifier vidange vésicale, risque de rétention, constipation, cognition et angle fermé."],["Cialis · tadalafil / Natispray · trinitrine","Inhibiteur de PDE5 / dérivé nitré","Association contre-indiquée. Vérifier aussi autres traitements qui abaissent la pression artérielle."]]},"bipolaire":{"title":"Troubles bipolaires","source":"Boulin · Dispensation · Ronéo CM2, p. 2–8, PH5 S1 2026–2027","priority":"Avant de commenter une lithémie, relever le dosage, la forme, l’heure de la dernière prise et celle du prélèvement.","sections":[{"title":"Reconnaître la stratégie selon la phase","items":["Manie : exaltation ou irritabilité, baisse du besoin de sommeil, accélération et prises de risque. Dépression bipolaire : rechercher changement de phase, antécédents et risque suicidaire. Vérifier si l’ordonnance concerne une phase aiguë, une prévention des rechutes ou un symptôme associé.","**Thymorégulateurs** (lithium — Téralithe ; divalproate de sodium — Dépakote ; lamotrigine — Lamictal). **Antipsychotiques atypiques** (quétiapine — Xeroquel LP ; olanzapine — Zyprexa ; aripiprazole — Abilify). Les indications diffèrent selon phase et molécule. Un antidépresseur (p. ex. venlafaxine — Effexor LP) doit faire vérifier la stratégie et les signes de virage maniaque."]},{"title":"Lithium : lire la forme, le prélèvement et les interactions","items":["**Téralithe 250 mg versus Téralithe LP 400 mg** · Vérifier la formulation, la dose et la cadence. En prise vespérale de LP 400, le RCP distingue le repère à 12 h (0,8–1,2 mmol/L) du taux résiduel à 24 h (0,5–0,8 mmol/L). Appliquer la cible individualisée et relever heures réelles de prise et de prélèvement avant d’interpréter.","**Élimination rénale, sans métabolisme CYP significatif** · Déshydratation, diminution des apports sodés ou baisse de filtration peuvent augmenter l’exposition. Vérifier AINS (ibuprofène — Advil ; kétoprofène — Profénid), IEC (ramipril — Triatec), ARA II (losartan — Cozaar) et diurétiques thiazidiques (hydrochlorothiazide — Esidrex). Vérifier suivi rénal, thyroïde (TSH), calcémie et lithémies.","**Toxicité** · Diarrhées, vomissements, tremblements inhabituels, ataxie ou confusion → avis médical urgent. Demander une conduite spécialisée si maladie avec déshydratation et éviter l’automédication par AINS."]},{"title":"Lamotrigine, valproate et antipsychotiques","items":["**Lamotrigine (Lamictal)** · Titration lente. Le valproate (Dépakote/Dépakine selon forme et indication) freine sa glucuronidation et impose une titration adaptée. Un inducteur comme carbamazépine (Tégrétol) peut au contraire réduire l’exposition. Après interruption, vérifier si une retitration est nécessaire. Éruption avec fièvre, atteinte des muqueuses ou signes généraux = avis urgent.","**Dérivés du valproate** (divalproate — Dépakote ; valpromide — Dépamide ; valproate de sodium — Dépakine) · Vérifier indication et règles en vigueur de prévention des risques liés à la procréation. Ne pas confondre formulations. Contrôler notamment somnolence, poids, bilan hépatique et hématologique selon protocole.","**Quétiapine (Xeroquel LP)** · Substrat CYP3A4 : vérifier clarithromycine (Zeclar), itraconazole (Sporanox), ritonavir (Norvir) et les inducteurs (carbamazépine — Tégrétol, rifampicine — Rifadine). **Olanzapine (Zyprexa)** · CYP1A2, à réévaluer lors de l’arrêt du tabac. Sur ces traitements, revoir poids, glycémie, lipides, orthostatisme et sédation. Revoir la perte de sommeil et les conduites à risque comme signes de rechute. En cas de risque suicidaire immédiat, demander une aide urgente."]},{"title":"Question de révision","items":["Une patiente sous lithium veut acheter de l’ibuprofène après plusieurs jours de diarrhée. Quel risque vérifies-tu ?"]}],"group":"dispensation","exam":"CM2 Boulin · Revoir l’interprétation du prélèvement selon la formulation et le délai, les interactions et la conduite à tenir en cas de signes de toxicité.","references":[],"publicSources":[["RCP · Téralithe LP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67292476/extrait"],["FDA · Exemples cliniques de substrats, inhibiteurs et inducteurs du CYP et des transporteurs","https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems"]],"answer":"La déshydratation et un AINS peuvent augmenter le risque de toxicité du lithium. Demander un avis rapidement, notamment si signes neurologiques ou digestifs inhabituels.","relatedDispensation":["goutte","avc-ait"],"reperesOrdo":[["Téralithe LP · lithium","Thymorégulateur à élimination rénale","Toujours lire l’heure de prise et l’heure du prélèvement. À 12 h et à 24 h, le résultat ne s’interprète pas avec les mêmes repères."],["Advil · ibuprofène / Triatec · ramipril / Esidrex · hydrochlorothiazide","AINS / IEC / thiazidique","Avec lithium : rechercher hausse d’exposition et toxicité. Revoir hydratation, rein, lithémie et conduite prescrite."],["Lamictal · lamotrigine / Dépakote · divalproate","Thymorégulateurs / antiépileptiques","Le valproate ralentit la glucuronidation de la lamotrigine. Vérifier la titration ; éruption avec fièvre ou muqueuses atteintes = avis urgent."],["Xeroquel LP · quétiapine","Antipsychotique atypique, substrat CYP3A4","Rechercher clarithromycine (Zeclar), itraconazole (Sporanox), ritonavir (Norvir) et sédation cumulée."],["Zyprexa · olanzapine","Antipsychotique atypique, en partie CYP1A2","Vérifier poids, glycémie et lipides. L’arrêt du tabac peut modifier l’exposition."]]},"glaucome-dmla":{"title":"Glaucome et DMLA","source":"Cransac · Dispensation · Ronéo du 03/12/2026, p. 3–15","priority":"Œil rouge douloureux avec baisse visuelle ou halos : urgence ophtalmologique. Déformation nouvelle des lignes : avis ophtalmologique rapide.","sections":[{"title":"Glaucome : reconnaître le mécanisme et l’urgence","items":["**Angle ouvert** · Atteinte progressive du nerf optique avec perte du champ visuel, longtemps silencieuse. Une pression intraoculaire (PIO) normale n’exclut pas le diagnostic. Les collyres diminuent la PIO pour limiter la progression.","**Fermeture de l’angle** · L’iris gêne l’évacuation de l’humeur aqueuse chez un œil prédisposé. Douleur oculaire brutale, rougeur, baisse visuelle ou halos avec nausées/vomissements = urgence ophtalmologique. L’acétazolamide (Diamox, inhibiteur systémique de l’anhydrase carbonique) peut faire partie de la prise en charge spécialisée selon le terrain."]},{"title":"Collyres : DCI, spécialités et mécanismes","items":["**Analogues des prostaglandines** (latanoprost — Xalatan ; travoprost — Travatan ; bimatoprost — Lumigan) · Augmentent l’évacuation de l’humeur aqueuse. Xalatan 50 µg/mL : 1 goutte par jour, préférentiellement le soir. Effets repères : hyperhémie, pigmentation de l’iris, modification des cils. Repérer un doublon de prostaglandines dans une association fixe.","**Bêta-bloquants** (timolol — Timoptol ; cartéolol — Cartéol ; bétaxolol — Betoptic) · Diminuent la production d’humeur aqueuse. Timoptol en solution et Timoptol LP ne se substituent pas prise pour prise. Le passage systémique impose de rechercher asthme/BPCO sévère, bradycardie et troubles conductifs. Relever les bêta-bloquants oraux (bisoprolol — Cardensiel) et autres bradycardisants (ivabradine — Procoralan).","**Inhibiteurs de l’anhydrase carbonique** (dorzolamide — Trusopt ; brinzolamide — Azopt) · Diminuent la production d’humeur aqueuse. Vérifier la fonction rénale, le cumul avec l’acétazolamide (Diamox) et la formulation. Pour Azopt en suspension, agiter avant usage selon le RCP.","**Agoniste α2-adrénergique** (brimonidine — Alphagan 0,2 %) · Diminue la production et augmente l’écoulement. Repère RCP : 1 goutte deux fois par jour à environ 12 h d’intervalle. Rechercher fatigue, hypotension, allergie locale, et les interactions du RCP avec les IMAO (p. ex. moclobémide — Moclamine) ou certains antidépresseurs noradrénergiques.","**Associations à décomposer** · Cosopt = dorzolamide + timolol ; Xalacom = latanoprost + timolol ; Combigan = brimonidine + timolol ; Azarga = brinzolamide + timolol. Cosopt + Timoptol donne deux fois du timolol, même si les noms des boîtes diffèrent. Cosopt en solution s’utilise habituellement à 1 goutte deux fois par jour selon le RCP."]},{"title":"Réflexe transversal : antimuscariniques urinaires et angle fermé","items":["**Antimuscariniques de l’hyperactivité vésicale** (oxybutynine — Ditropan ; solifénacine — Vesicare ; trospium — Ceris) · Peuvent favoriser la fermeture de l’angle chez un œil à risque et exposer à rétention urinaire, constipation et sécheresse. Avec le RCP du produit, vérifier le type de glaucome, les troubles de vidange et le cumul anticholinergique (p. ex. hydroxyzine — Atarax ; amitriptyline — Laroxyl).","**Solifénacine (Vesicare)** · Repère usuel 5 mg/j, parfois 10 mg/j selon la réponse. Substrat du CYP3A4 : vérifier les inhibiteurs puissants (itraconazole — Sporanox ; kétoconazole systémique). Le plafond est de 5 mg/j avec un inhibiteur puissant, et l’association est contre-indiquée sur certains terrains rénaux ou hépatiques selon le RCP. Le trospium (Ceris) demande surtout un contrôle rénal.","**Dans l’œil** · Un collyre mydriatique antimuscarinique (tropicamide — Mydriaticum ; atropine — Atropine Alcon) peut aussi poser problème si angle étroit. À l’inverse, la pilocarpine (Pilocarpine Faure) est un agoniste muscarinique myotique. Le mot « glaucome » seul ne suffit pas pour conclure à une CI."]},{"title":"DMLA : reconnaître les injections intravitréennes","items":["**Atrophique versus néovasculaire** · La DMLA atteint la vision centrale. Métamorphopsies, tache centrale ou baisse nouvelle : avis ophtalmologique rapide. Les injections anti-VEGF ciblent principalement la forme néovasculaire (exsudative).","**Anti-VEGF intravitréens** (ranibizumab — Lucentis ; aflibercept — Eylea ; brolucizumab — Beovu). **Anti-VEGF-A et anti-Ang-2** (faricimab — Vabysmo). Le bévacizumab (Avastin) est à reconnaître dans le contexte spécifique de l’usage ophtalmologique encadré, à distinguer de sa voie oncologique IV.","**Vérifications** · Nom, indication, œil, rendez-vous et présentation. Eylea 40 mg/mL et 114,3 mg/mL correspondent à des présentations à schémas différents. Pas de transposition d’intervalle à un autre produit. Après une injection, douleur marquée, rougeur croissante ou baisse visuelle imposent de joindre l’ophtalmologiste en urgence."]},{"title":"Analyse d’ordonnance et conseil","items":["**Lire les principes actifs avant les marques** · Sur Xalacom, repérer le timolol caché ; sur Trusopt, repérer le dorzolamide. Vérifier œil droit/gauche, flacon ou unidose, concentration, jour d’ouverture, conservation et durée d’utilisation.","**Faire démontrer le geste** · Une goutte, sans contact de l’embout. Fermer doucement la paupière et pratiquer l’occlusion nasolacrymale selon le RCP pour limiter le passage systémique. Respecter l’intervalle entre produits ; Xalatan et de nombreux collyres prévoient au moins 5 minutes."]},{"title":"Question de révision","items":["Ordonnance : Xalacom le soir, Timoptol le matin, salbutamol (Ventoline) si besoin. Quelles DCI repères-tu et que vérifies-tu avant de délivrer ?"]}],"group":"dispensation","exam":"ED Cransac du 03/12/2026 · Examiner l’ordonnance d’un patient polymédiqué et à risque de chute. Vérifier le terrain cardiorespiratoire, les collyres et l’instillation.","references":[],"publicSources":[["HAS · Glaucome primitif à angle ouvert","https://www.has-sante.fr/jcms/p_3321655"],["HAS · Anti-VEGF dans la DMLA","https://www.has-sante.fr/jcms/p_3601437/fr/beovu-brolucizumab-degenerescence-maculaire-liee-a-l-age-dmla-oedeme-maculaire-diabetique-omd"],["RCP · Xalatan","https://base-donnees-publique.medicaments.gouv.fr/medicament/60047271/extrait"],["RCP · Alphagan","https://base-donnees-publique.medicaments.gouv.fr/medicament/68451230/extrait"],["RCP · Timoptol","https://base-donnees-publique.medicaments.gouv.fr/medicament/61417407/extrait"],["RCP · solifénacine","https://base-donnees-publique.medicaments.gouv.fr/medicament/68821950/extrait"],["RCP · Cosopt","https://base-donnees-publique.medicaments.gouv.fr/medicament/62782316/extrait"],["RCP · Azopt","https://base-donnees-publique.medicaments.gouv.fr/medicament/60868670/extrait"]],"answer":"Xalacom contient latanoprost et timolol. Timoptol ajoute du timolol. Le salbutamol (Ventoline, β2-agoniste de secours) fait rechercher un asthme ou une obstruction bronchique. Contrôler le doublon et la contre-indication éventuelle avant de valider.","relatedDispensation":["hbp"],"reperesOrdo":[["Xalatan · latanoprost","Analogue des prostaglandines","Facilite l’évacuation de l’humeur aqueuse. 1 goutte par jour, plutôt le soir pour Xalatan."],["Timoptol · timolol","Bêta-bloquant en collyre","Penser asthme, bradycardie et doublon de timolol. Chercher Cosopt, Xalacom, Combigan ou Azarga sur la même ordonnance."],["Trusopt · dorzolamide / Azopt · brinzolamide","Inhibiteurs topiques de l’anhydrase carbonique","Diminuent la production d’humeur aqueuse. Vérifier la fonction rénale et la présence de Diamox (acétazolamide). Azopt est une suspension à agiter."],["Alphagan · brimonidine","Agoniste α2-adrénergique","Contrôler l’association aux IMAO (Moclamine, moclobémide) et penser hypotension ou somnolence."],["Lucentis · ranibizumab / Eylea · aflibercept","Anti-VEGF intravitréens","Penser DMLA néovasculaire. Vérifier présentation, œil et intervalle prescrit. Douleur ou baisse visuelle après IVT = avis urgent."],["Vesicare · solifénacine / Ditropan · oxybutynine / Ceris · trospium","Antimuscariniques urinaires","Chercher risque de fermeture de l’angle, rétention, constipation et cumul anticholinergique. Une indication urologique peut changer la décision en ophtalmologie."]]},"anemies":{"title":"Anémies","source":"Boulin · Dispensation · Ronéo CM1 du 09/09/2026, bilan, fer, folates et B12","priority":"Retrouver l’origine de l’anémie avant de commenter la supplémentation. Fer oral, B9 et B12 répondent à des causes différentes.","sections":[{"title":"Lire le bilan en suivant un ordre fixe","items":["**Hémoglobine → VGM → réticulocytes.** L’Hb anormale définit l’anémie selon le terrain. Le VGM précise microcytose, normocytose ou macrocytose ; les réticulocytes indiquent si la moelle répond. Une microcytose et une ferritine basse orientent vers une carence en fer. Une macrocytose peut relever d’une carence en B12/B9, d’un médicament ou d’une autre cause.","**Ferritine + saturation de la transferrine (CST)** · La ferritine reflète les stocks mais augmente en cas d’inflammation. Dans l’ED, 91 µg/L et CST 15 % demandent de relire la CRP, le contexte et l’indication. Ces valeurs ne fixent pas, à elles seules, une voie IV ou une dose. Chercher la cause : pertes digestives ou gynécologiques, malabsorption, inflammation, rein."]},{"title":"Fer, folates et B12 en DCI + spécialité","items":["**Sel ferreux oral** (sulfate ferreux — Tardyferon 80 mg ; fumarate ferreux — Fumafer 66 mg). Recalculer en fer élémentaire : 1 Tardyferon 80 apporte 80 mg ; 2 comprimés apportent 160 mg. Le RCP de Tardyferon donne 80–160 mg/j chez l’adulte en curatif. Tardyferon B9 associe 50 mg de fer et 350 µg d’acide folique par comprimé dans une indication différente.","**Fer IV** (carboxymaltose ferrique — Ferinject ; complexe d’hydroxyde ferrique-saccharose — Venofer) · Calcul selon la spécialité, le poids et l’Hb ; vérifier perfusion, cumul, hypersensibilité et, sous carboxymaltose, le contexte d’hypophosphatémie. Les préparations ne sont pas interchangeables dose pour dose.","**Folates** (acide folique — Spéciafoldine ; acide folinique — Folinoral) et **vitamine B12** (cyanocobalamine — Vitamine B12 Delagrange). Rechercher une carence en B12 avant de corriger uniquement par B9 : l’anémie peut s’améliorer tandis que l’atteinte neurologique persiste. Malabsorption/Biermer et apport alimentaire insuffisant ne débouchent pas forcément sur la même voie ni la même durée."]},{"title":"Analyse d’ordonnance et conseil","items":["Fer oral + lévothyroxine (Levothyrox), doxycycline (Doxy), ciprofloxacine (Ciflox), calcium (Orocal) ou alendronate (Fosamax) : risque d’interférence d’absorption. Consulter les intervalles RCP par couple et écrire un plan réaliste. Selles foncées fréquentes sous fer ; selles goudronneuses avec malaise ou saignement suspect = avis urgent.","**Méthotrexate** (Imeth, Novatrex, Metoject) · Vérifier indication et rythme hebdomadaire hors protocoles spécifiques. Préciser le jour des folates selon la prescription. L’acide folinique de sauvetage et la supplémentation par acide folique ne désignent pas la même stratégie.","**Suivi** · Tolérance digestive, observance et contrôle de l’Hb puis des réserves selon le prescripteur. Une absence de réponse conduit à vérifier prise réelle, pertes persistantes et diagnostic. Une dyspnée au repos, douleur thoracique ou syncope impose une évaluation urgente."]},{"title":"Question de révision","items":["Avec une ferritine à 91 et un CST à 15 %, pourquoi le contexte et l’inflammation comptent-ils avant de commenter la voie du fer ?"]}],"group":"dispensation","exam":"ED1 Boulin du 09/09/2026 · Interpréter la ferritine et le CST dans le contexte, puis justifier le plan de supplémentation et de surveillance.","references":[],"publicSources":[["HAS · Bilan du fer pour la recherche de carence martiale","https://www.has-sante.fr/jcms/c_1062859/fr/suspicion-de-carence-en-fer-quels-examens-prescrire"],["RCP · Tardyferon","https://base-donnees-publique.medicaments.gouv.fr/medicament/68269288/extrait"],["RCP · Tardyferon B9","https://base-donnees-publique.medicaments.gouv.fr/medicament/64875192/extrait"],["HAS · Examens en cas de suspicion de carence en fer","https://www.has-sante.fr/jcms/c_1062859"],["EMA · Ferinject, information de sécurité IV","https://www.ema.europa.eu/en/medicines/human/referrals/intravenous-iron-containing-medicinal-products"]],"answer":"La ferritine augmente en contexte inflammatoire. Interpréter le CST avec Hb, VGM, ferritine, inflammation et terrain. La voie et la dose de fer dépendent de l’indication et du bilan.","relatedDispensation":["osteoporose"],"reperesOrdo":[["Tardyferon · sulfate ferreux / Fumafer · fumarate ferreux","Fer oral","Recalculer en fer élémentaire : 80 mg pour Tardyferon 80, 66 mg pour Fumafer 66. Vérifier dose totale, durée et bilan."],["Levothyrox · lévothyroxine / Ciflox · ciprofloxacine","Hormone thyroïdienne / fluoroquinolone","Avec du fer ou du calcium, organiser les horaires selon le RCP. L’espacement n’est pas identique pour tous les produits."],["Ferinject · carboxymaltose ferrique / Venofer · fer-saccharose","Fer intraveineux","Vérifier formule de calcul, cumul et plan de surveillance propres à chaque préparation. Sous carboxymaltose, penser hypophosphatémie selon le terrain."],["Spéciafoldine · acide folique / Folinoral · acide folinique","Folates","Clarifier traitement de carence, complément d’un méthotrexate ou sauvetage. En cas de macrocytose, vérifier le statut B12."],["Vitamine B12 Delagrange · cyanocobalamine","Vitamine B12","Relier cause de la carence, voie autorisée de l’ampoule et durée. Penser signes neurologiques possibles."]]},"mucoviscidose":{"title":"Mucoviscidose","source":"Cransac · Dispensation · Ronéo CM1 du 14/09/2026, maladie, CFTR, nutrition et traitements respiratoires","priority":"Reconstituer le schéma du centre spécialisé, repas compris, puis distinguer ce qui est inhalé, ce qui traite une exacerbation et ce qui se prend pour chaque repas.","sections":[{"title":"Relier les traitements à la physiopathologie","items":["Anomalie de CFTR → sécrétions épaisses → obstruction, infections pulmonaires et, chez beaucoup de patients, insuffisance pancréatique exocrine. Identifier le génotype, le poids, l’âge, la formulation et le plan du centre avant de commenter un changement.","**Potentiateur CFTR** (ivacaftor — Kalydeco). **Associations avec correcteurs** (lumacaftor/ivacaftor — Orkambi ; tezacaftor/ivacaftor — Symkevi ; elexacaftor/tezacaftor/ivacaftor — Kaftrio ; vanzacaftor/tezacaftor/deutivacaftor — Alyftrek). Kaftrio et Symkevi nécessitent généralement la prise séparée d’ivacaftor prévue au RCP. Alyftrek a son schéma quotidien propre.","**Exemple de lecture adulte de Kaftrio** · Deux comprimés plus dosés le matin et l’ivacaftor séparé le soir, sous réserve de la présentation, du poids, du terrain et des interactions. Repérer l’aliment contenant des graisses au moment de la prise, le suivi hépatique et le renouvellement sans rupture."]},{"title":"Inhalations, antibiotiques et enzymes pancréatiques","items":["**Bronchodilatateur** (salbutamol — Ventoline) ; **mucolytique enzymatique** (dornase alfa — Pulmozyme 2 500 U/2,5 mL, souvent une unidose nébulisée par jour selon RCP) ; **antibiotiques inhalés** (colistiméthate sodique — Colobreathe ; tobramycine — Tobi ; aztréonam lysine — Cayston). Ces produits ne partagent pas tous le même dispositif. Vérifier le Turbospin pour Colobreathe, les séquences du centre, les cycles et la technique réelle.","**Colobreathe** · Une gélule inhalée deux fois/j selon le RCP de cette forme. La gélule ne s’avale pas. Ne pas convertir les UI entre présentations inhalées de colistiméthate et formes injectables de manière empirique. Sur exacerbation, confirmer l’antibiogramme, l’indication et le plan spécialisé.","**Pancréatine (Créon, Eurobiol)** · Raisonner en unités de lipase par repas/collation et par jour. Pour Créon, les repères RCP en mucoviscidose commencent à 1 000 U/kg/repas avant 4 ans et 500 U/kg/repas dès 4 ans ; ajuster selon repas et symptômes. Revoir une dose dépassant les repères du RCP (2 500 U/kg/repas, 10 000 U/kg/j ou 4 000 U/g de graisses ingérées) avec le centre. Avaler au cours du repas ou immédiatement après selon notice, ne pas croquer les microgranules gastro-résistants."]},{"title":"Interactions : identifie le modulateur avant de conclure","items":["**Ivacaftor** (Kalydeco et composant de Kaftrio) est sensible au CYP3A ; elexacaftor et tezacaftor sont aussi des substrats. Rechercher inhibiteurs puissants (clarithromycine — Zeclar, itraconazole — Sporanox, ritonavir — Norvir) et modérés (fluconazole — Triflucan), et les inducteurs (rifampicine — Rifadine, carbamazépine — Tégrétol, millepertuis). Certains inhibiteurs imposent un calendrier de prises différent ; vérifier précisément le RCP avec le centre.","Avec Orkambi, le lumacaftor induit le CYP3A : revoir les traitements concomitants, y compris les contraceptifs hormonaux (éthinylestradiol/lévonorgestrel — Leeloo). Devant un nouvel antibiotique ou un antifongique, vérifier le schéma avant la première prise."]},{"title":"Question de révision","items":["Comment vérifies-tu qu’un patient recevant Kaftrio n’a perdu aucune prise de son schéma lors du renouvellement ?"]}],"group":"dispensation","exam":"ED1 Cransac du 14/09/2026 · Refaire l’historique des antibiotiques, distinguer la forme inhalée et contrôler les prises d’ivacaftor et la substitution pancréatique.","references":[],"publicSources":[["EMA · Kaftrio","https://www.ema.europa.eu/en/medicines/human/EPAR/kaftrio"],["EMA · Alyftrek","https://www.ema.europa.eu/en/medicines/human/EPAR/alyftrek"],["EMA · Kalydeco","https://www.ema.europa.eu/en/medicines/human/EPAR/kalydeco"],["EMA · Colobreathe","https://www.ema.europa.eu/en/medicines/human/EPAR/colobreathe"],["RCP · Créon 25 000 U","https://base-donnees-publique.medicaments.gouv.fr/medicament/61529057/extrait"],["FDA · Exemples cliniques de substrats, inhibiteurs et inducteurs du CYP et des transporteurs","https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems"]],"answer":"Comparer les deux spécialités et leurs horaires au plan du centre. Le schéma habituel Kaftrio associe l’ivacaftor prescrit. Vérifier forme, prise avec aliment contenant des graisses et interactions.","relatedDispensation":["osteite-fagnoni","goutte"],"reperesOrdo":[["Kaftrio · elexacaftor + tezacaftor + ivacaftor / Kalydeco · ivacaftor","Modulateurs CFTR","Vérifier les deux prises du schéma et l’aliment contenant des graisses. Chercher inhibiteurs ou inducteurs du CYP3A et contrôle hépatique."],["Alyftrek · vanzacaftor + tezacaftor + deutivacaftor","Association modulatrice CFTR","Schéma quotidien propre au produit. Ne pas recopier le schéma de Kaftrio ni ajouter spontanément Kalydeco."],["Colobreathe · colistiméthate sodique","Antibiotique inhalé","Gélule à inhaler avec Turbospin. Vérifier le geste et la présentation. La gélule ne s’avale pas."],["Pulmozyme · dornase alfa","Mucolytique enzymatique nébulisé","Vérifier nébuliseur, mode de conservation et ordre des soins respiratoires selon le plan du centre."],["Créon / Eurobiol · pancréatine","Enzymes pancréatiques","Compter en unités de lipase par repas et collation, puis en cumul quotidien. Ne pas croquer les microgranules gastro-résistants."]]},"osteite-fagnoni":{"title":"Infections ostéo-articulaires","source":"Fagnoni · Dispensation · Ronéo CM2 et ED2 du 06/11/2026","priority":"Reconstituer le diagnostic, le matériel, le germe et le schéma de sortie avant d’évaluer la voie, les doses, le relais et le suivi.","sections":[{"title":"Identifier infection, germe et phase de traitement","items":["Ostéite sur foyer opératoire ou traumatique, ostéomyélite parfois hématogène, arthrite septique, atteinte sur prothèse ou du pied diabétique : ne pas leur appliquer un schéma unique. Relever site, matériel, prélèvements, germe, antibiogramme, geste de contrôle du foyer et durée. Le choix dépend du syndrome et de l’équipe spécialisée.","**Cas d’ED** · Ostéite post-traumatique à Staphylococcus aureus résistant à la méticilline (SARM), daptomycine IV puis relais à discuter. La place des bithérapies et du relais oral dépend notamment du germe, du site et du matériel. La durée est spécifique du protocole."]},{"title":"Repérer les classes et la surveillance","items":["**Lipopeptide** (daptomycine — Cubicin, IV) · CPK avant traitement puis au moins hebdomadaires selon RCP, rein, douleurs/faiblesse musculaire. Vérifier cumul de risque avec une statine (atorvastatine — Tahor ; simvastatine — Zocor). Ne pas utiliser la dose d’une bactériémie ou d’une autre indication comme dose universelle pour l’os.","**Glycopeptide** (vancomycine IV — Vancomycine Viatris, notamment) · Suivi rénal et suivi pharmacologique selon protocole. La vancomycine orale n’est pas un relais systémique pour une infection osseuse.","**Fluoroquinolones** (lévofloxacine — Tavanic ; ciprofloxacine — Ciflox) · Bonne biodisponibilité orale pour certaines indications documentées. Vérifier ClCr, magnésium/fer/calcium selon spécialité, tendinopathie, allongement du QT et antécédents pertinents. Ciprofloxacine inhibe le CYP1A2 ; vérifier notamment la tizanidine (Sirdalud) si présente.","**Rifamycine** (rifampicine — Rifadine/Rimactan) · Inducteur notamment du CYP3A4, du CYP2C9, du CYP2C19 et de la P-gp. Vérifier apixaban (Eliquis), warfarine (Coumadine), tacrolimus (Prograf) et contraceptifs hormonaux (éthinylestradiol/lévonorgestrel — Leeloo). Repérer la coloration orangée attendue des sécrétions et la surveillance hépatique prévue."]},{"title":"Ordonnance de sortie et antalgie","items":["Comparer date de début/fin, dernière dose IV, début du relais oral, posologies, voie, bilans et contacts. Mettre un créneau pour les prélèvements prescrits. En cas de rupture ou problème de tolérance, joindre l’équipe spécialisée avant de modifier le schéma.","**Morphine orale** (Skenan LP, libération prolongée ; Actiskenan, libération immédiate). Dans l’ED, 30 mg de LP matin et soir donnent 60 mg/j de fond ; distinguer toute interdose immédiate et son plafond. Ne pas déduire une conversion systématique. Vérifier douleur, sédation, constipation et autres dépresseurs (alprazolam — Xanax)."]},{"title":"Question de révision","items":["Sur une ordonnance de relais contenant rifampicine et une fluoroquinolone, quels éléments compares-tu à la lettre de sortie ?"]}],"group":"dispensation","exam":"ED2 Fagnoni · Ostéite post-traumatique, daptomycine et discussion d’un relais. Vérifier antibiogramme, CPK, surveillance rénale, interactions et distinction entre morphine LP et immédiate.","references":[],"publicSources":[["SPILF · Infections disco-vertébrales","https://recospilf.infectiologie.com/pathologie/osteo-articulaires/disco-vertebrale/"],["EMA · Cubicin","https://www.ema.europa.eu/en/medicines/human/EPAR/cubicin"],["RCP · Tavanic","https://base-donnees-publique.medicaments.gouv.fr/medicament/64784789/extrait"],["FDA · Exemples cliniques de substrats, inhibiteurs et inducteurs du CYP et des transporteurs","https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems"]],"answer":"Confirmer germe et antibiogramme, chronologie IV–oral, doses, arrêt prévu, analyses biologiques et interactions avec tous les traitements habituels.","relatedDispensation":["endocardite","avc-ait","goutte"],"reperesOrdo":[["Cubicin · daptomycine","Antibiotique lipopeptidique IV","Contrôler CPK de départ puis au moins hebdomadaires, rein et douleurs musculaires. Vérifier statine associée, p. ex. Tahor (atorvastatine)."],["Tavanic · lévofloxacine / Ciflox · ciprofloxacine","Fluoroquinolones","Vérifier antibiogramme, dose rénale, cations, douleurs tendineuses et QT selon le terrain."],["Rifadine · rifampicine","Rifamycine et inducteur CYP/P-gp","Rechercher anticoagulants, contraception et tacrolimus (Prograf). Prévenir sur la coloration orangée des sécrétions."],["Vancomycine Viatris · vancomycine IV","Glycopeptide","Contrôler fonction rénale et suivi pharmacologique. La forme orale n’est pas un relais systémique pour une ostéite."],["Skenan LP / Actiskenan · morphine","Opioïde LP de fond / forme immédiate","Reconstituer dose de fond, interdose, plafond et surveillance. Vérifier sédation, constipation et dépresseurs associés."]]},"endocardite":{"title":"Endocardite infectieuse","source":"Fagnoni · Dispensation · Ronéo CM2 du 06/11/2026, rappel endocardite et antibioprophylaxie","priority":"Faire la différence entre le traitement d’une endocardite et une prescription unique de prévention avant un geste dentaire ciblé.","sections":[{"title":"Endocardite : distinguer traitement curatif et prophylaxie","items":["Endocardite suspectée devant fièvre prolongée, souffle, embolies ou contexte à risque (p. ex. prothèse valvulaire ou antécédent d’endocardite). Orientation rapide, hémocultures et échocardiographie. Si sepsis, détresse ou signe neurologique aigu, appeler le 15. Ne pas utiliser un reste d’antibiotique en attendant le bilan.","**Traitement spécialisé** · Exemples à reconnaître : β-lactamines (amoxicilline — Clamoxyl ; cloxacilline — Orbenine), glycopeptide (vancomycine IV — Vancomycine Viatris), lipopeptide (daptomycine — Cubicin) et aminoside (gentamicine — Gentalline). L’espèce, la sensibilité, le matériel et le site déterminent association et durée. Le relais per os est limité aux situations validées par l’équipe."]},{"title":"Antibioprophylaxie dentaire et contrôle d’ordonnance","items":["**Vérifier trois éléments** · Patient à haut risque, geste invasif concerné, et horaire de prise. Chez l’adulte sans allergie, le repère HAS est l’amoxicilline (Clamoxyl) **2 g par voie orale en dose unique**, dans l’heure qui précède le geste. Toute allergie documentée demande de vérifier le protocole et la molécule de remplacement.","**Alternatives selon la recommandation et le terrain** · Azithromycine (Zithromax, macrolide) ou pristinamycine (Pyostacine, synergistine) dans certains cas. Vérifier l’azithromycine si QT long et les deux si colchicine (Colchicine Opocalcium, marge thérapeutique étroite). Ne pas choisir une alternative sur le seul mot « allergie ».","**Pour le traitement curatif** · Contrôler voie, dose, durée et bilans. Sous gentamicine (Gentalline), revoir fonction rénale, suivi pharmacologique et ototoxicité. Sous daptomycine (Cubicin), contrôler CPK et association à statine (atorvastatine — Tahor). Sous rifampicine (Rifadine), repérer induction CYP/P-gp et interactions."]},{"title":"Question de révision","items":["Un patient avec prothèse valvulaire apporte une dose d’amoxicilline pour un soin dentaire. Quelles trois données vérifies-tu avant de valider ?"]}],"group":"dispensation","exam":"","references":[],"publicSources":[["HAS · Antibioprophylaxie en bucco-dentaire chez le patient à haut risque","https://www.has-sante.fr/jcms/p_3301328/"],["EMA · Cubicin","https://www.ema.europa.eu/en/medicines/human/EPAR/cubicin"],["RCP · Colchicine Opocalcium","https://base-donnees-publique.medicaments.gouv.fr/medicament/68066715/extrait"]],"answer":"Vérifier le profil de haut risque, la nature et l’heure du geste, puis la molécule, la dose et l’allergie éventuelle en fonction du protocole.","relatedDispensation":["osteite-fagnoni","goutte"],"reperesOrdo":[["Clamoxyl · amoxicilline","β-lactamine","Lire le but de la prescription. Dose unique avant un geste dentaire ciblé chez un patient à haut risque, ou schéma curatif prescrit selon le germe."],["Zithromax · azithromycine / Pyostacine · pristinamycine","Macrolide / synergistine","Si prophylaxie alternative, contrôler l’indication, l’allergie et les interactions. Les deux sont contre-indiqués avec la colchicine."],["Gentalline · gentamicine","Aminoside","Vérifier protocole, rein, suivi des concentrations et risque d’ototoxicité. Ne pas transposer d’un germe à l’autre."],["Cubicin · daptomycine","Lipopeptide IV","Chercher le plan de CPK, un traitement par statine et les symptômes musculaires. Vérifier clairement la durée de la cure."]]}};
  const PEC_S1_2027 = {"sevrage":["Petit · PEC · Ronéo CM1 du 18/09/2026, p. 3–23",["Demander heure de la première cigarette, consommation, habitudes, tentatives et traitement déjà essayé. Rechercher une sous-dose si envies ou irritabilité persistent et un surdosage si nausées, céphalées ou palpitations.","Montrer le geste de la gomme ou du dispositif choisi. Si patch et forme rapide sont associés, distinguer couverture de fond et envies ponctuelles. Revoir l’efficacité et la tolérance au prochain contact.","Faire le point sur le tabac, le terrain, la grossesse et les médicaments dont l’exposition peut augmenter après l’arrêt du tabac."],"Envies malgré un patch : reconstituer la dose réelle, son port et les situations d’envie avant d’ajuster le plan."],"voyage":["Petit · PEC · Ronéo CM2 du 18/09/2026, Le voyageur",["Préciser destination, dates, climat, âge, grossesse, terrain et traitements. Vérifier en amont les vaccins et indications de prophylaxie du paludisme selon destination.","Diarrhée : reconstituer gravité et hydratation. Fièvre après séjour en zone impaludée, sang dans les selles ou déshydratation significative justifient une évaluation urgente.","Pour répulsifs, protections, traitement chronique et décalage horaire, retenir la méthode de conseil et lire les modalités propres au produit et au trajet."],"Au retour d’une zone impaludée, la fièvre reste une urgence même si la prophylaxie a été prise."],"ophtalmo":["Petit · PEC · Ronéo ophtalmologie–otologie du 22/09/2026, p. 3–36",["Œil rouge : préciser douleur, baisse visuelle, lentilles, photophobie, choc ou projection. Douleur, baisse de vision, traumatisme ou suspicion d’atteinte cornéenne changent le tri.","Oreille bouchée : distinguer cérumen, corps étranger, douleur, écoulement et baisse brutale de l’audition. Les gestes de lavage ou gouttes supposent de vérifier la situation du tympan.","Revoir en priorité bouchon de cérumen, otite moyenne aiguë et otite externe, explicitement signalés dans le ronéo."],"Une douleur oculaire avec baisse visuelle chez un porteur de lentilles demande un examen urgent."],"dermato":["Petit · PEC · Ronéos CM4–CM5 du 22/09/2026 et diaporama 2026–2027",["Décrire lésion, siège, ancienneté, extension, douleur ou prurit, fièvre, immunodépression et produits déjà utilisés. Rechercher un zona proche de l’œil, une surinfection ou une atteinte des muqueuses.","Distinguer dermatoses virales, parasitaires, fongiques, bactériennes et inflammatoires. Illustrer la décision par traitement local, mesures d’hygiène ou orientation.","Dermocorticoïdes : préciser zone, puissance, forme, quantité et durée. Expliquer le geste avec le produit prescrit. Revoir les passages du CM sur photoprotection, urticaire, eczéma et hyperkératose."],"Une éruption douloureuse unilatérale près de l’œil avec vésicules oriente en urgence."],"sport":["Petit · PEC · Ronéos CM5 du 22/09 et CM6 du 02/10/2026, diaporama Sportif",["Entorse : demander mécanisme, possibilité d’appui, douleur osseuse, gonflement et antécédents. Orientation avant orthèse si fracture ou lésion sérieuse suspectée.","Lombalgie : vérifier traumatisme, fièvre et déficit neurologique. Sur une lombalgie commune, préciser ce que la personne peut reprendre progressivement.","Genou, ampoules et dopage : le CM6 sépare conseils, orthèses et points à retenir. Le ronéo signale que l’entorse du genou est peu attendue en cas d’examen."],"Pour une prescription d’orthèse, montrer l’essayage et faire remettre le dispositif par la personne."],"attelles":["Petit · PEC · Ronéos CM5–CM6 et diaporama Sportif, guide d’essayage",["Vérifier côté, zone, indication, taille, modèle, état cutané et consignes d’appui. Identifier support souple, stabilisation et immobilisation.","Faire une mesure propre au modèle. Contrôler maintien, absence de compression, points de pression et port dans la chaussure si applicable.","Montrer le retrait et la remise. Si douleur croissante, engourdissement, changement de couleur ou mauvaise tolérance, réévaluer sans attendre."],"Utiliser le tableau mensurable de la notice du produit quand la taille change d’une marque à l’autre."],"anxiete":["Petit · PEC · Ronéo CM6 du 02/10/2026, Insomnie, anxiété et fatigue",["Préciser ancienneté, rythme, retentissement, somnolence, consommation de médicaments, alcool ou café. Chercher des pauses respiratoires, un trouble psychique ou une autre cause.","Commencer par les mesures de sommeil. Vérifier les interactions, l’âge, la grossesse et la somnolence avant tout médicament ou complément.","En cas de benzodiazépine ou d’apparenté chronique, vérifier la prescription et le plan de diminution. Pas d’arrêt brutal improvisé."],"Sur une plainte de fatigue, identifier d’abord retentissement et cause possible avant de proposer un produit."],"urgence":["Petit · PEC · Ronéos CM6–CM7 du 02/10/2026, Premiers soins et urgences",["Regarder conscience, respiration, signes généraux et gravité. Identifier urgence vitale, plaie grave, brûlure à risque ou réaction anaphylactique.","Vérifier la situation avant un produit : profondeur et étendue, localisation, statut vaccinal, anticoagulants, mécanisme et délai.","Savoir expliquer le geste avec l’auto-injecteur d’adrénaline et l’appel du 15/112. Se référer au dispositif prescrit et aux consignes d’urgence."],"En cas de détresse après une piqûre, traiter l’alerte comme une urgence et suivre la conduite d’anaphylaxie."],"contraception-urgence":["Petit · PEC · Ronéo CM7 du 02/10/2026, « Contraception et test de grossesse »",["Reconstituer l’heure du rapport, les autres rapports du cycle, la contraception habituelle, les oublis, le délai et les traitements inducteurs enzymatiques.","Discuter la méthode selon le délai, les interactions et la situation. Le DIU au cuivre est une option à faire évaluer rapidement. Expliquer la protection après la prise et la reprise de la contraception selon la méthode.","Dire quand faire le test, en explicitant la date de départ du délai. En cas de douleur pelvienne importante, symptômes de grossesse ou anomalie préoccupante, demander un avis."],"Après ulipristal, vérifier les consignes de reprise d’une contraception progestative et le délai de protection mécanique."],"menopause":["Delemasure–Chalumeau · PEC · Ronéos CM1 du 25/11 et CM2 du 02/12/2026, SGUM p. 2–19 du CM2",["Identifier bouffées de chaleur, sécheresse vulvo-vaginale, signes urinaires, troubles de l’humeur ou du sommeil. Écarter un saignement postménopausique, une douleur pelvienne ou une infection à évaluer.","Pour une sécheresse régulière, revoir les hydratants locaux. Pour une gêne liée au rapport, vérifier le lubrifiant et sa compatibilité. Pour une cystite, dérouler les critères du parcours officinal et ses exclusions.","Distinguer conseils de confort et traitement médical. Revoir les interactions des produits de l’humeur, le terrain vasculaire et osseux, l’évaluation du sommeil et le suivi."],"Un saignement après la ménopause doit être évalué, même si la demande porte sur un gel contre la sécheresse."]};
  const COMPLEMENTS_S1 = new Set(["asthme-fagnoni", "bpco-fagnoni", "hta-fagnoni", "diabete-fagnoni", "iatrogenie-onco"]);
  for (const map of NEUROPSY_PH3.maps) {
    FICHES_COURS.push({
      id: map.id, title: map.title, source: map.source, group: "neuropsy-ph3",
      sections: [{ title: "Molécules de la carte", items: [...new Set(map.spots.map(([name]) => name))] }],
    });
  }
  const sectionsCours = [
    ["dispensation", "Dispensation · 2026–2027"],
    ["pec", "Prise en charge au comptoir · 2026–2027"],
    ["commentaire", "Commentaire d’ordonnance"],
    ["neuropsy-ph3", "Neuropsy · cartes mentales PH3"],
    ["complement", "Compléments · supports 2025–2026"]
  ];
  for (const [id, nouveau] of Object.entries(DISPENSATION_S1_2027)) {
    const index = FICHES_COURS.findIndex(f => f.id === id);
    if (index < 0) FICHES_COURS.push({ id, ...nouveau });
    else FICHES_COURS[index] = { ...FICHES_COURS[index], ...nouveau };
  }
  for (const f of FICHES_COURS) {
    if (f.group) continue;
    if (COMPLEMENTS_S1.has(f.id)) {
      f.group = "complement";
      f.references = (f.references || []).filter(key => key !== "fagnoniED26");
    } else if (f.id === "commentaire") {
      f.group = "commentaire";
      f.source = "PH5 S1 2026–2027 · ED de commentaire d’ordonnance et supports transmis";
      f.atelier = ["Partir de l’indication et du terrain, puis contrôler la cohérence ligne par ligne.", "Hiérarchiser l’alerte, préciser le risque et proposer une conduite argumentée au prescripteur.", "Donner un plan de prise précis et faire reformuler les consignes, en prévoyant la surveillance."];
    } else {
      f.group = "pec";
      if (PEC_S1_2027[f.id]) [f.source, f.atelier, f.rappel] = PEC_S1_2027[f.id];
    }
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
    {titre:"Poux · p. 27–30",orientation:"**Orienter** si surinfection ou échec après vérification des modalités d'application et de l'absence de réinfestation.",traitement:"Diméticone (Pouxit, Paranix) et autres produits à action physique. **Repère du CM et de l’ED, J0 et J7.** Suivre le temps de pose et le renouvellement propres à la présentation choisie, puis contrôler au peigne fin.",conseils:"Contrôler entourage, respecter notice et durée, éviter sprays notamment si asthme ; ne pas traiter préventivement une personne non infestée."},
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
    {titre:"Alopécies · p. 103–107",orientation:"**ORIENTATION** : moins de 18 ans, chute brutale, chute localisée/en plaques ou avec prurit, dermatose, traumatisme, pelade, absence d'amélioration après plusieurs mois.",traitement:"**Minoxidil ALOPEXY® 2 ou 5 % : 1 mL matin ET soir** sur cuir chevelu sec, **6 pulvérisations = 1 mL pour la pompe d’Alopexy 50 mg/mL selon sa notice** (7 dans la diapo), du centre vers périphérie. **Effet à partir de 3 mois**, repousse **6–12 mois** ; **Antécédent cardiaque : avis médical préalable**, le cours en fait un critère d’orientation. Alopexy 50 mg/mL est indiqué chez l’homme pour cette spécialité. **Finastéride oral 1 mg** sur prescription (cours : hommes 18–41 ans, attestation annuelle) ; risques sexuels et psychiatriques. Finastéride local FINCREZO® 1–4 pulvérisations/j selon surface.",conseils:"**Minoxidil : cheveux secs, respecter quantité, prévenir irritations, squames et hypotension**. Brosses à poils naturels, limiter défrisage/colorations/chaleur ; shampooing doux. Compléments alimentaires : **efficacité incertaine**."},
    {titre:"Lucite estivale bénigne · p. 108–109",orientation:"Orienter si diagnostic incertain ou réaction importante ; critères précis non détaillés dans le cours.",traitement:"**Dermocorticoïde d'activité faible localement** ; nettoyant sans savon, crème/gel apaisant hydratant ; **anti-H1 oral si prurit intense**.",conseils:"**Prévention solaire** : ombre, vêtements couvrants, chapeau, SPF adapté, éviter heures de fort UV ; compléments pour préparer la peau : **efficacité non démontrée dans le cours**."},
    {titre:"Protection solaire · p. 110–119",orientation:"**Repérer lésion suspecte selon ABCDE** (asymétrie, bords, couleur, diamètre, évolution) et orienter vers dermatologue.",traitement:"**Photoprotection : ombre entre 12 h et 16 h en métropole** si UV > 3, vêtements couvrants, chapeau, lunettes CE catégorie 3/4, **écran solaire à renouveler toutes les 2 heures ET après chaque baignade**. Quantité nécessaire **2 mg/cm²**. **SPF = protection UVB**, logo UVA = protection UVA ; filtres minéraux (ZnO, TiO2) ou organiques. Choisir selon phototype, peau, activité et localisation.",conseils:"**Éviter exposition solaire avant 2 ans** ; crème visage, stick lèvres/nez/oreilles, lait pour surfaces étendues ; **éviter brumes** (quantité insuffisante). Bronzage ≠ protection. Produits pour préparer au soleil : **aucune protection UV**, après-soleil : hydratation."},
    {titre:"Dermocorticoïdes · p. 120–129",orientation:"**Ne pas appliquer sur dermatoses infectieuses notamment herpès/varicelle**, ni lésions d'acné/rosacée ou érythème fessier selon cours ; vérifier diagnostic, puissance et localisation.",traitement:"**1 à 2 applications/j selon prescription** ; appliquer suffisamment largement sur les zones atteintes, faire pénétrer ; **arrêter lorsque la peau redevient normale** (plus de rougeur/prurit), **pas de décroissance systématique nécessaire selon le cours**. **1 unité phalangette ≈ 0,5 g = surface des deux paumes d'un adulte**. Choix de puissance selon site, âge et sévérité ; **l'excipient peut modifier l'activité** (ex. DIPROSONE/DIPROLENE, LOCAPRED/LOCATOP).",conseils:"**Rassurer sur la corticophobie** : effets indésirables rares si bien utilisés ; expliquer dose, surface et durée, ne pas sous-appliquer ; surveiller atrophie/amincissement cutané en cas de mésusage ; ne pas confondre avec antifongique ou antibiotique."},
    {titre:"Impétigo · p. 55–57",orientation:"**Orienter si forme grave** : ecthyma, > 2 % de surface cutanée, > 6 lésions ou extension rapide. Chez le jeune enfant, l'ATB locale est souvent nécessaire selon le cours.",traitement:"**1re intention : mesures d'hygiène**. Mupirocine locale chez l'enfant selon prescription (2–3 applications/j pendant 5 j). **Forme grave : antibiothérapie orale, sans molécule/posologie à mémoriser d'après l'annotation du ronéo.**",conseils:"Laver à l'eau et au savon plusieurs fois/j (pas d'antiseptique), sécher avec serviette dédiée, mains propres, pansements secs, ongles courts, éviter yeux/grattage ; éviction scolaire si lésions impossibles à couvrir."},
    {titre:"Érysipèle / DHBNN · p. 58–59",orientation:"**ORIENTATION MÉDICALE SYSTÉMATIQUE.** Placard inflammatoire fébrile, porte d'entrée cutanée ; extension rapide ou douleur intense = gravité.",traitement:"**Amoxicilline adulte : 50 mg/kg/j en 3 prises, maximum 6 g/j, 7 jours.** Si allergie aux pénicillines : pristinamycine **1 g × 3/j** ou clindamycine **1,8 g/j en 3 prises** (jusqu'à 2,4 g/j si > 100 kg), 7 jours. Si morsure : **amoxicilline/acide clavulanique** (schéma spécifique non exigé selon ton ronéo).",conseils:"Repérer la porte d'entrée, vérifier allergie, observance, évolution clinique et signes d'aggravation ; ne pas gérer comme simple rougeur en automédication."},
    {titre:"Furoncle · p. 60–61",orientation:"**Orientation médicale systématique à discuter selon le cours** ; impérative si anthrax, lésions multiples, fièvre ou abcédation.",traitement:"Isolé : ne pas manipuler, lavage eau-savon 1 fois/j, protection par pansement, **pas d'antibiotique**. Compliqué : mesures d'hygiène et antibiothérapie orale prescrite ; incision par professionnel si nécessaire.",conseils:"Ne pas percer ni presser, lavage des mains et surveillance extension/fièvre."},
    {titre:"Panaris péri-unguéal · p. 62–64",orientation:"**Orienter** si abcès, absence d'amélioration après 3 jours, diabète, immunodépression ou ongle incarné (podologue).",traitement:"Sans abcès : lavage eau-savon puis séchage, pansement sec, **bains d'eau chaude 15 min, 4 fois/j**. Le cours ne retient pas de plus-value des bains d'Hexomédine. Cas à risque : antibiotique oral sur prescription.",conseils:"Éviter traumatismes et manipulation d'aliments ; surveiller douleur, tuméfaction, pus et extension."}
  ];
  const PEC_PROTOCOLS = {"Verrues":[["Cryothérapie WARTNER Cryopharma","Main 20 s ; pied 40 s ; attendre 14 j ; maximum 3 applications","Nettoyer et sécher, appliquer l'embout sur la verrue selon la notice. Le froid provoque la nécrose. Vérifier localisation, âge et contre-indications."],["Kératolytiques DUOFILM, KERAFILM, POMMADE COCHON","1 fois/j, de préférence le soir","Nettoyer/sécher, protéger la peau saine avec un vernis, limer légèrement avant chaque nouvelle application, appliquer uniquement sur la verrue. Éviter acides très corrosifs."]],"Condylomes":[["Podophyllotoxine CONDYLINE","2 fois/j pendant 3 j ; renouvelable chaque semaine, max 5 semaines","Traitement après consultation. Vérifier le schéma à chaque délivrance selon le CM."]],"Molluscum contagiosum":[["Hygiène et protection des lésions","Quotidien","Lavage des mains, pansement, ne pas partager le linge, sécher les lésions en dernier, ongles courts. Cryothérapie et curetage : traitements médicaux douloureux."]],"Herpès labial":[["Aciclovir crème ACTIVIR","5 fois/j pendant 5 j","Débuter aux picotements, idéalement dans les 12 premières heures. Mains propres, application locale. Éviter contacts buccaux ; pas de corticoïde."]],"Varicelle":[["Chlorhexidine aqueuse DIASEPTYL","1 à 2 fois/j","Soins locaux avec antiseptique aqueux, produit lavant sans savon, spray asséchant ; paracétamol si besoin. Pas d'AINS, d'aspirine ou d'éosine."]],"Zona":[["Valaciclovir ZELITREX 500 mg","2 comprimés 3 fois/j pendant 7 j","Antiviral prescrit, à débuter dans les 72 h. Zona ophtalmique : urgence."],["Lidocaïne VERSATIS","Max 12 h de pose ; max 3 emplâtres simultanés","Emplâtres prescrits pour douleurs neuropathiques post-zostériennes."]],"Poux":[["Diméthicone POUXIT, PARANIX","CM et ED, seconde application à J7 si le protocole du produit le prévoit","Lotion sur cheveux secs, temps de pose selon spécialité, shampoing doux, puis peigne fin. Ne pas traiter les personnes non infestées."],["Peigne fin et environnement","Peigne 30 min, 2 à 3 fois/j selon CM","Cheveux mouillés ; linge à 60 °C ou sac clos 15 jours. Éviter sprays, surtout asthmatiques."]],"Gale":[["Perméthrine TOPISCAB","J0 et J8 ; pose 8 h","Fine couche le soir selon zones indiquées, puis lavage eau-savon. Traitement des contacts."],["Benzoate de benzyle ASCABIOL","J0 et J8 ; pose 24 h (12 h avant 2 ans)","Deux badigeonnements espacés de 15 min (un seul avant 2 ans), puis lavage eau-savon."],["Ivermectine STROMECTOL","200 µg/kg en une prise selon prescription","À distance des repas : 2 h avant et après ; deuxième dose J21 non systématique selon CM."],["APAR environnement","Pulvériser à 30 cm ; laisser agir 4 h","Aérer ; ne pas utiliser literie pendant 12 h ni vêtements pendant 2 h. Linge à plus de 60 °C ou sac hermétique 4 j."]],"Tiques":[["Tire-tique","Retrait dès découverte","Retirer uniquement avec tire-tique, désinfecter, surveiller 1 mois. Pas d'éther."],["Amoxicilline, érythème migrant","Adulte 3–4 g/j en 3 prises ; enfant 50 mg/kg/j en 3 prises ; 14 j","Après diagnostic médical ; parfois 21 j si lésions multiples ou signes généraux selon CM."],["Doxycycline, érythème migrant","Adulte 200 mg/j en 2 prises ; enfant >8 ans 4 mg/kg/j en 2 prises (max 200 mg) ; 14 ou 21 j","Sur prescription. Alternative du CM : azithromycine 500 mg/j pendant 7 j."]],"Mycoses cutanées":[["Éconazole, ciclopirox local","CM : 2 applications/j pendant 7 j puis 2 semaines si efficace","Nettoyer et sécher. Crème/gel sur peau, poudre dans les plis, spray/solution zones pileuses. Vérifier notice par spécialité."]],"Mycoses génitales":[["MYLEUGYNE (éconazole)","1 ovule le soir","Voie vaginale ; CM : possibilité de renouveler le lendemain matin en cas de récidive."],["LOMEXIN (fenticonazole)","1 ovule le soir, renouveler à J3","Introduire par voie vaginale ; bien distinguer des autres schémas."],["MONAZOL (sertaconazole)","1 ovule le soir, renouveler à J7","Introduire par voie vaginale."],["MYCOHYDRALIN (clotrimazole)","200 mg : 1 comprimé vaginal/j pendant 3 j ; 500 mg : 1 prise, renouvelable J3 si symptômes","Introduire par voie vaginale. Conseils d'hygiène et orientation si signes atypiques."]],"Impétigo":[["Mupirocine locale","2 à 3 applications/j pendant 5 j chez enfant selon prescription","Laver eau-savon, sécher, appliquer, pansement sec. Pas d'antiseptique systématique selon CM."]],"Érysipèle / DHBNN":[["Amoxicilline","50 mg/kg/j en 3 prises, max 6 g/j pendant 7 j","Consultation systématique. Vérifier allergie. Si morsure, amoxicilline/acide clavulanique selon CM."],["Pristinamycine / clindamycine","Pristinamycine 1 g 3 fois/j ; clindamycine 1,8 g/j en 3 prises (2,4 g si >100 kg) ; 7 j","Alternatives prescrites si allergie pénicillines."]],"Furoncle":[["Soins locaux","Lavage eau-savon 1 fois/j","Ne pas percer ni manipuler ; protéger avec pansement. Pas d'antibiotique si isolé selon CM."]],"Panaris péri-unguéal":[["Bains chauds et pansement","15 min, 4 fois/j","Si pas d'abcès : eau-savon, séchage, bains chauds, pansement sec. Orienter si abcès, terrain à risque ou échec J3."]],"Acné":[["CURASPOT 5 % (peroxyde de benzoyle)","1 à 2 fois/j, peau sensible 1 fois/j","Sur peau propre et sèche, laisser agir 1 à 5 minutes puis rincer. Irritation, photosensibilisation, décoloration des textiles."],["Rétinoïdes locaux trétinoïne, adapalène","Le soir un jour sur deux, puis tous les soirs si toléré","Mains propres, peau sèche, petite quantité, hydratant matin et protection solaire. CI grossesse/allaitement."],["Doxycycline / lymécycline","100 mg/j / 300 mg/j","Sur prescription ; photosensibilité, œsophagite, interactions fer, zinc, calcium, vitamine A."]],"Rosacée":[["ROZEX (métronidazole), FINACEA (acide azélaïque)","2 applications/j pour chacun selon CM","Application locale ; nettoyant doux à l'eau tiède. Pas de dermocorticoïdes."],["Doxycycline orale","50 mg/j pendant 3 à 4 mois","Formes sévères sur prescription ; réévaluation."]],"Psoriasis":[["ENSTILAR (calcipotriol + bétaméthasone)","1 fois/j pendant 4 semaines ; max 15 g/j et 30 % surface","Agiter, pulvériser à au moins 3 cm, flacon non horizontal. 2 s = 0,5 g ; 60 g doit durer au moins 4 j."]],"Dermatite séborrhéique":[["SEBIPROX (ciclopirox shampooing)","2 à 3 fois/semaine","Cuir chevelu ; mode d'emploi exact selon notice. Éviter bains chauds et frottements."],["MYCOSTER crème (ciclopirox)","2 fois/j pendant 4 semaines","Visage/thorax selon prescription."],["KELUAL DS","Shampooing 2–3 fois/semaine 3–6 semaines puis 1–2 fois/semaine ; crème 2 fois/j 2 semaines puis 2 fois/semaine","Entretien : 2–4 applications/mois selon CM."]],"Urticaire":[["Cétirizine / loratadine","CM : cétirizine dès 6 ans, ½ à 1 cp/j selon âge ; loratadine dès 12 ans 1 cp/j","Vérifier âge et spécialité. Œdème langue/lèvres avec gêne respiratoire : urgence."]],"Eczéma de contact / dermatite atopique":[["Émollient et dermocorticoïde","Émollient après douche ; dermocorticoïde selon ordonnance","Nettoyant surgras sans savon, douche tiède, tamponner. Ne pas hydrater les plaques suintantes selon CM ; choisir puissance DC selon âge et site."]],"Alopécies":[["ALOPEXY (minoxidil)","1 mL matin et soir. Alopexy 50 mg/mL, 6 pulvérisations selon la notice de cette pompe","Sur cuir chevelu sec, du centre vers périphérie. Résultat après 3 mois ; repousse 6–12 mois."]],"Kératose actinique":[["ALDARA (imiquimod)","3 applications/semaine pendant 4 semaines","Laver/sécher, appliquer, laver mains avant/après. Dermatologue systématique."],["ZYCLARA (imiquimod)","1 fois/j 2 semaines, pause 2 semaines, puis 2 semaines","Schéma différent d'ALDARA, vérifier prescription."],["EFFUDIX (fluorouracile)","1 à 2 fois/j pendant 3 à 4 semaines","Laver/sécher, appliquer sur lésions, laver mains. Réaction inflammatoire attendue."]],"Dermocorticoïdes":[["Dermocorticoïdes locaux","1 à 2 applications/j selon spécialité","Appliquer sur toute zone atteinte. 1 unité phalangette = 0,5 g = 2 paumes. Arrêter peau normale selon CM ; pas de décroissance systématique."]],"Protection solaire":[["Écrans solaires","Renouveler toutes les 2 h et après baignade","Quantité suffisante : 2 mg/cm² ; crème visage, stick lèvres/nez/oreilles, lait corps. Éviter brumes."]],"Cors, durillons, hyperkératose":[["Kératolytiques / hydrocolloïdes","Selon spécialité","Bain de pieds, sécher, limer doucement, protéger peau saine, appliquer sur cor ; hydrocolloïde jusqu'au décollement. Orienter diabète/neuropathie."]],"Tatouages et piercings":[["Soins de tatouage","Nettoyage 2 fois/j ; cicatrisant 2 à 3 fois/j","Mains propres, eau tiède/savon doux, rinçage, séchage, antiseptique aqueux puis crème. Pas d'alcool."],["Piercing buccal","Bain de bouche sans alcool 2 fois/j pendant 7 j","Brossage des dents, éviter manipulations, consulter si infection."]],"Gelures":[["Réchauffement","Progressif","Mains sous aisselles ou bain tiède ; pas de massage, frottement ni chaleur sèche. Orienter si cloques/perte sensibilité."]],"Lucite estivale bénigne":[["Soins locaux","Selon prescription","Nettoyant sans savon, apaisant ; dermocorticoïde faible ou anti-H1 si prurit important. Photoprotection."]],"Hyperhidrose":[["Sels d'aluminium ETIAXIL","Selon notice","Antitranspirant obstruant les canaux sudoripares. Le CM ne détaille pas la fréquence par spécialité."]],"Chenilles processionnaires":[["Anti-H1 / dermocorticoïdes","Selon prescription","Symptomatique ; éviter poils urticants. Pas de posologie précisée dans le CM."]]};
  const complementsDermatologie = {
  "Verrues": [
    [
      "choix",
      "Choisir un traitement et éviter la brûlure",
      "Une verrue gênante, douloureuse ou exposée aux chocs peut être traitée après nettoyage et séchage. Le diaporama présente cryothérapie (froid sec d’environ −50 °C à l’officine, azote liquide à −196 °C chez le dermatologue), puis kératolytiques. Le traitement ne prévient pas une récidive.\nLe cours cite les acides salicylique (Le Diable, Pommade Cochon 50 %), salicylique/lactique (Duofilm, Kerafilm), formique (Objectif Zéro Verrue) et trichloracétique (certaines présentations Wartner). Ne pas transposer les fréquences entre eux. Les fortes concentrations et acides très corrosifs risquent brûlure, cicatrice et déficit sensitif. Vérifier la localisation, le terrain et l’âge dans la notice."
    ]
  ],
  "Condylomes": [
    [
      "specialites",
      "Repères sur prescription · diapo 10",
      "Le cours cite podophyllotoxine (Condyline) et imiquimod (Aldara). Zyclara est cité dans le contexte d’une rupture et son indication est la kératose actinique. Vérifier la spécialité, le schéma et la tolérance avant chaque délivrance. Expliquer prévention HPV, vaccination et protection des rapports."
    ]
  ],
  "Molluscum contagiosum": [
    [
      "hygiene",
      "Protéger les lésions",
      "La guérison spontanée est fréquente en quelques mois. Couvrir les lésions qui frottent, sécher les zones atteintes en dernier, laver le linge en contact et limiter le grattage. Le cours évoque hydroxyde de potassium jusqu’à la réaction locale (2–10 jours dans son exemple), à titre indicatif. Efficacité incertaine et produit corrosif (brûlure, rougeur, dyschromie)."
    ]
  ],
  "Herpès labial": [
    [
      "mode-oral",
      "Distinguer crème, crise et traitement de fond · diapos 15–17",
      "**Au comptoir.** Demander localisation, délai depuis les picotements, récidives, taille, fièvre, immunodépression et contact avec nouveau-né. Expliquer lavage des mains, aucun baiser ni contact de la lésion avec le nourrisson jusqu’à cicatrisation, pas de corticoïde. Les patchs hydrocolloïdes protègent du grattage, leur bénéfice sur la durée reste incertain. Le cours cite docosanol (Erazaban), aromathérapie et homéopathie sans retenir d’efficacité suffisante pour les recommander.\n**Diapo 15 · Exemples sur ordonnance.** En crise, valaciclovir 2 g puis 2 g 12 h plus tard sur un jour dans le schéma spécifique de l’herpès labial, ou aciclovir oral 200 mg 5 fois/j pendant 5 à 10 jours dans le support. En prévention, le cours cite valaciclovir 500 mg/j chez l’immunocompétent ou 500 mg 2 fois/j si immunodéprimé, ou aciclovir 400 mg 2 fois/j. Vérifier indication, durée, clairance rénale et hydratation. Ces schémas sont distincts du zona, de la crème et des autres formes d’herpès.",
      "dermaActivir"
    ]
  ],
  "Varicelle": [
    [
      "vaccination",
      "Soins, prévention et vaccination ciblée",
      "Transmission aérienne et par contact avec les vésicules. Éviter la collectivité pendant la phase contagieuse selon le cours et prévenir l’exposition des personnes vulnérables. Grossesse, nouveau-né, immunodépression ou signes de surinfection nécessitent un avis médical rapide. Le cours cite desloratadine si prescrite pour le prurit, asséchant adapté, produit lavant doux et paracétamol si nécessaire. **Pas d’AINS ni d’aspirine.** Pour le nettoyage de routine, l’Assurance Maladie privilégie eau et savon.\nVaccins vivants Varivax et Varilrix à partir de 12 mois dans le cours, prévention ciblée après vérification des antécédents (adolescents, femmes en âge de procréer ou après une première grossesse, entourage de personnes fragiles, candidats à une greffe et certaines professions). Deux injections selon spécialité (repères du CM, 4–8 semaines pour Varivax ou 6–10 pour Varilrix). Après exposition, avis rapide pour vérifier l’indication d’une vaccination dans les 3 jours. Contre-indiqués pendant la grossesse et chez les personnes immunodéprimées selon le calendrier.",
      "dermaVaricelle"
    ]
  ],
  "Zona": [
    [
      "soins",
      "Soulager, protéger et orienter",
      "Éruption douloureuse d’un dermatome, évolution habituelle sur quelques semaines. Les vésicules peuvent transmettre le VZV et provoquer une varicelle chez une personne non immunisée. Mains propres, couvrir si possible, protéger femmes enceintes non immunisées, nouveau-nés et personnes immunodéprimées. Paracétamol si adapté en attendant l’avis.\nValaciclovir du cours, 1 g 3 fois/j 7 jours, le plus tôt possible, idéalement sous 72 h, à vérifier selon indication et fonction rénale. Douleur post-zostérienne sur peau guérie, Versatis prescrit, au plus 3 emplâtres et 12 h de port sur 24 h. Shingrix, 2 doses (2 à 6 mois dans le cours), dès 65 ans et selon recommandations pour les adultes immunodéprimés dès 18 ans, y compris si antécédent de zona.",
      "dermaZona"
    ]
  ],
  "Poux": [
    [
      "ed23",
      "ED 1, cas 23 · enfant asthmatique et fratrie",
      "==Vérifier qui a des poux vivants et traiter uniquement les personnes infestées. Chez une enfant asthmatique, proposer une lotion sans pulvérisation.== Demander date, signes de surinfection, essais et technique, antécédents et enfants concernés. Une lente collée se distingue d’une pellicule, mais une lente isolée ne prouve pas une infestation active. L’ED donne un schéma J0/J7, à ajuster à la notice du produit choisi. Le Pouxit XF en lotion montré dans le cas se pose 15 min sur cheveux secs, puis appliquer le shampooing avant de mouiller, laver et rincer. Son protocole fabricant prévoit une application. Le CM cite aussi Paranix, huile de silicone, et Duo LP Pro (ester de triglycérides).\n**Au peigne et dans la maison.** Dans l’ED, peigne fin sur cheveux humides 30 min, 2–3 fois/j la première semaine, puis 2–3 fois/semaine pendant 1–2 semaines. Vérifier toute la fratrie, traiter le même jour les personnes infestées. Linge en contact à 60 °C, sèche-linge chaud si compatible ou sac clos 15 jours dans le protocole de l’ED. Pour un produit d’environnement cité dans l’ED, respecter la notice, aspirer, ventiler et tenir enfants, asthmatiques et animaux à l’écart. Le lavage et le nettoyage du linge en contact sont la priorité.",
      "dermaPoux"
    ]
  ],
  "Gale": [
    [
      "chronologie",
      "Synchroniser traitement, contacts et linge · diapos 31–37",
      "Incubation de 3 à 6 semaines dans le cours avec transmission possible avant les signes. Sillons, prurit nocturne et entourage qui se gratte. Examiner la topographie selon l’âge. Consultation du patient et des contacts proches pour traiter ensemble, même si certains n’ont pas de symptômes. Le prurit peut persister après traitement. De nouvelles lésions, la surinfection ou la persistance au-delà de quatre semaines justifient un avis.\n**Topiscab 5 %.** Dès 2 mois selon la notice, deux applications séparées d’au moins 7 jours et d’au plus 14 jours, temps de contact d’au moins 8 h. Appliquer sur les zones prescrites. Chez le jeune enfant, la tête, le cou et les oreilles peuvent devoir être inclus selon la notice. Si lavage des mains pendant la pose, réappliquer sur les mains.\n**Ascabiol.** J0/J8, généralement deux couches à 15 min d’intervalle et pose 24 h chez l’adulte. Avant 2 ans, une seule couche, temps de pose adapté (12 h, voire 6 h chez le très jeune enfant selon le RCP et le médecin). Vérifier grossesse et âge. La diapo 37 cite aussi Spregal à titre de repère du support. Vérifier sa disponibilité et son statut avant tout conseil.\n**Ivermectine.** 200 µg/kg selon ordonnance à partir de 15 kg, à jeun 2 h avant et après. Le CM note qu’une 2e prise à J21 n’est pas systématique. Suivre la stratégie prescrite, l’Assurance Maladie indique une deuxième prise 7 jours après la première pour la gale commune. Traiter le linge et la literie le même jour selon les consignes (cours, lavage ≥60 °C ou sac fermé 4 jours si non lavable, une semaine dans les consignes de l’Assurance Maladie). Le retour en collectivité dépend des consignes médicales. Le cours indique 48 h, l’Assurance Maladie indique trois jours pour l’enfant en collectivité en cas de gale commune.",
      "dermaGale"
    ]
  ],
  "Tiques": [
    [
      "cm-has",
      "Piqûre simple, érythème migrant et traitement médical",
      "==Réaction locale précoce qui régresse en quelques jours : surveillance. Plaque qui s’étend quelques jours à quelques semaines plus tard : faire examiner rapidement.== L’érythème migrant n’a pas toujours un centre clair. Demander date et lieu, durée d’attachement présumée, retrait, croissance de la plaque, autres lésions et signes généraux (fièvre, céphalées, arthralgies, déficit neurologique). Penser aussi à l’encéphalite à tiques selon région et exposition. Retirer au tire-tique, sans produit préalable, désinfecter, dater et surveiller un mois. Pas d’antibiothérapie préventive après une piqûre isolée selon la HAS.\n**Diapo 40.** Amoxicilline 3–4 g/j en 3 prises chez l’adulte, 50 mg/kg/j en 3 prises chez l’enfant, 14 jours. Doxycycline 200 mg/j en 2 prises adulte ou 4 mg/kg/j (max. 200 mg/j, enfant de plus de 8 ans dans la diapo), 14–21 jours. Azithromycine 500 mg/j 7 jours dans le cours. **HAS 2025, en pratique sur ordonnance.** Doxycycline 10 jours si isolé, 14 jours si multiple, 200 mg/j adulte ou 4 mg/kg/j avec plafond 200 mg/j, choix et galénique à vérifier en pédiatrie. Alternative amoxicilline 50 mg/kg/j max. 4 g/j, 3 prises pendant 14 jours. Si moins de 20 kg, privilégier la suspension d’amoxicilline. Vérifier le référentiel pour les alternatives et situations particulières.",
      "dermaLyme"
    ]
  ],
  "Onychomycoses": [
    [
      "cas-ongle",
      "Au comptoir · localiser, compter et vérifier le terrain",
      "Demander depuis quand, le nombre d’ongles, si la base est atteinte, douleur, inflammation, plaie, diabète et troubles sensitifs/vasculaires. L’épaississement et l’effritement distal peuvent évoquer une onychomycose, à distinguer d’un traumatisme, d’un psoriasis ou d’une autre atteinte. **Dans le cas d’entraînement, l’atteinte de la base et la neuropathie diabétique justifient toutes deux l’orientation.** Sécher les pieds et éviter de limer profondément en attendant. Les deux vernis illustrés servent à comparer les gestes pour une atteinte limitée qui peut être traitée."
    ]
  ],
  "Mycoses cutanées": [
    [
      "formes",
      "Choisir selon la localisation et le produit",
      "Pied d’athlète, peau blanchâtre macérée entre les orteils, prurit ou fissures. Grand pli et peau glabre, regarder forme, bordure, humidité et extension. Teigne du cuir chevelu : avis médical pour confirmer et traiter, un topique seul ne suffit pas. Pityriasis versicolor, dyschromie avec fines squames, avis pour traitement adapté. Le cours cite kétoconazole local dans différentes présentations, avec exemple de monodose moussante à rincer après 5 min. Vérifier la notice selon indication.\n**Lamisilate Monodose 1 %.** Chez l’adulte, une application unique sur les deux pieds, y compris si un seul semble atteint. Nettoyer/sécher, étaler selon la notice, ne pas masser, attendre le séchage et ne pas laver pendant 24 h. Les crèmes, solutions et poudres ont leurs propres durées. Éviter un dermocorticoïde seul sur une suspicion de mycose.",
      "dermaLamisilate"
    ]
  ],
  "Mycoses génitales": [
    [
      "differentiels",
      "Vulve, vagin et diagnostics différentiels",
      "La vulvite touche l’extérieur, la vaginite l’intérieur. Candidose évoquée devant prurit, irritation et pertes blanchâtres, parfois dysurie externe. Antibiotiques, grossesse et diabète augmentent le risque. Pertes verdâtres, mousseuses, malodorantes, fièvre, douleurs pelviennes ou risque d’IST nécessitent une évaluation. Le CM cite métronidazole ou clindamycine pour vaginose, et métronidazole ou secnidazole pour trichomonose selon indication médicale. Le partenaire n’a pas à être traité systématiquement pour une candidose asymptomatique.\nVérifier dose, forme (ovule, capsule, comprimé vaginal, crème) et intervalle de répétition sur la notice. Plusieurs présentations fragilisent certains préservatifs. Suivre les consignes de la spécialité pour le matériau, les rapports et les protections menstruelles.",
      "dermaVaginal"
    ]
  ],
  "Impétigo": [
    [
      "tableau-info",
      "Formes graves · tableau indiqué « info » en diapo 57",
      "Retenir l’orientation, l’hygiène et la distinction entre la mupirocine locale des formes limitées sur prescription (2–3 fois/j 5 j) et l’antibiothérapie orale des formes graves. Pour consulter la diapo, exemples de formes graves sur 7 jours : adulte pristinamycine 1 g 3 fois/j ou céfalexine 2–4 g/j, enfant amoxicilline–acide clavulanique 80 mg/kg/j (sur l’amoxicilline) ou céfadroxil 100 mg/kg/j. Le tableau cite la josamycine en alternative pédiatrique. Pour la pratique, vérifier la recommandation actualisée, les prélèvements et la disponibilité. Le ronéo classe ce tableau des formes graves à titre informatif.",
      "impetigo"
    ]
  ],
  "Érysipèle / DHBNN": [
    [
      "tableau",
      "Cas particuliers du tableau de la diapo 59",
      "Adulte, amoxicilline 50 mg/kg/j en 3 prises, max. 6 g/j, 7 jours dans le cours. Enfant, amoxicilline–acide clavulanique 80 mg/kg/j en amoxicilline en 3 prises, max. 3 g/j, 7 jours. Si allergie chez l’enfant, le tableau cite clindamycine 40 mg/kg/j en 3 prises au-delà de 6 ans, ou cotrimoxazole (30 mg/kg/j de sulfaméthoxazole) chez le plus jeune. Après morsure adulte, amoxicilline–acide clavulanique (50 mg/kg/j sur l’amoxicilline, plafonds 6 g d’amoxicilline et 375 mg de clavulanate/j dans le tableau) et avis spécialisé si allergie. Exposition professionnelle avec suspicion d’érysipéloïde, amoxicilline sur prescription. Le tableau cite une prophylaxie des récidives par benzathine-benzylpénicilline ou pénicilline V, alternative azithromycine, sous suivi spécialisé. **Pour le comptoir, évaluer la vitesse d’extension, la douleur disproportionnée et l’état général pour orienter sans délai.**",
      "dermaBacterien"
    ]
  ],
  "Furoncle": [
    [
      "formes",
      "Isolé, compliqué ou récidivant",
      "Isolé, nettoyage à l’eau et au savon et protection. Absence d’amélioration, avis pour évaluer un drainage. Si abcès, lésion du visage, lésions multiples, fièvre ou terrain fragile, adresser. Le CM cite clindamycine 1,8 g/j en 3 prises (jusqu’à 2,4 g/j si >100 kg) ou pristinamycine 1 g 3 fois/j pendant 5 jours dans les formes compliquées de l’adulte, sur ordonnance. La fusidique locale ou la mupirocine ne remplacent pas cette évaluation.",
      "dermaBacterien"
    ]
  ],
  "Panaris péri-unguéal": [
    [
      "risque",
      "Distinguer début inflammatoire et abcès",
      "Traumatisme, morsure d’ongle ou ongle incarné, demander délai, douleur pulsatile, pus, fièvre, diabète, immunodépression et vaccination antitétanique. Le cours propose eau-savon, séchage, pansement sec, bains d’eau chaude non brûlante 15 min 4 fois/j au stade précoce. Ne pas inciser au comptoir. Avis rapide si abcès, aggravation, terrain fragile ou absence d’amélioration à J3. La diapo 63 donne comme exemple sur prescription la cloxacilline 50 mg/kg/j en 3 prises, max. 4 g/j, 7 jours chez les sujets à risque. Vérifier la stratégie actuelle avec le prescripteur."
    ]
  ],
  "Acné": [
    [
      "graduation",
      "Grades du cours, traitement et contrôle de délivrance",
      "L’échelle de la diapo 67 va du grade 1 (très léger) au grade 5 (très sévère). Grades 1–2, topiques peroxyde de benzoyle et/ou rétinoïde selon présentation. Grade 3, association de topiques ou cycline orale avec topiques, selon étendue. Grade 4, cycline et topiques, isotrétinoïne à discuter rapidement si cicatrices ou récidive. Grade 5, isotrétinoïne orale d’emblée chez le spécialiste. Réévaluation généralement à 3 mois, entretien local possible (adapalène avec ou sans peroxyde de benzoyle).\n**Au comptoir.** Curaspot gel à rincer, 1–2 fois/j (peau sensible, 1 fois/j), laisser de 1 à 5 minutes puis rincer et sécher. Éviter yeux/muqueuses, prévoir irritation et décoloration du linge. La diapo distingue Cutacnyl selon dosage, trétinoïne (Effederm, Ketrel, Retacnyl), adapalène (Differine), clindamycine locale et associations (Zanea, Encallik, Erylik, Epiduo 0,1/2,5 et 0,3/2,5), selon prescription et disponibilité. Distinguer une association fixe d’un produit à l’érythromycine seule (Eryfluid, Erythrogel).\n**Oral.** Cyclines avec assez d’eau, éviter le coucher immédiat et espacer les sels minéraux conformément à la notice. Éviter association cyclines + isotrétinoïne (HTIC). La diapo donne pour l’isotrétinoïne un repère initial autour de 0,5 mg/kg/j, avec doses inférieures dans certaines situations. Contrôler prescription initiale spécialisée et programme de prévention de grossesse, délai de délivrance de 7 jours pour les patientes concernées, surveillance de l’humeur, du bilan hépatique et des lipides. Conseiller hydratant, baume à lèvres et photoprotection.",
      "dermaCuraspot"
    ]
  ],
  "Rosacée": [
    [
      "difference",
      "Différencier rosacée et acné",
      "Les bouffées vasomotrices, télangiectasies et rougeur centrofaciale dominent. Les papulopustules peuvent ressembler à l’acné, dont les comédons sont un indice. Demander gêne ou irritation oculaire et orienter si nécessaire. Les expositions au chaud/froid, alcool et plats épicés peuvent déclencher des poussées. Le cours cite Mirvaso (brimonidine) pour l’érythème et Soolantra (ivermectine) pour les formes inflammatoires avec moins de recul. Vérifier indication et forme avant de comparer au métronidazole ou à l’acide azélaïque."
    ]
  ],
  "Psoriasis": [
    [
      "info-enstilar",
      "Ce que le ronéo demande pour la délivrance",
      "La diapo 75 donne Enstilar comme exemple à titre informatif. Le protocole détaillé est à vérifier à la délivrance. Plusieurs flacons peuvent être justifiés par la surface et la quantité prescrite. Exemples spécialisés de la diapo 76, acitrétine (Soriatane), méthotrexate, ciclosporine, aprémilast (Otezla), adalimumab et biosimilaires, risankizumab, étanercept et photothérapie UVB. Vérifier le cadre de prescription, la dose et le dispositif selon le produit."
    ]
  ],
  "Dermatite séborrhéique": [
    [
      "zones",
      "Adapter à la zone et distinguer attaque et entretien",
      "Localisations grasses du visage (sourcils, ailes du nez), cuir chevelu, parfois thorax et autres zones pileuses. Poussées favorisées par le stress. Chez le nourrisson, croûtes de lait. Les exemples de shampooing ou mousse concernent le cuir chevelu, les crèmes le visage ou le thorax selon le produit. Réévaluer signe atypique, lésions étendues, surinfection ou échec. Les durées d’attaque et d’entretien citées sont celles du support, à vérifier selon le RCP ou la notice du produit."
    ]
  ],
  "Hyperhidrose": [
    [
      "questions",
      "Évaluer la transpiration et choisir la zone",
      "Palmaire, plantaire, axillaire ou faciale. Hyperactivité sympathique selon le cours. Demander si c’est ancien, bilatéral ou localisé, si cela arrive la nuit, les traitements récents et le retentissement. Pour un antitranspirant aux sels d’aluminium, choisir une formule selon la zone. Appliquer sur peau saine et sèche selon sa notice, éviter après rasage ou sur peau irritée."
    ]
  ],
  "Gelures": [
    [
      "stades",
      "Identifier les stades et les signes d’alerte",
      "Exposition prolongée au gel, surtout extrémités et visage. Première phase, peau blanche, engourdissement et picotements. Ensuite rougeur, œdème, bulles parfois hémorragiques et crevasses, avec risque de nécrose si sévère. Protéger du froid et réchauffer sans frottement ni chaleur directe. Si risque de regel, faire évaluer avant de réchauffer activement."
    ]
  ],
  "Tatouages et piercings": [
    [
      "suivi",
      "Soins selon la localisation et signes d’infection",
      "Au tatouage, respecter le pansement conseillé, éviter produits alcoolisés et surveiller une rougeur croissante, un écoulement purulent, une douleur croissante ou de la fièvre. Après cicatrisation d’un piercing, conserver une hygiène douce, éviter les traumatismes et le retrait prolongé du bijou. Pendant la cicatrisation, adapter boissons, aliments et hygiène buccale, éviter piscine et frottements. En cas d’infection suspectée demander rapidement un avis, notamment au cartilage ou si fièvre."
    ]
  ],
  "Cors, durillons, hyperkératose": [
    [
      "reperage",
      "Reconnaître le mécanisme et choisir une protection",
      "Le cor est localisé sur l’orteil, l’œil-de-perdrix entre deux orteils, le durillon sur la plante ou sur la paume. L’hallux valgus est une déformation du gros orteil dont les frottements peuvent être soulagés par une protection adaptée. Dans la diapo 88, Epitact illustre coussinet plantaire, digitube et protection hallux valgus. Choisir selon la zone de pression, la chaussure et la taille. En cas de diabète ou pied à risque, faire évaluer avant kératolyse ou limage."
    ]
  ],
  "Kératose actinique": [
    [
      "consignes",
      "Identifier une lésion et préparer la délivrance",
      "Plaque rugueuse, rouge ou croûteuse d’une zone exposée au soleil. Orientation dermatologique systématique. L’imiquimod et le fluorouracile sont des traitements sur ordonnance, leurs schémas sont différents. Le cours demande de vérifier le protocole à chaque délivrance et d’expliquer réaction locale et photoprotection (exemples Sunsimed KA et AK Secure DM Protect). Réaction très intense ou signes généraux, contacter le prescripteur."
    ]
  ],
  "Chenilles processionnaires": [
    [
      "eviction",
      "Reconnaître l’exposition et orienter",
      "Poils urticants transportés par le vent, même sans contact direct avec la chenille. Peau douloureuse et prurigineuse, papules ou œdème. Éloigner la personne, enlever les vêtements exposés et se rincer sans frotter. Atteinte oculaire ou douleur visuelle, avis urgent. Gêne respiratoire, gonflement de la gorge ou malaise, appeler le 15/112. Le cours cite les anti-H1 et les dermocorticoïdes pour les symptômes cutanés selon avis.",
      "dermaChenilles"
    ]
  ],
  "Urticaire": [
    [
      "triage",
      "Papules fugaces ou angio-œdème",
      "Papules surélevées prurigineuses, migratrices. Demander début, durée d’une lésion, déclencheur (pression, friction, froid, chaleur, soleil, aliments, contact latex/plante/animal), médicaments et signes généraux. Un œdème isolé sans plaques sous IEC ou autre médicament cité par le CM évoque notamment le mécanisme bradykinique. Une atteinte de la langue ou de la gorge est urgente, même sans urticaire.\nAntihistaminique en conseil seulement si tableau simple et spécialité adaptée. Vérifier âge, fonction rénale, dose et somnolence de la cétirizine. La limite d’âge et le schéma diffèrent entre spécialités et entre indications."
    ]
  ],
  "Eczéma de contact / dermatite atopique": [
    [
      "comparer",
      "Contact ou atopie, les questions qui aident",
      "Contact, hypersensibilité retardée (24–48 h dans le cours), demander bijou, adhésif, cosmétique, médicament local, peinture ou exposition professionnelle et correspondance de la zone. L’éruption peut passer de l’érythème aux vésicules, suintement puis desquamation. Atopie, sécheresse et altération de la barrière favorisent inflammation puis grattage. Évolue par poussées, parfois associée à rhinite, asthme ou allergie alimentaire. Chez le nourrisson, les joues sont souvent atteintes. Plus tard, regarder plis, cou et visage.\nSoins quotidiens sur peau sèche non suintante, choisir le galénique selon sécheresse et acceptabilité (lait, émulsion, crème, baume, cérat). Suivre l’ordonnance pour traiter la poussée. Douleur, fièvre, vésicules groupées ou extension rapide justifient un examen urgent, en particulier si possible herpès sur eczéma."
    ]
  ],
  "Alopécies": [
    [
      "types",
      "Chute diffuse, androgénétique ou par plaques",
      "Effluvium anagène, notamment après chimiothérapie, ou télogène après accouchement, fièvre ou traitement. Alopécie androgénétique, évolution progressive et terrain familial possible. Pelade, plaques glabres bien limitées. Chute soudaine, prurit, squames ou lésions, plaques, moins de 18 ans, avis médical.\n**Minoxidil.** 1 mL matin et soir sur cuir chevelu sec pour la présentation étudiée. La diapo indique 7 pressions mais la notice d’Alopexy 50 mg/mL indique 6 pulvérisations = 1 mL pour sa pompe. Contrôler appareil de mesure et concentration. Le 50 mg/mL est indiqué chez l’homme pour cette spécialité. Antécédents cardiaques, demander un avis médical avant usage. Prévenir irritation, vertiges ou palpitations et respecter le lavage des mains. **Ne pas appliquer sur un cuir chevelu lésé.**\n**Autres repères du cours.** Shampooing Dercos à l’aminexil, lotion Klorane citée dans le cours, compléments selon leur notice (bénéfice incertain). Fincrezo local, vérifier le nombre de pulvérisations prescrit et le risque de transfert. Finastéride oral 1 mg sur prescription avec attestation annuelle d’information partagée. Expliquer effets indésirables sexuels et troubles de l’humeur, signaler rapidement ces symptômes.",
      "dermaMinoxidil"
    ]
  ],
  "Lucite estivale bénigne": [
    [
      "signes",
      "Repérer la distribution et prévenir la récidive",
      "Après les premières expositions, UVA, papules ou vésicules très prurigineuses au décolleté, épaules, bras ou pieds, visage moins souvent. Demander produits ou médicaments photosensibilisants, délai et épisodes antérieurs. Réduire l’exposition solaire, vêtements couvrants et produit à bonne protection UVA. Vérifier le diagnostic si lésions inhabituelles, réaction importante ou persistance."
    ]
  ],
  "Protection solaire": [
    [
      "indices",
      "Indice UV, phototype et quantité",
      "Diapos 110–115. UV 1–2 bas, 3–5 modérés, 6–7 élevés, 8–10 très élevés, 11+ extrêmes. Se protéger dès UV 3. Ombre, vêtements, lunettes et chapeau, notamment aux heures les plus exposées (repère CM, 12–16 h en métropole, 11–15 h dans les DROM). Protéger particulièrement le jeune enfant. Les UV ont des effets aigus (érythème, coup de chaleur associé à l’exposition) et cumulatifs (photovieillissement, kératoses, carcinomes, mélanome). Apprendre ABCDE et faire examiner une lésion qui évolue.\nLe ronéo indique de ne pas apprendre par cœur le tableau des phototypes. Retenir que le SPF dépend de la sensibilité et de l’exposition. Pour peau très sensible ou UV intenses, viser haute à très haute protection, souvent SPF 50+. Chercher le logo UVA. Quantité testée 2 mg/cm². Réappliquer toutes les 2 h et après baignade ou essuyage. Les exemples de filtres minéraux sont oxyde de zinc et dioxyde de titane, les filtres organiques peuvent être combinés. Adapter la forme, la résistance à l’eau, le parfum et l’alcool à l’usage et au terrain. Les produits après-soleil hydratent."
    ]
  ],
  "Dermocorticoïdes": [
    [
      "repere-classes",
      "Activité et galénique · tableau à consulter",
      "La numérotation des classes varie selon les référentiels. Le ronéo précise que le détail de la classification du tableau n’est pas demandé à l’examen. Repères de la diapo 120, très forte clobétasol (Clarelux, Clobex, Dermoval) ou Diprolène, forte Betneval, Betesil, Diprosone, Efficort, Epitopic 0,05 %, Flixovate, Locatop, Locoïd, Nérisone, modérée Epitopic 0,02 %, Locapred, Tridésonit, faible hydrocortisone (Cortapaisyl, Cortisédermyl, Dermofénac). Vérifier spécialité et galénique. Les différences d’excipient expliquent que Diprosone et Diprolène, ou Locapred et Locatop, n’aient pas la même activité malgré une DCI commune.\nPuissance et forme selon site, âge et épaisseur. Paupières, visage, plis, peau d’enfant : zones à risque qui nécessitent un choix adapté par le prescripteur. Pommade pour plaques sèches, crème pour zones moins sèches ou plis selon prescription, lotion/gel pour zones pileuses, shampooing pour cuir chevelu, emplâtre pour certaines plaques résistantes. Éviter les véhicules alcoolisés sur peau suintante. Les schémas des diapos 124–125 illustrent des prescriptions possibles, à adapter à la dermatose."
    ],
    [
      "unite-phalangette",
      "Unité phalangette et quantité réelle",
      "C’est un trait de crème sur la dernière phalange de l’index adulte, environ 0,5 g pour deux surfaces de paume. Exemple, quatre surfaces de paume nécessitent environ deux unités, soit 1 g par application. À une application/j pendant 10 jours, environ 10 g. Le nombre de tubes dépend de la surface et de la durée. Pour consulter le tableau de la diapo 123, un membre supérieur entier main comprise représente 1 unité à 3–6 mois, 1,5 à 1–2 ans, 2 à 3–5 ans, 2,5 à 6–10 ans, 4 à 12 ans et chez l’adulte.\nLes dermocorticoïdes agissent sur les récepteurs intracellulaires, modulent la transcription et réduisent les médiateurs inflammatoires. L’effet réservoir de la couche cornée explique la fréquence souvent quotidienne. Traitement selon l’ordonnance, sur les zones atteintes. Expliquer le risque d’atrophie en cas d’usage prolongé ou sur zones fragiles et éviter l’application sur une infection non traitée."
    ]
  ]
};
  const sourcesDermatologie = {
  "dermaActivir": [
    "RCP · Valaciclovir, schéma oral de l’herpès labial",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/64914777/extrait"
  ],
  "dermaVaricelle": [
    "Assurance Maladie · Varicelle, soins et consultation",
    "https://www.ameli.fr/assure/sante/themes/varicelle/que-faire-cas-faut-consulter"
  ],
  "dermaZona": [
    "Assurance Maladie · Traitement et prévention du zona",
    "https://www.ameli.fr/assure/sante/themes/zona/consultation-traitement-zona"
  ],
  "dermaPoux": [
    "Assurance Maladie · Traitement des poux",
    "https://www.ameli.fr/assure/sante/themes/poux/bons-reflexes"
  ],
  "dermaGale": [
    "Assurance Maladie · Traitement de la gale",
    "https://www.ameli.fr/assure/sante/themes/gale/traitement-mesures-prendre"
  ],
  "dermaLyme": [
    "HAS · Antibiothérapie de la borréliose de Lyme, 2025",
    "https://www.has-sante.fr/upload/docs/application/pdf/2025-02/fiche_pratique_-_antibiotherapie_recommandee_dans_la_borreliose_de_lyme.pdf"
  ],
  "dermaLamisilate": [
    "RCP · Lamisilate Monodose 1 %",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/67758027/extrait"
  ],
  "dermaVaginal": [
    "RCP · Mycohydralin 500 mg comprimé vaginal",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/68001621/extrait"
  ],
  "dermaBacterien": [
    "HAS · Antibiothérapies des infections courantes",
    "https://www.has-sante.fr/jcms/p_3537539/fr/choix-et-durees-d-antibiotherapie-preconisees-dans-les-infections-bacteriennes-courantes-synthese"
  ],
  "dermaCuraspot": [
    "RCP · Curaspot gel à rincer",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/64401746/extrait"
  ],
  "dermaChenilles": [
    "Anses · Chenilles processionnaires",
    "https://www.anses.fr/fr/content/les-chenilles-processionnaires-des-chenilles-urticantes-ne-pas-toucher-ni-approcher"
  ],
  "dermaMinoxidil": [
    "RCP · Alopexy 50 mg/mL",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/69301899/extrait"
  ],
  "dermaFina": [
    "Ordre des pharmaciens · Attestation finastéride 1 mg",
    "https://www.ordre.pharmacien.fr/les-communications/focus-sur/les-actualites/finasteride-1-mg-l-attestation-d-information-partagee-necessaire-pour-toute-dispensation"
  ],
  "dermaTopiscab": [
    "RCP · Topiscab",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/61712553/extrait"
  ],
  "dermaAscabiol": [
    "RCP · Ascabiol",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/69516026/extrait"
  ]
};
  const produitsDermatologie = {
    "Herpès labial": ["activir"],
    "Poux": ["pouxit"],
    "Onychomycoses": ["loceryl", "myconail"]
  };
  Object.assign(D.SRC, {
    dermatoCM4: {label:"Ronéo de dermatologie · CM4, 22/09/2026", url:"https://drive.google.com/file/d/1EnswrGPkAJUgNCDti38BteVUtzrbGFf2/view"},
    dermatoCM5: {label:"Ronéo de dermatologie · CM5, 22/09/2026", url:"https://drive.google.com/file/d/13XrU6ODmYg--VVHRyTSyCHAdpraJBF0I/view"},
    dermatoED23: {label:"Ronéo de l’ED 1, partie 2 · Cas 23", url:"https://drive.google.com/file/d/1wMmg7TMtuQZsSF5oR-b7qFNbBjdrDeVq/view"}
  });
  Object.assign(FICHES_COURS.find(f => f.id === "dermato"), {
    source:"Thomas Petit · Diaporama Dermatologie PH6 (129 diapos), ronéos CM4–CM5 et ED 1, cas 23",
    exam:"**Pour l’oral** · décrire la lésion et son évolution, rechercher le terrain à risque, annoncer l’orientation et expliquer le geste ou le produit. Dans l’ED 1, cas 23, préciser qui est infesté, l’asthme, la lotion choisie, la pose, le peigne et le linge. Pour l’ongle, vérifier l’atteinte de la base et la neuropathie avant de parler de vernis.",
    informative:"D’après les supports, les noms et doses de l’antibiothérapie orale de l’impétigo grave, le protocole détaillé d’Enstilar, le tableau des phototypes et la numérotation des classes de dermocorticoïdes sont des repères à consulter. Pour Enstilar et les traitements spécialisés, retrouver le protocole à chaque délivrance.",
    references:["dermatoCM4","dermatoCM5","dermatoED23"],
    status:"Fiche détaillée"
  });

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
      ${encartProduits(produitsDermatologie[nom], nom === "Onychomycoses" ? "Comparer les vernis sur une atteinte limitée" : "Produit illustré dans le cas")}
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
        "==Toute fièvre pendant le séjour ou dans les 3 mois qui suivent un retour de zone impaludée impose une évaluation médicale urgente.== Donner l’itinéraire, les dates et le nom du traitement préventif. Un traitement bien suivi n’écarte pas le paludisme. Consulter également au-delà de ce délai en signalant l’exposition.",
        "Le logigramme de la diapo 44 rappelle d’évoquer selon les expositions paludisme, dengue, chikungunya, bilharziose, anguillulose, Zika ou fièvre hémorragique. Rechercher rash, pétéchies, arthralgies, signes digestifs, saignement et troubles neurologiques. Ne pas attendre une fièvre périodique. Appeler le 15/112 si confusion, malaise sévère, convulsions, détresse respiratoire ou hémorragie importante. Exemple de la fiche : retour du Cameroun il y a 10 jours, fièvre à 39 °C, céphalées, vomissements et prophylaxie arrêtée au retour. Un collègue grippé ou un test de grippe positif ne changent pas la priorité. Aider à obtenir l’évaluation le jour même et appeler le 15/112 si signe de gravité.",
        "hcsp"
      ],
      [
        "Avant de partir · reformuler et prévoir le recours aux soins",
        "Dire à voix haute qui voyage, dans quelle zone, à quelle saison, pour combien de temps et avec quels traitements. Demander poids de l’enfant, grossesse, maladies chroniques, allergies, vaccins et traitements déjà essayés.",
        "Reconnaître ce qui peut être conseillé tout de suite (protection physique, eau sûre, trousse) et ce qui exige une consultation rapide (prophylaxie, programme vaccinal, maladie chronique ou terrain particulier). Vérifier les escales, l’accès aux soins, l’assurance, les médicaments en cabine et le plan de recours sur place.",
        "voyCM"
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
        "Diapo 6 : si pertes estimées <5 %, une cuillère à café toutes les 2–3 min la 1re heure, puis espacer selon tolérance, objectif 50 mL/kg sur 4 h. Compenser 10 mL/kg par selle liquide et 5 mL/kg par vomissement. À 5–8 % de déshydratation : évaluation clinique, repère du cours 50–100 mL/kg sur 4 h, en fractionnant. Continuer l’allaitement, reprendre les apports habituels selon tolérance et surveiller urines, boissons et poids. Exemple de calcul du cours : si le professionnel estime les pertes à moins de 5 % chez un enfant de 12 kg, 50 mL/kg = 600 mL sur 4 h, fractionnés. Une selle liquide correspond au repère de 120 mL supplémentaires. Sur le terrain, l’âge, l’examen et la tolérance guident la conduite. Une incapacité à boire ou une altération de la vigilance impose d’orienter.",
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
        "**Smecta et Smectalia contiennent de la diosmectite**, avec des notices différentes. La diapo cite Smecta et un repère de conseil >15 ans. **Smectalia 3 g** : en diarrhée aiguë, patient de plus de 15 ans, 1 sachet puis 1 après chaque nouvelle selle non moulée, maximum 6/j et 3 jours au RCP. Le CM demande une réévaluation à 48 h. Le HCSP relève une efficacité non démontrée dans la diarrhée du voyageur.",
        "Délayer Smectalia juste avant la prise. Espacer les prises orales de plus de 2 h si possible et surveiller la constipation. La notice de Smecta 3 g Fraise contient une indication de diarrhée aiguë à partir de 2 ans avec un autre schéma, en complément du SRO. Repères du RCP de cette forme : enfant ≥2 ans, 4 sachets/j pendant 3 jours puis 2/j pendant 4 jours. Le CM explique la précaution liée aux traces de plomb. Vérifier la spécialité, le terrain et l’indication avant le conseil.",
        "smectalia"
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
      ],
      [
        "Trek éloigné · préparer une réponse en trois étapes",
        "**Préparer** l’eau sûre, les sachets de SRO, un récipient gradué, un thermomètre et un moyen d’appeler de l’aide. **Si selles liquides**, boire souvent par petites quantités, reprendre les apports selon tolérance et surveiller les urines. **Si signe de gravité**, organiser le recours au lieu d’attendre 48 h.",
        "Chez un adulte non enceinte et sans facteur de risque, le traitement symptomatique se discute après vérification. Expliquer concrètement les plafonds de la boîte choisie et la règle d’arrêt si fièvre, sang, vomissements qui empêchent de boire, distension, dégradation ou absence d’amélioration. Anticiper le trajet vers un centre de soins pour un itinéraire isolé.",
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
        "Peler les fruits, cuire viande/œufs/poisson/crustacés. Règle du CM : « Pelez, faites cuire, faites bouillir ou n'en mangez pas ». Prévoir également eau sûre pour glaçons, brossage des dents et reconstitution du SRO. Vérifier l’intégrité du bouchon de l’eau embouteillée."
      ],
      [
        "Eau potable · AQUATABS®",
        "**Aquatabs 1 L, comprimé effervescent de 3,5 mg** : 1 comprimé dans 1 L d’eau claire et 30 min de contact, selon cette boîte. Montrer le dosage sur l’emballage avant de partir.",
        "Utiliser eau embouteillée sûre ou eau bouillie si possible. Clarifier l’eau trouble par filtration/décantation avant traitement selon l’étiquette. La chloration n’élimine pas la pollution chimique et sa fiabilité varie selon le micro-organisme. Préparer l’eau avant de reconstituer le SRO. Ne jamais avaler le comprimé.",
        "aquatabs"
      ],
      [
        "Conservation de l'eau · MICROPUR CLASSIC®",
        "**Micropur Classic MC 1T** : argent, 1 comprimé pour 1 L d’eau potable claire, contact 2 h et conservation jusqu’à 6 mois selon les conditions du fabricant.",
        "Le Classic est surtout utilisé pour conserver une eau déjà potable. Le CM distingue les produits chlorés, les produits à l’argent et ceux qui combinent les deux. Lire le nom complet et la notice avant d’utiliser une boîte.",
        "micropur"
      ]
    ]
  ],
  [
    "Répulsifs et protection antivectorielle",
    [
      [
        "Choix du répulsif",
        "Le CM retient âge, grossesse, antécédents, destination et vecteur. DEET : odeur, irritation, altération des plastiques/textiles. IR3535 et icaridine : autres actifs cités.",
        "La diapo 13 donne 30 % de DEET comme repère contre l’anophèle et le ronéo évoque 50 % en zone à risque. ==Choisir une formulation autorisée compatible avec l’âge, la grossesse et le vecteur, selon son étiquette.== Chez le nourrisson, privilégier vêtements couvrants et moustiquaire. Les anciennes concentrations des diapos 10–11 ne s’appliquent pas uniformément. En zone impaludée, le choix dépend aussi de l’efficacité déclarée vis-à-vis des moustiques ciblés. Le HCSP distingue une substance active et l’étiquette du produit formulé. Une durée annoncée en zone tempérée ne s’étend pas automatiquement à une indication en zone tropicale.",
        "hcsp"
      ],
      [
        "Mode d'application",
        "==Appliquer d’abord la crème solaire, puis le répulsif.== Sur les zones découvertes, sans contact avec yeux, plaies ni muqueuses. Pour le visage, appliquer avec les mains. Chez l’enfant, application par l’adulte, en évitant les mains.",
        "Respecter la fréquence, la durée et les conditions de renouvellement de la notice, notamment après baignade. Le CM donne 4–8 h comme ordre de grandeur. Allaitement : éviter le sein et se laver les mains avant la tétée. Pour Insect Écran Zones Infestées 50 %, le fabricant précise 20 min après le solaire, renouvellement à 8 h si nécessaire contre les moustiques, maximum 2 applications/j et âge à partir de 24 mois. Vérifier le flacon exact, les contre-indications, notamment l’épilepsie et les antécédents de convulsions, et les consignes pour l’enfant.",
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
      ],
      [
        "Sénégal avec un enfant de 4 ans · déroulé du cas",
        "La famille séjourne trois semaines en zone rurale et part dans douze jours. Relever le poids de l’enfant et le carnet de toute la famille, l’itinéraire et les antécédents. Organiser sans attendre un avis en médecine des voyages pour vérifier prophylaxie et vaccins.",
        "Conseiller tout de suite vêtements légers couvrants, moustiquaire bien bordée et répulsif compatible avec l’âge et la notice, posé par un adulte en évitant les mains. La prévention couvre aussi les piqûres diurnes. Vérifier les exigences du Sénégal et des pays de transit. Le HCSP a élargi la recommandation typhoïde au Sénégal en octobre 2026. Ce séjour de trois semaines en hébergement familial justifie d’en discuter en consultation. Fièvre en voyage ou au retour : avis urgent.",
        "senegal"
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
        "**Malarone 250/100 mg** : 1 comprimé/j pour l’adulte et selon la notice de la forme à partir de 40 kg. **Malarone enfant 62,5/25 mg**, repères HCSP en prophylaxie : 11–<21 kg, 1/j ; 21–<31 kg, 2/j ; 31–40 kg, 3/j. À exactement 40 kg, vérifier le schéma et la présentation prescrits. Les fortes doses pendant trois jours relèvent du traitement curatif.",
        "==Commencer la veille de l’entrée en zone à risque (le RCP autorise aussi le jour même), poursuivre 7 jours après en être sorti.== À heure fixe, avec repas ou lait. Répéter la prise si vomissement dans l’heure. Inhibition de la chaîne respiratoire du parasite par l’atovaquone, potentialisée par le proguanil. Troubles digestifs, céphalées ; prophylaxie contre-indiquée si ClCr <30 mL/min. Vérifier INR sous AVK ; rifampicine/rifabutine et métoclopramide peuvent réduire l’exposition. Poser la question du poids actuel de l’enfant avant de choisir la boîte.",
        "malarone"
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
        "doxypalu"
      ],
      [
        "Repère d’examen et terrains particuliers",
        "==Atovaquone/proguanil : 7 jours. Méfloquine : 3 semaines. Doxycycline : 4 semaines.== Le délai court à partir de la sortie de zone à risque.",
        "La diapo 16 nuance la limite de poids mentionnée dans le texte et le ronéo. Atovaquone/proguanil 5–7 kg : équivalent à ½ comprimé pédiatrique/j, 8–<11 kg : ¾/j, hors AMM et sous avis spécialisé. Méfloquine <15 kg : hors AMM, prise en charge spécialisée. Grossesse, allaitement, enfant de faible poids ou itinéraire complexe : consultation de médecine des voyages. La chloroquine n’est plus recommandée. Mnémotechnique du CM : les trois syllabes de mé-flo-quine donnent 3 semaines, et D est la quatrième lettre pour doxycycline, 4 semaines.",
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
        "CM2 : reconnaître les vaccins vivants (ROR, rotavirus, BCG, fièvre jaune, varicelle) et les distinguer des vaccins inactivés. Le type de vaccin conditionne grossesse, immunodépression et coadministrations. Le rappel dTcaP de grossesse est un repère du calendrier, distinct des vaccinations motivées par le voyage. Le ronéo distingue les vaccins motivés par le voyage et les rappels du calendrier. Le pharmacien formé peut prescrire et administrer des vaccins du calendrier dès 11 ans dans les conditions réglementaires. Pour les vaccins spécifiques au voyage, orienter selon l’indication, l’âge, l’exposition et les lieux habilités.",
        "vaccination"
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
        "**Vaccin inactivé IM dès 2 mois** si exposition pertinente en Asie/Pacifique occidental. J0/J28 : 0,25 mL de 2 mois à moins de 3 ans puis 0,5 mL dès 3 ans.",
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
        "typhoide"
      ],
      [
        "Autres vaccins",
        "Rage : RABIPUR ou vaccin rabique Pasteur selon le risque et l’accès aux soins. ==Après exposition, lavage immédiat prolongé et évaluation antirabique urgente, même si vacciné.==",
        "Polio : vérifier le calendrier et les exigences des pays où le virus circule. Grippe : selon calendrier et exposition professionnelle. BCG : enfant exposé en zone à forte incidence. SPIROLEPT au cas par cas. DUKORAL/VAXCHORA : situations ciblées dont certaines missions auprès de malades. La vaccination choléra n’est pas systématique pour les voyageurs. La diapo 23 cite aussi les spécialités grippales : vérifier celles de la saison. Pour la polio, le cours donne un repère de séjour >4 semaines en zone de circulation et le HCSP précise les pays et les exigences selon le voyage.",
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
        "Ronéo : hexavalents du nourrisson (Infanrix Hexa, Hexyon, Vaxelis), rappel vers 6 ans à valence pédiatrique, rappel vers 11–13 ans à doses réduites d’antigènes diphtérie/coqueluche (Boostrixtetra, Repevax). Vérifier calendrier et RCP si remplacement ou rupture. Le CM2 utilise le tableau des équivalences en cas de rupture et met l’accent sur les valences D/d et C/c. Vérifier aussi les recommandations en vigueur pour méningocoques ACWY et B, HPV et coqueluche de grossesse. Le calendrier complet est un support de préparation au semestre suivant.",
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
        "**NAUTAMINE (diphénhydramine)** 30 min avant : 2–6 ans ½ comprimé écrasé (max. 4 demi-comprimés/j) ; 6–12 ans 1 (max. 4/j) ; >12 ans 1–1½ (max. 6/j). Intervalle d’au moins 6 h. Vérifier la forme et demander s’il y a grossesse ou allaitement. Rechercher un risque de glaucome par fermeture de l’angle, de rétention urinaire ou une prise de sédatifs, comme pour MERCALM. Effets possibles : somnolence, sécheresse buccale, constipation, rétention et parfois agitation paradoxale. Pour Nausicalm sirop, le plafond adulte de 8 cuillères à soupe/24 h figure en rubrique « nausées/vomissements », distincte de la prise avant le départ. Toujours lire l’indication et la ligne de la notice.",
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
        "==Écrire un plan en heures locales en respectant l’intervalle du médicament.== En contraception vérifier le délai d’oubli de la spécialité. Pour insuline, AVK, antiépileptiques et autres traitements à horaire critique, préparer un plan individuel incluant le retour. Le CM illustre un décalage de 2 h/j et distingue vols vers l’ouest et l’est. Avant d’appliquer cet exemple, traduire les heures en heure locale et calculer l’intervalle entre deux prises avec le retard maximal toléré. Pour une pilule progestative à fenêtre étroite, préparer une consigne individuelle avant le départ.",
        ""
      ],
      [
        "Prévenir la TVP",
        "Le CM signale un risque accru dès **4 h de vol** ; si facteur de risque, compression classe 2 discutée, efficacité antithrombotique peu établie selon support.",
        "HBPM/fondaparinux mentionnés hors AMM dans ce contexte : décision médicale, jamais en automédication. Bouger les jambes et se lever régulièrement."
      ],
      [
        "Exemple d’oral · enfant de 8 ans malade en car",
        "Préparer un repas léger, regarder l’horizon, éviter écrans et lecture, choisir une place moins exposée aux mouvements. Demander ce qui a été essayé, les traitements, les antécédents et l’organisateur qui pourra suivre la consigne.",
        "Si une option médicamenteuse est appropriée, Nausicalm sirop chez l’enfant de 8 ans : 5 à 10 mL une demi-heure avant le départ, pipette 5 mL, maximum 50 mL/24 h selon notice. Nautamine et Mercalm ont d’autres formes et plafonds. Expliquer le risque de somnolence y compris avec Mercalm. Si la vigilance doit être préservée, privilégier les mesures non médicamenteuses.",
        "nausicalm"
      ]
    ]
  ],
  [
    "Chaleur, médicaments et trousse",
    [
      [
        "Épuisement et coup de chaleur",
        "Épuisement : céphalées, nausées, vertiges, crampes, hypotension, tachycardie, dyspnée. **Coup de chaleur : hyperthermie brutale + troubles neurologiques = urgence vitale.**",
        "Le coup de chaleur peut apparaître en **1–6 h** selon CM ; appeler les secours, mise au frais et refroidissement sans attendre. L’épuisement peut s’installer sur plusieurs jours. Le coup de chaleur peut survenir rapidement et avec une peau qui peut rester humide pendant un effort. Ne pas attendre la température mesurée si confusion, convulsion ou malaise sévère."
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
        "Pour chaîne du froid et médicaments thermosensibles, suivre strictement les conditions de conservation propres à la spécialité. Pour l’insuline, vérifier les températures de la présentation entamée et de la réserve. Prévenir aussi le gel au contact d’un accumulateur froid."
      ],
      [
        "Trousse à pharmacie",
        "SRO, thermomètre, antiseptique, sérum physiologique, pansements, tire-tique, pastilles de potabilisation si besoin, traitements habituels et ordonnances.",
        "Le CM cite paracétamol, cétirizine, lopéramide et dompéridone. Vérifier les indications et le terrain. Dompéridone : prescription ciblée, attention au QT, aux médicaments qui l’allongent et aux inhibiteurs puissants du CYP3A4. Garder les emballages d’origine, une réserve et les conditions de conservation de la spécialité. Voir les fiches produits illustrées plus bas pour le matériel à apporter et les exemples du cours. Adapter selon le trajet, les ressources et le terrain.",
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
  "voyCM": [
    "Thomas Petit · Ronéo CM2 du 18/09/2026",
    "https://drive.google.com/file/d/16ot4W-VoyF88WFOw-FUQWY4q_cfuk3YS/view"
  ],
  "smectalia": [
    "Base publique · Smectalia 3 g, RCP",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/63732750/extrait"
  ],
  "aquatabs": [
    "Aquatabs 1 L · mode d’emploi",
    "https://sovedisaquatabs.com/aquatabs/9-aquatabs-1l.html"
  ],
  "micropur": [
    "Katadyn · Notice Micropur Classic comprimés",
    "https://www.katadyngroup.com/Downloads/katadyn/factsheets/micropur/50101_50201_Micropur%20Classic_tablets_fr.pdf"
  ],
  "senegal": [
    "France Diplomatie · Sénégal, santé et voyage",
    "https://www.diplomatie.gouv.fr/fr/information-par-pays/senegal/conseils-aux-voyageurs-sante"
  ],
  "malarone": [
    "Base publique · Malarone 250 mg/100 mg, RCP",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/61638010/extrait"
  ],
  "doxypalu": [
    "Base publique · Doxypalu 100 mg, RCP",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/63307856/extrait"
  ],
  "vaccination": [
    "Légifrance · Compétences vaccinales, article 3",
    "https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000050746224"
  ],
  "typhoide": [
    "HCSP · Actualisation typhoïde, Sénégal (octobre 2026)",
    "https://www.hcsp.fr/explore.cgi/avisrapportsdomaine?clefr=1557"
  ],
  "nausicalm": [
    "Base publique · Nausicalm sirop, RCP",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/63137902/extrait"
  ],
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
      0
    ],
    [
      "",
      "Quand passer la main ?",
      1
    ],
    [
      "Xylène · CERULYSE",
      "Administration",
      2
    ],
    [
      "A-Cérumen · unidoses",
      "Administration",
      3
    ],
    [
      "Docusate · DOCULYSE",
      "Administration et suivi",
      4
    ]
  ],
  "Otite moyenne aiguë purulente : posologie à retenir": [
    [
      "",
      "Avant toute délivrance",
      0
    ],
    [
      "Amoxicilline / cefpodoxime",
      "Posologie du cours",
      1
    ],
    [
      "Amoxicilline + acide clavulanique",
      "Quand y penser ?",
      2
    ],
    [
      "",
      "Recommandations de la HAS",
      3
    ],
    [
      "",
      "Repère d’examen",
      4
    ],
    [
      "",
      "Douleur et surveillance",
      5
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
            "==À savoir pour l’oral · Un seul signe de gravité suffit à orienter.== Demander d’emblée la baisse d’acuité visuelle (BAV, comparer un œil à la fois), la vraie douleur, la photophobie, la plaie ou le traumatisme, le corps étranger ou la projection, le cercle périkératique, le voile noir ou les éclairs et les vésicules en bouquet sur la paupière. Demander systématiquement le port de lentilles.",
            "Préciser le côté, le début et l’évolution, les sécrétions, les antécédents (chirurgie, diabète, immunodépression), un traitement local déjà essayé et le port nocturne ou la baignade avec lentilles. Si œil rouge douloureux sous lentilles, les retirer, les garder avec l’étui et adresser en urgence. Si la gêne simple disparaît totalement après retrait et lavage, surveiller. Toute persistance justifie un examen.",
            "**Arbre de la diapo 7.** Œil douloureux avec baisse visuelle → penser uvéite, kératite si photophobie, fermeture de l’angle si mydriase et terrain hypermétrope. Douleur avec rougeur violacée et vision conservée → évoquer sclérite ou épisclérite, faire examiner. Rougeur localisée sans douleur ni baisse visuelle → évoquer une hémorragie sous-conjonctivale. Rougeur diffuse avec chémosis (œdème conjonctival) et sécrétions → évoquer une conjonctivite après le tri.",
            "**Consigne de l’ED 1.** À l’oral, annoncer l’orientation dès le signe de gravité, puis compléter les questions utiles pour expliquer la décision et transmettre le contexte. Dans une urgence réelle, recueillir ces informations sans retarder les premiers gestes ni l’orientation."
          ]
        ],
        [
          "Zona ophtalmique et kératite",
          [
            "**Zona ophtalmique.** Atteinte de la branche ophtalmique du trijumeau. Brûlure ou hypersensibilité unilatérale du front ou du cuir chevelu, vésicules, gêne ou douleur oculaire, parfois fatigue. ==Orientation ophtalmologique urgente.==",
            "**Kératite.** Inflammation de la cornée. Cercle périkératique, douleur, photophobie, baisse d’acuité, parfois sensation de corps étranger, sécrétions ou blépharospasme. Étiologies bactérienne, virale, fongique, parasitaire, traumatique ou auto-immune. Lentilles et projection font changer la conduite. Éviter les corticoïdes ou anesthésiques locaux en automédication.",
            "**Ophtalmie des neiges · diapo 22.** UV en montagne ou lampe à bronzer sans protection. Le cours décrit, pour la forme typique retenue à l’officine, repos dans la pénombre, paracétamol si adapté, collyre anti-irritation ou produit vitaminé cité (A ou B12), lunettes enveloppantes les jours suivants et arrêt des lentilles 5 jours selon le cours. Cicatrisation attendue en 24–36 h, évolution généralement favorable en 48 h. Sans amélioration en 12–24 h, consulter.",
            "**ED 1, cas 1.** Le professeur accepte l’orientation anticipée quand les signes de gravité sont présents. Ici, douleur, photophobie et baisse d’acuité justifient un examen urgent. Retenir la distinction entre la discussion de la diapo et la décision pour le patient du cas."
          ]
        ],
        [
          "Anatomie et blessures oculaires · diapos 3–4 et 8",
          [
            "**Anatomie.** Milieux transparents, cornée, humeur aqueuse, cristallin et humeur vitrée. Trois tuniques, sclérotique, uvée (iris, corps ciliaires, choroïde), rétine. Annexes, paupières, glande et voies lacrymales. La conjonctive recouvre la partie visible de la sclère et la face interne des paupières.",
            "**Contusion, plaie ou corps étranger fiché.** Ne pas frotter, presser, instiller ni retirer un objet fiché. Protéger l’œil sans pression et orienter en urgence. En cas de plaie, signaler le statut vaccinal antitétanique.",
            "**Projection chimique.** Rincer immédiatement et abondamment en maintenant les paupières ouvertes. Retirer les lentilles si possible sans retarder le lavage. Appeler les secours ou le centre antipoison selon la situation et transmettre nom du produit, quantité, heure et durée de contact. Ne pas neutraliser avec un autre produit."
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
            "**Myodésopsies.** Les fibres de collagène agrégées dans le vitré donnent l’impression de mouches volantes. Si anciennes, isolées et stables, expliquer et proposer un bilan si gêne. La vitrectomie concerne certains cas sévères chez le spécialiste.",
            "**Décollement rétinien.** Liquide sous la rétine, généralement d’un œil. ==Voile ou ombre périphérique, éclairs, pluie récente de corps flottants, baisse visuelle ou perte de champ → urgence rétinienne.==",
            "**DMLA.** La forme atrophique correspond à la perte progressive de l’épithélium pigmentaire, la forme exsudative à des néovaisseaux choroïdiens pouvant saigner. Repères du cours, environ 85 % de formes atrophiques et 15 % d’exsudatives. Baisse de vision de près ou de loin, scotome central, micropsies, moindre perception nocturne et des contrastes. Métamorphopsies ou baisse d’acuité récente → orientation urgente.",
            "**Traitements du cours.** IVT pour la forme néovasculaire, ranibizumab (Lucentis, Ranivisio, Byooziv, Rimmyrah), aflibercept (Eylea, protéine de fusion) et bévacizumab dans le cadre cité par le diaporama. Après IVT, douleur importante, rougeur croissante, photophobie, nouveaux corps flottants ou baisse d’acuité → contacter immédiatement l’ophtalmologiste.",
            "**Compléments cités.** Macula-Z, vitamines C et E, lutéine, zéaxanthine, zinc et cuivre. Le chiffre de 25 % à 5 ans est un repère de la diapo et dépend de la population et de la formulation étudiées. Le choix relève du suivi ophtalmologique."
          ]
        ],
        [
          "Cataracte et fond d’œil",
          [
            "**Cataracte.** Opacification du cristallin entraînant baisse visuelle progressive. Chirurgie avec implant. La cataracte secondaire est une opacification capsulaire après chirurgie. Vérifier la prescription des collyres périopératoires, les délais et la technique. Les corticoïdes au long cours sont une cause médicamenteuse possible.",
            "**Fond d’œil.** Explore notamment la rétine (DMLA, rétinopathie diabétique, myopie, HTA). Phényléphrine (Néosynéphrine), alpha-1-mimétique. Tropicamide (Mydriaticum), atropine, cyclopentolate (Skiacol) et homatropine (Isopto Homatropine, citée en diapo 18) sont des antimuscariniques. Tropicamide pour la mydriase diagnostique, atropine et cyclopentolate pour mydriase et cycloplégie. Attention au risque de fermeture de l’angle. Prévenir photophobie, gêne de près et prudence avec la conduite.",
            "**Diapo 20 · concentrations à identifier sur prescription.** Avant 1 an, atropine 0,3 %, tropicamide 0,5 %, phényléphrine 2,5 % sous surveillance médicale. De 1 à moins de 12 ans, atropine 0,3 ou 0,5 %, cyclopentolate 0,5 %, tropicamide 0,5 %, phényléphrine 2,5 % à usage limité. À partir de 12 ans, le tableau cite atropine 1 %, cyclopentolate 0,5 %, tropicamide 0,5 %, phényléphrine 5 ou 10 %. Vérifier l’âge, la spécialité et son RCP avant délivrance.",
            "==Pédiatrie · Respecter le nombre de gouttes et les intervalles prescrits, comprimer l’angle interne 1 à 2 minutes, essuyer la joue et surveiller 30 minutes.== Noter l’ouverture et respecter la conservation. Tachycardie, troubles neurologiques, convulsions ou respiration anormale après administration → aide médicale immédiate. En cas de surdosage, le support indique un rinçage tiède et un avis immédiat."
          ]
        ],
        [
          "Glaucome par fermeture de l’angle",
          [
            "Atteinte du nerf optique avec altération du champ visuel. L’excavation papillaire est un indice. Repère de PIO du cours, **9–21 mmHg**, une PIO normale n’exclut pas un glaucome. Formes primitives (ouvert, fermeture, congénital) et secondaires.",
            "==Œil rouge, douleur intense, flou ou baisse visuelle brutale, mydriase, parfois halos, nausées, vomissements → urgence.== L’iris empêche l’évacuation de l’humeur aqueuse au niveau de l’angle. Le cours cite obscurité, stress, médicaments anticholinergiques et sympathomimétiques comme déclencheurs chez les sujets prédisposés. Vérifier les contre-indications de chaque spécialité en fonction du type de glaucome."
          ]
        ],
        [
          "Glaucome à angle ouvert",
          [
            "Résorption trabéculaire diminuée. Longtemps asymptomatique, parfois 10 à 20 ans dans le cours, puis perte du champ périphérique. Le diaporama insiste sur le suivi et le dépistage dès 40 ans. Observer la pression, le champ et le nerf optique selon le suivi spécialisé. ==Traitement régulier, montrer l’instillation et vérifier les contre-indications même pour un collyre.== Le ronéo précise que le laser n’est pas abordé.",
            "**Choix du cours.** Analogue des prostaglandines ou bêtabloquant en première intention selon le terrain, possibilité d’association si l’objectif de PIO n’est pas atteint. Hiérarchie de baisse de PIO du support, prostaglandines, bêtabloquants non sélectifs, agonistes alpha, bêtabloquants sélectifs, puis inhibiteurs de l’anhydrase carbonique.",
            "**Augmenter l’évacuation.** Latanoprost (Xalatan), travoprost (Travatan), bimatoprost (Lumigan) et association nétarsudil–latanoprost (Roclanda). Le repère des analogues est 1 goutte le soir. Rougeur, irritation, cils plus longs, pigmentation de l’iris.",
            "**Diminuer la production.** Timolol (Timabak, Ophtim, Timoptol), lévobunolol (Betagan), cartéolol (Cartéol), bétaxolol (Betoptic). Le tableau distingue 1 goutte matin et soir et certaines formes à 1 prise par jour. Vérifier la présentation. Risque de bronchospasme et de bradycardie. Vérifier asthme, BPCO sévère, bradycardie, blocs, insuffisance cardiaque et traitements bradycardisants. Le cours mentionne Raynaud.",
            "**Autres classes.** Brinzolamide (Azopt) et dorzolamide (Trusopt), inhibiteurs de l’anhydrase carbonique (repère 2–3 fois/j selon produit et association), brûlure locale et goût amer. Brimonidine (Alphagan, repère 2 fois/j) et apraclonidine (Iopidine, repère 3 fois/j pour la forme concernée), agonistes alpha-2, somnolence, hypotension, vertiges et sécheresse. Vérifier le RCP pour la concentration, la durée et les interactions.",
            "**Associations fixes de la diapo 48.** Timolol avec brinzolamide (Azarga), dorzolamide (Cosopt), latanoprost (Xalacom), bimatoprost (Ganfort), brimonidine (Combigan). Brinzolamide avec brimonidine (Simbrinza). Heure fixe, vérifier flacon et conservation propre au conditionnement. Éviter l’automédication par collyres corticoïdes. Vérifier la notice pour le retrait et la remise des lentilles."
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
            "**Bactérienne.** Rougeur diffuse, gêne, pus, cils agglutinés, un œil puis parfois les deux. Germes du cours, staphylocoques, streptocoques, pneumocoque et Haemophilus. **Virale.** Sécrétions claires, contagiosité fréquente, adénovirus notamment. Un tableau douloureux, avec photophobie ou BAV doit faire chercher une atteinte cornéenne ou autre urgence.",
            "**Interrogatoire et délai.** Rechercher lentilles, chirurgie, diabète, immunodépression, corticoïde local, produit déjà utilisé et gêne sévère. Le cours fixe une réévaluation à 48–72 h en cas d’absence d’amélioration. Laver au sérum physiologique ou avec une solution ophtalmique de lavage (acide borique/borate selon la présentation), compresse de l’angle interne vers l’extérieur et une par œil. Le cours propose 4 lavages/j. Mains propres, linge individuel, éviter frottement, maquillage et lentilles.",
            "**Antiseptiques · écart entre cours et RCP.** Le CM cite 1 goutte 4 fois/j, 7 jours et maximum 14 jours pour Biocidan et Désomédine. Pour le Biocidan unidose 0,1 mg/0,4 mL, RCP de 1 goutte 3–4 fois/j, environ 7 jours, maximum 15 jours. Pour Désomédine 0,1 % collyre, RCP de 1 goutte 4–6 fois/j et maximum 8 jours. Vérifier indication, allergie et présentation. L’hygiène et les lavages restent essentiels, notamment dans les formes virales.",
            "**Irritative.** Larmoiement léger, sécheresse, fatigue, rougeur diffuse uni- ou bilatérale. Retirer le déclencheur, laver, proposer une suppléance si adaptée. Le CM cite Homeoptic. Prévention, lunettes adaptées (soleil ou piscine), pauses sur écran ou conduite, éviter fumée et limiter climatisation. Préférer sans conservateur pour les usages fréquents."
          ]
        ],
        [
          "Conjonctivite allergique",
          [
            "==Prurit bilatéral dominant, rougeur diffuse et larmoiement clair, rhinite possible.== Douleur, photophobie, baisse d’acuité ou persistance sous lentilles après retrait → examen. Chercher saison, déclencheur, rhinite, traitement déjà pris. Lavage et compresses fraîches. Rincer les cheveux le soir, éviter de sécher le linge dehors, aérer selon l’exposition pollinique, lavage nasal si rhinite.",
            "**Diapo 30 et ED 1, cas 6.** Distinguer gêne oculaire isolée (collyre) et rhinite associée (traitement nasal) ou symptômes plus diffus (anti-H1 oral selon terrain). Expliquer quel symptôme chaque produit vise et revoir à 5 jours au plus tard dans le scénario de l’ED. Une amélioration soutient l’hypothèse sans confirmer à elle seule une allergie.",
            "**Cromabak 20 mg/mL.** Cromoglicate de sodium, antidégranulant mastocytaire. Chez l’adulte 1 goutte dans chaque œil atteint 2 à 6 fois/j à intervalles réguliers. Chez l’enfant, avis médical selon le RCP. La diapo évoque 30 mois comme repère.",
            "**Allergiflash unidose 0,05 %.** Lévocabastine, anti-H1 local à partir de 6 ans. 1 goutte dans chaque œil 2 fois/j, si nécessaire 3–4 fois/j, maximum 5 jours sans avis médical. Le CM donne directement le repère de 4 administrations.",
            "**Naabak 19,6 mg/0,4 mL unidose.** Acide spaglumique, anti-allergique local. RCP de 2 à 6 instillations/j chez l’adulte et l’enfant. La diapo cite 6 instillations et propose un repère d’âge au-delà de 4 ans. Vérifier le conditionnement."
          ]
        ],
        [
          "Orgelet, chalazion, blépharite",
          [
            "**Orgelet.** Infection du follicule d’un cil, le plus souvent staphylococcique, au bord libre. Nodule d’abord inflammatoire sensible, puis possible point de pus. Guérison souvent en quelques jours, jusqu’à deux semaines dans le cours.",
            "**Chalazion.** Obstruction non infectieuse d’une glande de Meibomius, nodule plus profond, souvent peu douloureux, conjonctive palpébrale rouge et paupière gonflée. Le cours évoque une résorption en semaines à mois. Pour les deux, compresses tièdes 5–15 min, 5 fois/j selon le support. Massage doux après la chaleur pour le chalazion, ne pas percer. Le cours cite l’antiseptique local en option. Vérifier indication et notice.",
            "**Orientation.** Si absence d’amélioration au bout de 2 semaines, récidives, lésion atypique ou persistante surtout chez une personne âgée. Douleur importante, exophtalmie, diplopie, fièvre ou baisse d’acuité → urgence (penser cellulite orbitaire).",
            "**Blépharite.** Inflammation chronique des bords palpébraux et/ou dysfonction meibomienne, poussées et accalmies. Rougeur, brûlure, corps étranger et sécheresse. Facteurs, rosacée, allergie, maquillage, syndrome sec. Soins des bords palpébraux après chaleur, rinçage et larmes artificielles (Vismed, Thealose dans le cours). Si signes de gravité, surinfection ou gêne persistante, orienter."
          ]
        ],
        [
          "Hémorragie sous-conjonctivale, ectropion, entropion, dacryocystite",
          [
            "**HSC.** Nappe rouge unilatérale soudaine sans douleur, baisse visuelle ni sécrétion. Résorption spontanée en une dizaine de jours dans le cours. Demander choc, récidive, HTA, diabète, anticoagulant et autres saignements. Vérifier le besoin d’un contrôle d’INR sous AVK avec le professionnel. Ne pas arrêter un anticoagulant ou un antiagrégant prescrit de sa propre initiative. Si doute ou signe d’alerte, faire examiner.",
            "**Ectropion.** La paupière se retourne vers l’extérieur, exposant la conjonctive et la cornée, avec larmoiement, dessèchement et risque de kératite. **Entropion.** Bascule vers l’intérieur avec frottement des cils. Les deux justifient un avis ophtalmologique, une chirurgie est parfois nécessaire. Le CM cite la lubrification pour l’ectropion et un antiseptique transitoire selon le tableau.",
            "**Dacryocystite.** Infection du sac lacrymal avec tuméfaction rouge douloureuse à l’angle interne, parfois reflux purulent. Ne pas comprimer au comptoir. Faire consulter rapidement. Douleur profonde, fièvre ou baisse d’acuité → urgence. Le collyre d’appoint cité ne dispense pas de l’évaluation."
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
            "Picotements, prurit, sable, rougeur diffuse, fatigue et flou fluctuant. Rechercher vent, froid, climatisation, tabac, écrans, lentilles, anticholinergiques ou sympathomimétiques. Penser à Gougerot–Sjögren si sécheresse oculaire et buccale, parmi les causes de déficit lacrymal. Toute douleur, BAV inhabituelle, photophobie ou gêne persistante demande un examen.",
            "**Choix au comptoir.** Une viscosité plus forte prolonge le séjour sur l’œil et peut espacer les applications, avec flou temporaire possible. Adapter à la conduite et aux activités. Préférer sans conservateur si usage répété. Pauses sur écran avec clignement, humidifier l’air, limiter la climatisation et se protéger du vent et du soleil.",
            "**Diapos 50–51 · solutions fluides citées.** Chlorure de sodium (Larmabak, Larmes artificielles, Physiodose, Optone yeux irrités selon le support). Le tableau cite aussi mauve/camomille (Angiodrop) et acide borique/plantain (Sensivision). Vérifier l’usage précis du produit. Une solution de lavage s’emploie selon sa propre notice.",
            "**Viscosité intermédiaire ou forte.** Hypromellose (Artelac), carmellose (Celluvisc), povidone (Fluidabak, Dulcilarmes, Refresh, Nutrivisc cité en diapo 50). Carbomères (Aquarest, Gel-Larmes, Lacryvisc, Lacryfluid). Selon la spécialité, benzalkonium (Lacrinorm, Siccafluid et autres présentations du tableau), cétrimide (Lacrigel, certaines présentations de Lacrifluid, Civigel) ou cétrimide et triglycéride (Liposic). Vérifier le conservateur sur la présentation exacte.",
            "**Autres formulations du tableau.** Carmellose/glycérine/osmoprotecteurs (Optive), émulsion cationique (Cationorm), lécithine et vitamines A/E (Vyséo Tears Again), PEG/hydroxypropylguar (Systane). Hyaluronate (Hyabak, Hyaline, Hylocomod, Hylovis, Vismed, Aqualarm, Optone yeux secs). Le support distingue Vismed 0,18 % et gel 0,3 %. Exemples combinés avec vitamines (Navitae, Vitadrop). La diapo 52 cite Nutrilarm et Dioptec à titre d’exemples de compléments. Vérifier la notice avant conseil et évaluer une sécheresse persistante."
          ]
        ],
        [
          "Lentilles : manipulation et réflexes de sécurité",
          [
            "==Retirer les lentilles dès la gêne. Si douleur, photophobie ou BAV, orienter en urgence. Si gêne ou rougeur persistant malgré le retrait, faire examiner.== Les journalières sont à jeter après retrait, les autres s’entretiennent selon leur notice. Si suspicion d’infection, conserver lentilles et étui pour l’examen, puis demander quand reprendre le port. Éviter les collyres ou la pommade sur les lentilles pendant un épisode inflammatoire ou infectieux.",
            "**Types et dépôts.** Souples hydrophiles, journalières, renouvellement fréquent (2 semaines à 3 mois selon modèle), traditionnelles (12–24 mois dans le cours). Les rigides peuvent donner un inconfort initial et nécessitent une adaptation spécialisée. Respecter le rythme prévu et éviter le port nocturne hors prescription spécifique. Protéines, lipides et impuretés altèrent confort, vision et oxygénation. Les mains sont une source de contamination.",
            "**Multifonctions.** Souples (Biotrue) ou rigides (Boston Simplus), choix selon lentille. Nettoyage, déprotéinisation, rinçage et conservation suivant le produit. Mains propres et sèches à chaque retrait, solution fraîche et temps de trempage de la notice. Jeter la solution usagée. Éviter eau du robinet, salive ou remplissage par-dessus l’ancienne solution.",
            "**Peroxyde.** Désinfection des souples, sans conservateur, neutralisation complète dans l’étui avec son disque catalytique et le temps prévu. Le cours cite Total Care 1 comme exemple. Vérifier que le système choisi est bien un oxydant avec neutralisation. Pas de contact direct du peroxyde non neutralisé avec l’œil.",
            "**Déprotéinisation et sérum.** Ultrazyme/Unizyme cités pour usage hebdomadaire des lentilles à renouvellement long. Suivre la notice concernant la solution compatible. Les solutions salines (Softwear Saline Plus cité) peuvent rincer ou servir à l’étape de déprotéinisation selon notice, sans assurer la désinfection. Noter la date d’ouverture de la solution. Le cours propose de changer l’étui tous les 2 mois et de le rincer après usage avec une solution adaptée."
          ]
        ],
        [
          "Collyre, pommade et bain oculaire",
          [
            "==Collyre · Mains propres, tête inclinée, tirer la paupière inférieure et instiller dans le cul-de-sac sans toucher l’œil ni les cils. Fermer doucement et appuyer sur l’angle interne environ 1 min pour limiter le passage systémique.== Agiter si la notice le demande. Jeter l’unidose ou refermer. Noter ouverture et fin d’utilisation, conserver selon la notice et ne pas prêter le flacon.",
            "**Espacement · diapo 64.** 3–5 min entre deux gouttes d’un même collyre lorsque deux sont prescrites, 10–15 min entre deux collyres différents dans le cours. Vérifier la durée exigée par chaque notice. Gel et pommade en dernier. Les ammoniums quaternaires peuvent détériorer les lentilles souples. Certains collyres les colorent (rifamycine, vitamine B12, fluorescéine, épinéphrine).",
            "**Pommade.** Regarder vers le haut et déposer dans le cul-de-sac inférieur le petit ruban prévu (repère du cours, taille d’un grain de riz), sans contact avec l’embout. Fermer, essuyer l’excès, refermer. Flou transitoire possible.",
            "**Bain oculaire.** Solution prévue et œillère propre pour la personne. Remplir au tiers selon le cours, appliquer à l’œil tête penchée puis redresser lentement et mobiliser doucement la tête environ 30 secondes, jeter la solution.",
            "**Conditionnements.** ABAK, filtre pour préserver la stérilité sans conservateur. COMOD, pompe évitant le retour d’air, vérifier le geste si difficulté. Unidose à jeter selon notice. Limiter l’exposition prolongée aux conservateurs (film lipidique, irritation et allergie). Repères de suivi de la diapo 61, environ tous les 5 ans avant 40 ans, 2–3 ans après 40 ans et 1 an après 55 ans, à adapter aux risques, notamment le diabète."
          ]
        ],
        [
          "Grille d’Amsler · diapos 68–69",
          [
            "Utiliser la correction de lecture et un bon éclairage. Tenir à la distance habituelle de lecture. Cacher un œil, fixer le point central, répéter de l’autre côté. Lignes ondulées, manquantes, déformées ou tache apparue récemment → avis ophtalmologique urgent."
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
            "==Les trois thèmes prioritaires du ronéo sont le bouchon, l’otite externe et l’OMA.== Le cérumen tapisse et protège le conduit, migre vers l’extérieur. Quand il s’accumule, sensation de plénitude, bourdonnement et hypoacousie progressive, éventuellement après la douche. Localisation dans le conduit externe.",
            "Demander le début (brutal ou progressif), le côté, douleur, fièvre, écoulement, vertiges, coton-tige/corps étranger, plongeon, appareillage, antécédent de perforation, drains ou chirurgie. ==Pas de gouttes ni de lavage si tympan perforé ou doute sur l’intégrité. Surdité brutale → avis urgent.== Corps étranger, signes d’infection ou échec après 3–4 jours → examen.",
            "**Cérulyse · xylène.** Tiédir dans la main. Bouchon mou, quelques gouttes dix minutes avant lavage. Bouchon dur, RCP de 3 bains d’oreille/j durant les 3–4 jours avant extraction. La diapo donne le repère de 10 gouttes et 10 min pour un bouchon dur et note un repère d’âge au-delà de 30 mois. Confirmer l’intégrité du tympan avant usage.",
            "**A-Cérumen · tensioactifs.** Le cours donne 3–4 gouttes matin/soir puis rinçage. Pour les unidoses de 2 mL montrées dans la fiche, notice dès 6 mois, ½ unidose par oreille, massage, attendre environ une minute, laisser s’écouler et rincer selon la notice. Matin et soir 3–4 jours pour un bouchon. Adapter impérativement au format.",
            "**Doculyse · docusate.** Produit sans rinçage à partir de 6 mois. Pour bouchon, 1–2 pulvérisations, laisser agir 15 min puis essuyer (15–30 min dans le cours). Hygiène, nettoyer l’extérieur et sécher, éviter coton-tige et objets. Le CM cite Audispray et la poire pour certains usages. Demander un avis si doute et éviter un lavage sous pression."
          ]
        ],
        [
          "Otite externe",
          [
            "==Otalgie à la pression du tragus ou à la traction du pavillon, après baignade ou nettoyage du conduit → examen.== Conduit auditif externe inflammatoire, parfois prurit, otorrhée, gêne auditive si œdème ou douleur irradiant vers la mâchoire. Pseudomonas et staphylocoque cités. Différencier mycose, eczéma, psoriasis. Facteurs, humidité, nettoyage agressif, appareil ou écouteurs.",
            "**ED 1, cas 10.** Demander durée, baignades, douleur, audition, prurit, fièvre, écoulement, antécédents et traitements. Pas de gouttes sans examen. Paracétamol si adapté, garder l’oreille sèche, suspendre la natation. Douleur intense chez une personne diabétique ou immunodéprimée, fièvre ou extension autour de l’oreille → avis urgent.",
            "**Repère sur prescription.** Le support cite l’ofloxacine auriculaire, 1 unidose matin et soir pendant 7 jours. Le ronéo demande de reconnaître l’otite externe d’après le traitement présenté en cours. En pratique, vérifier la spécialité et son indication. Oflocet vise certaines otorrhées à tympan ouvert et son RCP indique l’absence d’étude dans l’otite externe. Ciloxan auriculaire 3 mg/mL est indiqué dans l’otite externe bactérienne à partir d’un an. Sur prescription, 4 gouttes matin et soir chez l’adulte ou 3 gouttes matin et soir chez l’enfant, 7 jours pour cette indication. Examiner le tympan pour choisir les gouttes, en particulier en cas de perforation.",
            "**Technique expliquée par le CM.** Tiédir le produit, oreille atteinte vers le haut, tirer doucement le pavillon, instiller la dose prescrite et attendre 3–5 min. Éviter de toucher le conduit avec l’embout. Pas de substitution d’un collyre par une préparation auriculaire ou inversement sans prescription adaptée.",
            "**Prévention après guérison.** Le cours évoque 7–10 jours de pause des sports aquatiques, protections de natation si tolérées et séchage doux de l’extérieur. Cérucalm et Audispray Dry figurent sur la diapo 81. Le cours mentionne des préparations acidifiantes à 2 % dans ce contexte. Éviter toute préparation maison ou produit asséchant sur oreille douloureuse, en cas d’écoulement, de drain ou de tympan incertain."
          ]
        ],
        [
          "Otite moyenne aiguë purulente : posologie à retenir",
          [
            "==À savoir par cœur selon le ronéo · âge, critères d’antibiothérapie, posologie au poids, plafond, prises et durée.== OMA, inflammation de l’oreille moyenne, fréquente chez l’enfant après une rhinopharyngite. Otalgie, fièvre, hypoacousie, parfois otorrhée. Pneumocoque, H. influenzae, S. pyogenes et Moraxella cités dans le cours. Mastoïdite et méningite rares. Otoscopie médicale systématique. Pas de goutte avant examen.",
            "**Schéma des diapos 85–86.** Avant 2 ans, amoxicilline 80–100 mg/kg/j en 2–3 prises, plafond 3 g/j, 10 jours. Après 2 ans avec symptômes modérés, réévaluation 48–72 h. Si très symptomatique, schéma amoxicilline pendant 5 jours, 10 jours si récidive ou perforation. Alternative si allergie et céphalosporine permise, cefpodoxime 8 mg/kg/j en 2 prises, plafond 400 mg/j, 10 jours avant 2 ans, 5 jours après 2 ans dans le cas standard.",
            "**Syndrome otite–conjonctivite.** Diapo, amoxicilline–acide clavulanique 80 mg/kg/j d’amoxicilline (max. 3 g/j), 2–3 prises, 10 j avant 2 ans ou si récidive/perforation, 5 j ensuite dans le cas standard. Le support évoque aussi céfuroxime adulte et cotrimoxazole si contre-indication aux bêta-lactamines. Voir la recommandation applicable selon l’âge et l’allergie pour la pratique.",
            "**HAS · contrôle de prescription pédiatrique.** Avant 3 mois, avis spécialisé. Entre 3 mois et 2 ans, 80 mg/kg/j d’amoxicilline en 2 prises, plafond 3 g/j, 10 j. Chez l’enfant plus grand très symptomatique, même dose 5 j, 10 j en cas d’otorrhée ou de récidive. Si symptômes modérés, surveillance et réévaluation à 48–72 h. En cas d’otite–conjonctivite, association avec l’acide clavulanique. Si allergie documentée à la pénicilline sans CI à une céphalosporine, cefpodoxime selon la fiche. Si CI aux bêta-lactamines, cotrimoxazole selon prescription (30 mg/kg/j de SMX + 6 mg/kg/j de TMP, max. 800/160 mg/j).",
            "**Calcul d’ordonnance · exemple fictif.** Enfant de 12 kg, amoxicilline à 80 mg/kg/j = 960 mg/j, soit 480 mg par prise en 2 prises. Si suspension étiquetée 500 mg/5 mL, 100 mg/mL, donc 4,8 mL par prise. Toujours vérifier la concentration du flacon après reconstitution et utiliser la mesure prévue. La dose en mg est le point commun entre deux présentations. Les graduations en kg et les dispositifs doseurs dépendent de la spécialité.",
            "**Douleur.** Paracétamol en première intention selon la HAS. Les AINS se discutent uniquement en seconde intention pour douleur persistante ou contre-indication au paracétamol, selon âge et terrain. Éviter si varicelle ou infection bactérienne sévère ou compliquée. Une fièvre seule ne motive pas un AINS. Si aggravation, douleur ou fièvre persistantes, ou tuméfaction rétro-auriculaire, recontacter rapidement le médecin."
          ]
        ],
        [
          "Autres otites, audition et protection",
          [
            "**Anatomie · diapo 71.** Oreille externe, pavillon et conduit. Oreille moyenne, tympan, caisse, osselets et trompe d’Eustache. Interne, vestibule, canaux semi-circulaires et cochlée. Le cours différencie otites externe, moyenne aiguë ou chronique, séromuqueuse, barotraumatique et interne.",
            "**Otite séromuqueuse.** Épanchement derrière le tympan sans infection aiguë. Hypoacousie, impression de claquement ou crépitement à la déglutition. Souvent résolutive, pas d’antibiotique systématique. Le CM conseille un avis spécialisé si elle persiste 6–12 semaines. Chez l’enfant, tenir compte du retentissement auditif et du langage.",
            "**Barotraumatisme.** Déséquilibre des pressions, notamment en descente en avion ou en plongée. Peut aller de la congestion à la perforation du tympan, avec atteinte de l’oreille interne si accident important ou répété. Demander aussi blast, gifle et traumatisme sonore. Baisse brutale, vertige marqué ou douleur importante → avis urgent.",
            "**Labyrinthite.** Atteinte de l’oreille interne, origine virale, bactérienne ou inflammatoire. Acouphènes, hypoacousie de perception, vertige ou déséquilibre. Penser aux médicaments ototoxiques, notamment aminosides et cisplatine dans le ronéo. Surdité brusque même indolore → évaluation urgente, sans essayer de produits pour bouchon.",
            "**Presbyacousie.** Baisse progressive des aigus et difficulté à comprendre dans le bruit, parfois acouphènes et isolement. Orienter pour bilan auditif. Le ronéo distingue les assistants d’écoute préréglés, après entretien, des aides auditives réglées par un audioprothésiste.",
            "**Acouphènes.** Rechercher bruit récent, médicaments, latéralité, caractère pulsatile, durée, surdité et retentissement. Début brutal avec perte auditive → urgent. Acouphène pulsatile ou unilatéral récent → bilan. Le cours cite TCC, générateurs de bruit et compléments (Cimizén Audition, Tone Audition en illustration), avec efficacité incertaine des compléments."
          ]
        ],
        [
          "Protections auditives · diapos 90–92",
          [
            "Réflexe stapédien, atténuation naturelle limitée. Distinguer bouchons prémoulés (silicone, caoutchouc), à façonner (mousse, cire), moulés sur mesure, ou reliés par une bande. Casques enveloppants, serre-tête ou coquilles sur casque. Ajustement, étanchéité et qualité de pose conditionnent l’atténuation réelle.",
            "Passif, barrière physique. Atténuation dépendante du niveau, filtre mécanique ou restitution électroacoustique. Actif, dispositif électronique qui contre une part du bruit par opposition de phase. Pour le travail, choisir une protection certifiée pour l’exposition attendue.",
            "**Choix · SNR et HML.** SNR, indice global en dB. Le cours donne 100 dB − 35 dB ≈ 65 dB comme illustration. H/M/L, atténuation par hautes, moyennes et basses fréquences (exemple 26/20/18 dB), à utiliser si le spectre du bruit est connu. Cible indicative du cours, 70–80 dB au poste, tout en gardant la perception des alertes utiles."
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
            "**Questions d’emblée** · Pour qui, âge, grossesse ou allaitement, depuis quand, combien de soirs, quel retentissement et qu’a déjà essayé la personne ? Distinguer difficulté à s’endormir, réveils nocturnes, réveil trop matinal et sommeil non réparateur. Demander fatigue, irritabilité, troubles de concentration, assoupissements et conduite.",
            "**Causes à rechercher** · Horaires et environnement (bruit, lumière, chaleur, écrans), stress, humeur, douleurs, crampes, jambes sans repos, nocturie, ronflements et pauses observées. Relever caféine, nicotine, alcool et traitements. Les diapos citent méthylphénidate, corticoïdes, hormones thyroïdiennes, antidépresseurs stimulants et bêtabloquants. Pour les cauchemars, penser aussi aux hypnotiques apparentés et aux bêtabloquants, y compris en collyre. Le débrief ajoute la toux sèche sous IEC comme cause possible de réveil.",
            "**Insomnie chronique** · L’insatisfaction s’accompagne d’un trouble du sommeil au moins 3 soirs par semaine pendant au moins 3 mois, avec retentissement diurne malgré des conditions adéquates. Orienter si durable, sévère, sans amélioration ou évocatrice d’une cause à explorer. Le conseil de première intention à l’officine vise les formes récentes, légères et peu invalidantes. Un retentissement important justifie un avis même si l’insomnie est récente."
          ]
        ],
        [
          "Hygiène, agenda et TCC",
          [
            "**Règles du cours** · Lever et coucher réguliers, dormir selon ses besoins, éviter les siestes de plus d’une heure ou après 16 h, chambre fraîche, sombre et calme. Éviter les écrans, les repas copieux et le sport intense avant le coucher. Limiter caféine, alcool et nicotine le soir. Couper les stimulants 4 à 6 h avant de dormir.",
            "**Contrôle du stimulus** · Se coucher quand la somnolence arrive. Réserver le lit au sommeil et à l’intimité. Si on reste éveillé environ 20 min, se lever, faire une activité calme hors du lit et revenir quand le sommeil revient. Garder la même heure de lever après une mauvaise nuit. La TCC travaille aussi les attentes et les comportements qui entretiennent l’insomnie.",
            "**Agenda sur au moins 3 semaines dans le cours** · Noter au réveil l’heure du coucher, l’endormissement, les réveils et le lever. Le soir, noter sieste, activité, excitants, traitement et somnolence. Couvrir jours de travail et jours libres si possible. L’agenda aide à préciser le profil, sans retarder un avis si un signe d’orientation est présent."
          ]
        ],
        [
          "Doxylamine · DONORMYL",
          [
            "**Donormyl 15 mg, comprimé pelliculé sécable** · Anti-H1 sédatif pour l’insomnie occasionnelle de l’adulte. RCP : ½ à 1 comprimé (7,5–15 mg) 15–30 min avant le coucher, en une prise. Le plafond de 30 mg figure au RCP. Privilégier la plus faible dose utile. **Durée : 2 à 5 jours selon le RCP.** La diapo 17 retient 5 jours. Le CM6 écrit 15 jours. À l’oral et en pratique, retenir le traitement bref et réévaluer si persistance.",
            "**Vérifier avant de proposer** · Antécédents personnels ou familiaux de glaucome aigu par fermeture de l’angle, trouble urétroprostatique avec risque de rétention, association à alcool ou autres sédatifs, cumul anticholinergique et suspicion d’apnée. Prudence en cas d’insuffisance rénale ou hépatique et chez la personne âgée. Vérifier la situation avant tout conseil pendant grossesse ou allaitement.",
            "**Effets à expliquer** · Somnolence résiduelle et risque pour la conduite, sécheresse buccale, constipation, trouble de l’accommodation, rétention urinaire, confusion et chutes. L’association à d’autres sédatifs (dont opioïdes, hypnotiques, anti-H1 sédatifs) ou atropiniques majore les risques. Réévaluer rapidement si aggravation."
          ]
        ],
        [
          "Mélatonine : distinguer les statuts",
          [
            "**Rôle** · La glande pinéale sécrète la mélatonine la nuit. Sa sécrétion indique à l’organisme le début et la durée de la nuit. Forme immédiate : repère d’endormissement. Forme prolongée : exposition plus étalée, selon indication et produit.",
            "**Médicaments sur ordonnance** · Circadin LP 2 mg pour l’insomnie primaire avec sommeil de mauvaise qualité à partir de 55 ans. Prendre 1 comprimé entier après le repas, 1 à 2 h avant le coucher, jusqu’à 13 semaines selon RCP. Slenyto LP 1 ou 5 mg : le cours retient l’insomnie pédiatrique dans le TSA. Le RCP européen inclut également certains troubles neurogénétiques (2 à 18 ans selon l’indication) et le TDAH de 6 à 17 ans si l’hygiène du sommeil est insuffisante. Posologies distinctes selon l’indication, sur prescription.",
            "**Compléments alimentaires** · Vérifier indication du fabricant, teneur et forme. Les allégations du cours sont ≥1 mg avant le coucher pour l’endormissement et ≥0,5 mg près du coucher pour le décalage horaire (jour d’arrivée puis quelques jours, surtout ouest vers est selon le cours). Choisir une durée courte et réévaluer si absence d’amélioration. Le plafond de 10 mg du support renvoie à certaines prescriptions pédiatriques, avec suivi.",
            "**Sécurité** · Somnolence, céphalées, vertiges, rêves inhabituels, troubles digestifs ou cutanés. L’Anses signale notamment grossesse, allaitement, mineurs, maladies inflammatoires ou auto-immunes, épilepsie, asthme, troubles de l’humeur, traitements concomitants et activités exigeant de la vigilance. Vérifier les interactions : fluvoxamine, fluoroquinolones comme ciprofloxacine et estrogènes (augmentation de l’exposition), rifampicine et carbamazépine (diminution), alcool et sédatifs. Les diapos citent aussi CYP2C19 et plusieurs interactions potentielles. Vérifier chaque produit et traitement dans le RCP ou une référence d’interactions. La démonstration clinique varie selon l’association."
          ]
        ],
        [
          "Hypnotiques et déprescription",
          [
            "**Reconnaître** · Benzodiazépines hypnotiques du support : estazolam, nitrazépam, loprazolam, lormétazépam, témazépam et midazolam selon le cadre d’utilisation. Zopiclone et zolpidem sont apparentés. Le cours propose de les reconnaître en distinguant demi-vie et métabolites actifs. Vérifier la spécialité et son indication.",
            "**Risques** · Somnolence, troubles de mémoire et de vigilance, chutes/fractures, accidents, tolérance et dépendance. Alcool et opioïdes majorent le risque de sédation et de dépression respiratoire. Zolpidem et zopiclone : durée maximale de 4 semaines, réduction comprise. Adapter au terrain et repérer les renouvellements trop longs.",
            "**Déprescription** · Demander la raison de la prise, l’ancienneté, la dose habituelle, les effets et l’envie de réduire. Discuter bénéfices et craintes, s’appuyer sur l’entretien motivationnel ou une brochure (EMPOWER), organiser une réduction progressive avec le prescripteur et un suivi. Une interruption brutale après un usage prolongé expose au rebond et au sevrage. Le cours cite BPM et intervention pharmaceutique pour transmettre et suivre le plan."
          ]
        ],
        [
          "Phytothérapie et autres produits de conseil",
          [
            "**Valériane** · Racine et rhizome. La diapo 13 privilégie les extraits aqueux ou hydroalcooliques de faible titre en théorie. Les autres préparations peuvent contenir des valépotriates, avec données de toxicité in vitro citées dans le cours. Vérifier le niveau de preuve et les interactions, notamment cumul de sédation. Hedrine et MSKCC figurent parmi les ressources du CM.",
            "**Plantes citées** · Aubépine, passiflore, mélisse, oranger, tilleul, verveine odorante. Euphytose (valériane, passiflore, aubépine, ballote) et Spasmine (valériane, aubépine) sont des médicaments traditionnels. Posologies distinctes pour le stress léger et le sommeil. Vérifier âge, terrain hépatique pour Euphytose, grossesse/allaitement et conduite.",
            "**Autres options discutées** · Sédatif PC et aromathérapie figurent dans le support avec un niveau de preuve limité. Si le patient demande une huile essentielle, vérifier espèce, présentation, voie, âge, asthme, épilepsie, grossesse et traitements. Présenter clairement l’incertitude d’efficacité et identifier d’abord une indication d’orientation."
          ]
        ],
        [
          "ED 1, cas 13 · insomnie récente chez une patiente traitée pour HTA",
          [
            "**Patiente de 35 ans** · Endormissement difficile et lever plus précoce toutes les nuits depuis deux semaines. Fatigue avec activités conservées, aucun essai, pas de grossesse. Contraception et deux antihypertenseurs dont elle ne connaît pas les noms. Demander aussi réveils, sommeil non réparateur, horaires et habitudes.",
            "**Débrief** · Commencer par vérifier les règles d’hygiène du sommeil. Si elles sont déjà majoritairement appliquées et que le trouble peu invalidant persiste, le groupe propose une mélatonine 1,9 mg à libération biphasique. Le professeur évoque aussi la doxylamine de courte durée et la phytothérapie après vérification du terrain. Le compte rendu ne précise pas de marque.",
            "**Conduite au comptoir** · Faire venir les boîtes ou vérifier la liste avec l’accord de la patiente avant de conseiller un produit. Rechercher une toux sèche nocturne sous IEC, un horaire gênant, un autre sédatif ou une interaction avec la contraception. Les exemples ci-dessous servent à expliquer une option après vérification, avec un point de suivi et des motifs de consultation."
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
            "**Interrogatoire** · Déclencheur, durée, fréquence, symptômes corporels (tension, irritabilité, troubles digestifs et du sommeil), conséquences au travail, dans les études et sur la vie sociale. Rechercher changements récents, perte de poids, deuil, consommation d’excitants et traitements psychotropes. Un événement aigu peut aussi être invalidant.",
            "**Orienter** · Chronicité, symptômes sévères ou invalidants, perte de poids, retentissement social, dépression, échec du premier conseil ou traitement psychotrope à réévaluer. Si idées suicidaires avec danger immédiat, demander une aide d’urgence. Évaluer les symptômes physiques aigus (douleur thoracique, dyspnée, malaise) avant de les attribuer à l’anxiété.",
            "**Stress ponctuel léger** · Proposer écoute, objectif pratique, respiration ou relaxation, activité adaptée, gestion du temps, pauses, expression des émotions, réduction des excitants et maintien d’un rythme de sommeil. Le cours cite une alimentation équilibrée avec légumineuses, sources de magnésium et poissons gras. La TCC aide à travailler les pensées et à établir des objectifs progressifs avec l’accord du patient."
          ]
        ],
        [
          "Magnésium et produits à preuve limitée",
          [
            "**Magnésium élément** · Le repère 200–400 mg/j du CM concerne les exemples du cours. Vérifier les mg de magnésium élément par unité et l’indication. Exemple : 6 à 8 comprimés de Magné B6 48 mg/5 mg = 288 à 384 mg de magnésium élément/j selon le schéma adulte du RCP en cas de carence. Évaluer les apports et les symptômes avant de proposer.",
            "**Bisglycinate** · Lire l’étiquette. Pourcentage = (mg de magnésium élément ÷ mg de bisglycinate) × 100. Exemple : 140 mg pour 1 000 mg donne 14 %. Le cours donne 13–16 % comme ordre de grandeur pour la forme pure et conseille de vérifier les mélanges. Le chiffre ne prédit pas à lui seul la tolérance ni le bénéfice clinique.",
            "**Interactions et tolérance** · Diarrhées et douleurs abdominales possibles. Vérifier l’insuffisance rénale sévère (clairance <30 mL/min pour Magné B6) et le cumul de vitamine B6. Les minéraux réduisent l’absorption de certains médicaments. Pour Magné B6, prendre ciprofloxacine ou lévofloxacine au moins 2 h avant ou 6 h après le magnésium. Vérifier le délai propre au produit pour les cyclines, le calcium et la lévothyroxine. Vérifier la lévodopa seule en raison de la pyridoxine.",
            "**Stress et plantes** · Euphytose et Spasmine répartissent les prises en journée selon le RCP. Le CM cite aussi rhodiole, ginseng et huiles essentielles. Évaluer qualité des preuves, interactions et tolérance au cas par cas."
          ]
        ],
        [
          "Anxiolytiques sur ordonnance",
          [
            "**Benzodiazépines anxiolytiques** · Clotiazépam, oxazépam, alprazolam, lorazépam, bromazépam, diazépam, clobazam, prazépam, nordazépam, loflazépate et chlordiazépoxide selon le tableau du cours et la situation de la spécialité. Repérer l’effet sédatif, la dépendance, les chutes et le risque respiratoire avec alcool ou opioïdes. Durée totale généralement limitée à 12 semaines pour les benzodiazépines anxiolytiques en France, réduction comprise.",
            "**Étifoxine (Stresam)** · Anxiolytique sur ordonnance distinct des benzodiazépines. Le CM insiste sur les réactions cutanées graves et les atteintes hépatiques. Vérifier les antécédents de réaction à l’étifoxine. Éruption étendue, atteinte des muqueuses ou signes d’hépatite nécessitent un arrêt et un avis médical rapide."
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
            "**Fatigue physiologique** · Après effort ou surmenage, réversible au repos. Le profil de conseil du cours est passager, variable d’un jour à l’autre, sans signe associé. **Asthénie** · Épuisement durable, parfois au repos, sans effort expliquant l’intensité, avec éventuels signes généraux.",
            "**Orienter** · Effet insuffisant du repos, fatigue constante ou persistante, pâleur, amaigrissement, fièvre, douleur, essoufflement, humeur dépressive ou retentissement marqué. Rechercher recours au médecin si apparaissent troubles de l’alimentation ou du sommeil, idées noires et signes de maladie. Les 6 mois du support sont un repère de chronicité, sans attendre ce délai devant un signe d’alerte.",
            "**Chercher la cause** · Sommeil, surmenage, infection, anémie, carence, substances, anxiété et traitements. Exemples des diapos : metformine et IPP (B12 à long terme), colestyramine et huiles minérales (absorption de vitamines), sulfasalazine, méthotrexate, triamtérène et cotrimoxazole (folates), isoniazide (B6). Utiliser ces pistes pour vérifier l’histoire et discuter d’un bilan, avec supplémentation ciblée si indiquée.",
            "**Conseils si fatigue passagère** · Régulariser le sommeil, prévoir les pauses et la récupération, maintenir une activité adaptée et des apports équilibrés. Définir avec le patient le moment de réévaluation et les signes qui font consulter."
          ]
        ],
        [
          "Vitamines, stimulants, adaptogènes : raisonnement d’examen",
          [
            "**Familles à reconnaître (diapos 41–44)** · Vitamines, oligoéléments, minéraux et acides aminés (exemples Berocca, Bion, Alvityl, Revitalose selon la présentation), stimulants (caféine, guarana, maté, sulbutiamine), plantes dites adaptogènes (ginseng, éleuthérocoque) et autres (spiruline, gelée royale). Le cours demande de raisonner par famille et de contrôler les précautions du produit.",
            "**Stimulants** · Vérifier anxiété, insomnie, palpitations, HTA, prises de caféine, fluoroquinolones et lithium. Avec le lithium, un arrêt brutal d’un apport habituel en caféine peut augmenter la lithémie. Guronsan contient caféine, vitamine C, glucuronamide et sodium. Vérifier la lithiase oxalocalcique, les autres apports et la situation clinique.",
            "**Plantes et compléments** · Pour le ginseng, vérifier notamment traitements du diabète et AVK, tension et sommeil. Pour guarana, vérifier cumuls de caféine, HTA et traitements en cours. Vérifier grossesse/allaitement et fonction rénale, notamment pour le magnésium. Expliquer la place d’appoint et les limites d’efficacité."
          ]
        ],
        [
          "Apnées du sommeil et jambes sans repos · diapo 45",
          [
            "**Suspicion d’apnées** · Ronflement, pauses respiratoires observées, sommeil non réparateur, somnolence diurne ou au volant. Les apnées obstructives perturbent le sommeil et sont associées à des risques cardiovasculaires. Orienter rapidement pour évaluation et conseiller de ne pas conduire si somnolent. Éviter le conseil d’un sédatif dans ce tableau.",
            "**Jambes sans repos (Willis-Ekbom)** · Besoin impérieux de bouger les jambes avec sensations désagréables, déclenché par le repos, soulagé par le mouvement et surtout le soir ou la nuit. Rechercher un retentissement sur l’endormissement. Orienter pour identification des causes, dont carence martiale ou effet médicamenteux."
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
            "**Évaluer** · Sécuriser le lieu, protéger d’une chute, vérifier si la personne répond puis si elle respire normalement. Demander l’âge, l’heure de début, le contexte, un épisode antérieur, les traitements, les allergies et les maladies connues. Repérer gêne respiratoire, douleur thoracique, déficit neurologique, convulsion, signes de choc ou trouble de conscience. Alerter en parallèle des premiers gestes. Les constantes disponibles aident à transmettre.",
            "**Appeler le 15 ou le 112** · Donner l’adresse et l’accès, son numéro, l’âge, les signes et leur évolution, l’heure de début ou du dernier état normal, les traitements et les gestes déjà réalisés. Utiliser le haut-parleur si possible, suivre le guidage et rester auprès de la personne. Le cours cite comme signes de gravité une fréquence respiratoire >30/min et un pouls <40 ou >130/min chez l’adulte. Interpréter avec l’état clinique.",
            "**Gestes selon la respiration** · Victime inconsciente qui respire normalement : position latérale de sécurité et surveillance selon les secours. Respiration absente ou anormale, notamment gasps : commencer la réanimation selon le guidage et faire apporter un défibrillateur. Chez l’adulte, repère de 100–120 compressions/min, profondeur 5–6 cm, avec relâchement entre compressions. Si la vigilance ou la déglutition est altérée, rien par la bouche."
          ]
        ],
        [
          "Trousse et traçabilité",
          [
            "**Trousse de vaccination en officine (diapo 4)** · Le support cite les stylos d’adrénaline adultes/enfants, un bronchodilatateur avec son dispositif d’administration, un anti-H1 tel que cétirizine ou loratadine et un corticoïde oral. En anaphylaxie, enseigner le geste d’adrénaline IM et l’appel. Les traitements complémentaires viennent après la prise en charge vitale.",
            "**Organisation** · Emplacement connu, accessible, inventaire et péremptions contrôlés. Montrer les dispositifs propres à la trousse et faire répéter le geste avec un dispositif de démonstration. Après prise en charge : tracer identité et coordonnées utiles, heure, symptômes, paramètres, gestes, produit, dose, appel et orientation en respectant la confidentialité. Le CM7 rattache cette traçabilité à la démarche qualité."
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
            "**Décider si la plaie relève de l’officine** · Une plaie superficielle atteint l’épiderme et parfois le derme. Vérifier cause et heure, profondeur, étendue, écart des berges, saignement, sensibilité/mobilité, corps étranger, site et statut tétanique. Orienter si plaie béante, profonde, souillée, infectée, avec corps étranger incrusté, au cou, près de l’œil, au thorax ou à l’abdomen. Diabète, immunodépression et fragilité abaissent le seuil d’orientation.",
            "**Soins d’une petite plaie propre** · Se laver les mains, irriguer à l’eau potable ou au sérum physiologique, laver au savon doux puis rincer, sécher en tamponnant et protéger. La diapo 12 rappelle que le bénéfice d’un antiseptique systématique sur une plaie propre récente n’est pas montré. Si un antiseptique est indiqué, vérifier la formulation pour peau lésée et les restrictions de la notice. Éviter les mélanges, protéger yeux/oreilles/muqueuses et vérifier les allergies. Les diapos citent aussi hexamidine, cétrimide, eau oxygénée et éosine comme repères de reconnaissance.",
            "**Pansements et bandelettes** · Choisir selon la plaie : sec, stérile ou non adhérent, hémostatique selon saignement, pansement liquide uniquement si la présentation convient. Bandelettes sur une plaie superficielle, nette, propre et sèche, aux bords facilement rapprochables. Les poser perpendiculairement sans forte traction, puis suivre la notice pour le retrait. Une plaie nécessitant une suture est orientée.",
            "**Tétanos et cicatrice** · Vérifier dates et doses, orienter si vaccination non à jour ou inconnue. Selon le type de plaie et le statut, le professionnel décide du rappel et, pour une plaie majeure à risque, des immunoglobulines. Une fois la peau fermée, discuter hydratation et photoprotection. Reconnaître cicatrices hypopigmentées, hypertrophiques (dans les limites de la plaie), chéloïdes (débordent), atrophiques (creuses) et étirées. Le cours cite vaseline, Ialuset, Cicalfate et Cicaplast selon les indications et la zone."
          ]
        ],
        [
          "Hémorragie, morsure animale, doigt sectionné",
          [
            "**Hémorragie** · Compression directe avec un linge propre si absence de corps étranger fiché, appeler les secours selon gravité et surveiller. Éviter le coton sur une plaie. Si corps étranger fiché, le laisser en place et suivre le 15/112.",
            "**Morsure ou griffure** · Laver abondamment à l’eau et au savon, rincer, protéger et vérifier tétanos et risque rabique. Orienter rapidement pour morsure de chat, particulièrement à la main, ou pour plaie profonde, sur le visage, le cou, proche d’une articulation, infection ou immunodépression. Une plaie punctiforme peut atteindre les tendons. Garder les chiffres de fréquence du support comme repères pédagogiques, décider selon site, délai et évolution.",
            "**Maladie des griffes du chat** · Bartonella henselae peut provoquer papule au point d’inoculation puis adénopathie régionale, parfois fièvre. Conseiller un avis si signes évocateurs, surtout en cas d’immunodépression. L’antibiothérapie préventive ou curative dépend de l’évaluation de la morsure et du patient.",
            "**Doigt sectionné** · Alerter, couvrir et comprimer le moignon selon les instructions. Envelopper le segment dans un linge propre ou une compresse, le placer dans un sac étanche fermé puis dans un récipient contenant eau et glace. Éviter le contact du segment avec la glace ou l’eau. Transmettre le segment avec la victime."
          ]
        ],
        [
          "Brûlure",
          [
            "**Reconnaître** · 1er degré : rougeur douloureuse sans cloque. 2e degré superficiel : cloques, base rose et très douloureuse. 2e degré profond : sensibilité diminuée, aspect pâle ou marbré. 3e degré : peau blanche, brune ou noire, atteinte profonde parfois indolore. Le cours donne environ 1 semaine pour le premier degré et 1 à 3 semaines pour le deuxième degré superficiel selon la surface.",
            "**Refroidir et orienter** · Eau du robinet tempérée, retirer bijoux et vêtements qui ne collent pas, garder le reste du corps au chaud. La diapo 30 donne 15 min pour le geste de refroidissement. Ameli recommande environ 20 °C pendant 20 min pour une brûlure thermique quand c’est possible. En cas de gravité, appeler immédiatement et suivre le 15. Ne pas percer les cloques, appliquer de glace ou de corps gras.",
            "**Gravité** · Profonde, étendue, circulaire, localisation fonctionnelle (main, visage, œil, pieds, articulations) ou génitale, mécanisme chimique/électrique, inhalation, très jeune enfant ou terrain fragile. Les seuils de surface varient selon âge et source. La diapo 29 cite 10 % et 5 % chez le nourrisson. Ameli retient notamment moins de 5 % du corps chez l’enfant pour une brûlure du 2e degré peu étendue, avec évaluation selon terrain et siège. Le cas de l’enfant de 2 ans avec cloques à la main impose l’appel immédiat.",
            "**Petite brûlure superficielle** · Après refroidissement, protection non adhérente si besoin, douleur et tétanos à vérifier. Le cours cite émollients, tulle gras, pansement hydrocolloïde et paracétamol selon le tableau. La bonne conduite dépend du degré et du produit, éviter l’antiseptique systématique. Avis si douleur croissante, rougeur qui s’étend, pus, fièvre ou mauvaise évolution à 48 h."
          ]
        ],
        [
          "Épistaxis",
          [
            "**Épistaxis simple** · Assis, tête en avant, respirer par la bouche. Si nécessaire, évacuer doucement le gros caillot une seule fois comme dans le cours, puis comprimer la partie molle des narines sans interrompre pendant 10 min. Si le saignement continue, répéter 10 min. Éviter la tête en arrière et le mouchage après l’arrêt.",
            "**Risque et dispositifs** · Avis si récidives, persistance, traitement anticoagulant ou trouble de coagulation, traumatisme, corps étranger ou écoulement purulent. Abondance, malaise ou sang dans la gorge avec retentissement : 15/112 selon gravité. Après les premiers gestes, la diapo distingue Bloxang résorbable et Coalgan non résorbable. Pour Coalgan Mèche, suivre la notice et le repère de retrait après au moins 30 min. Un échec du geste conduit à l’évaluation médicale."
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
            "**Les trois réactions à savoir (CM7)** · Réaction locale : douleur, rougeur, prurit ou œdème au site. Réaction toxique : nombreuses piqûres, dose cumulée de venin et signes généraux (vomissements, céphalées, hypotension). Réaction allergique systémique : possible après une seule piqûre, avec atteinte respiratoire, circulatoire ou pluriviscérale rapide, parfois sans urticaire.",
            "**Appel 15/112** · Piqûre de la bouche/gorge, dyspnée, voix qui change, malaise, œdème de langue ou nombreuses piqûres. Repère de la diapo : plus de 20. Ameli ajoute qu’environ 4 à 5 chez l’enfant suffisent pour le risque toxique. Le cas de la guêpe illustre l’association urticaire diffus, voix modifiée et gêne respiratoire.",
            "**Réaction locale** · Retirer rapidement le dard d’abeille s’il est visible sans comprimer le sac à venin, retirer bagues et bracelets, laver, appliquer du froid protégé et surveiller. Vérifier tétanos et choisir un traitement du prurit seulement si approprié. Prévention du cours : chaussures dans l’herbe, éviter les boissons en canettes ouvertes et les gestes brusques, améliorer la protection autour des nids, garder sur soi les stylos prescrits et informer l’entourage."
          ]
        ],
        [
          "Anaphylaxie : stylo d’adrénaline",
          [
            "**Anaphylaxie** · Adrénaline IM dans la face antérolatérale de la cuisse dès que possible et appel immédiat au 15/112. À l’officine, utiliser le dispositif approprié disponible selon l’organisation et le guidage des secours. Sur la diapo 36, lire 300 µg, soit 0,30 mg, pour le stylo adulte. Le RCP EpiPen distingue 0,15 mg de 15 à 30 kg et 0,30 mg au-delà de 30 kg, selon prescription et circonstances.",
            "**Exemple EpiPen** · Retirer la sécurité bleue, appliquer l’extrémité orange à angle droit sur la face externe de la cuisse et maintenir 3 secondes. Les autres marques ont leur propre geste. En cas d’aggravation ou de réponse insuffisante, deuxième stylo selon la notice (EpiPen : 5 à 15 min) et les secours.",
            "**Attente** · Allonger et éviter que la personne se lève. Si la respiration est très difficile, ajuster la position avec la régulation. Surveillance médicale même après l’amélioration. Après l’épisode, orienter pour évaluation allergologique, éducation et plan écrit."
          ]
        ],
        [
          "Vipère, animaux marins et autres piqûres",
          [
            "**Vipère suspectée** · Appeler le 15/112 même en l’absence de symptômes immédiats. Installer au repos, limiter les mouvements du membre, retirer les objets serrés et suivre les secours. Ni incision, ni aspiration, ni garrot. La diapo mentionne une bande sans serrer : en pratique, laisser les consignes d’immobilisation au 15. Douleur, œdème et signes généraux peuvent apparaître secondairement.",
            "**Méduse** · Sortir de l’eau, appeler les secours si symptômes généraux, gêne respiratoire ou malaise. Rincer avec de l’eau de mer et demander le geste de retrait au poste de secours. Éviter de frotter, l’urine et le vinaigre systématique. Le cours discute retrait sans contact direct, chaleur contrôlée et protocoles selon espèce. Si œil atteint, consulter rapidement.",
            "**Vive et oursin** · Vive : douleur intense et immédiate. Poste de secours, chaleur contrôlée sans brûler selon ses consignes, nettoyer ensuite. La diapo donne 15 min et maximum 45 °C comme repères. Avis si douleur qui persiste ou symptômes généraux. Oursin : laver, retirer seulement les épines superficielles faciles, faire examiner si profondes ou proches d’une articulation.",
            "**Piqûres terrestres** · Fourmis, aoûtats, araignées et scolopendres : soins locaux et surveillance, avis si douleur importante, nécrose, infection ou signes généraux. Punaises de lit : papules parfois regroupées ou alignées, rechercher les lésions de grattage et agir aussi sur le logement. Le chapitre Dermatologie couvre les tiques."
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
            "**AVC/AIT** · Asymétrie du visage, faiblesse d’un bras ou difficulté à parler : 15/112, noter début ou dernier état normal. Même si les signes régressent, alerter. **Céphalée en coup de tonnerre** · douleur maximale d’emblée avec ou sans vomissement, raideur, malaise ou signe neurologique : urgence. Le cas 25 s’y rapporte.",
            "**Thorax et respiration** · Douleur évocatrice avec sueurs, irradiation bras ou mâchoire, essoufflement, malaise ou pression thoracique : 15/112 et repos. Une présentation digestive est possible. Le cas « brûlure derrière la poitrine » et l’urgence déguisée en demande pour se calmer entraînent ce réflexe. Dyspnée sévère, cyanose ou difficulté à parler : même urgence. Décrire le début, le contexte, la douleur et les paramètres disponibles.",
            "**Jambe rouge unilatérale** · Rechercher douleur, fièvre, œdème et porte d’entrée. Évaluation rapide pour dermohypodermite, thrombose ou autre cause. Si dyspnée, douleur thoracique ou malaise associés, appeler le 15/112.",
            "**Abdomen/bassin** · Douleur pelvienne avec retard de règles et saignement, surtout en cas de malaise : évaluation urgente pour grossesse extra-utérine. Douleur de fosse iliaque droite avec signes associés : possible appendicite. Impossibilité brutale d’uriner avec douleur et globe : rétention aiguë, urgence. Fièvre, bulles, atteinte des muqueuses et décollement après un médicament évoquent Stevens–Johnson/Lyell et imposent aussi l’urgence. Le cours donne <10 % de décollement pour Stevens–Johnson et >30 % pour Lyell."
          ]
        ],
        [
          "AVK : lire INR et cible",
          [
            "**Avant l’algorithme** · Relever l’indication, la cible d’INR, la molécule, les prises réelles, l’évolution des INR, les nouveaux traitements, l’alimentation et la présence de saignement ou traumatisme. Hémorragie significative, chute avec traumatisme crânien, malaise ou signe neurologique : régulation urgente. L’algorithme ci-dessous concerne le surdosage asymptomatique.",
            "**Cible 2–3, tableau du cours et de la HAS** · INR <4 : pas de saut. 4 ≤ INR <6 : saut d’une prise. 6 ≤ INR <10 : arrêt temporaire et vitamine K orale 1–2 mg. INR ≥10 : arrêt et vitamine K orale 5 mg. Décision à valider avec le prescripteur ou le 15, contrôle d’INR le lendemain et plan de reprise.",
            "**Cible élevée, ex. valve** · Le tableau HAS évite le saut systématique si INR <6. Entre 6 et <10, saut d’une prise et avis spécialisé pour discuter vitamine K. Dès 10, avis spécialisé sans délai ou hospitalisation selon la décision. Les diapos renvoient à AVKclic et Thromboclic. Tracer le plan, l’interlocuteur, le contrôle et le suivi."
          ]
        ],
        [
          "Syncope, hypotension orthostatique, hyperventilation",
          [
            "**Mesurer sans retarder l’alerte** · Chez une personne consciente, noter fréquence et régularité du pouls, fréquence respiratoire et TA si possible. Brassard adapté, bras soutenu au niveau du cœur, repos et absence de parole pendant la mesure. La diapo 79 décrit trois mesures rapprochées pour repérer les variations de l’appareil. Interpréter avec les symptômes.",
            "**Hypotension orthostatique** · Baisse d’au moins 20 mmHg systolique et/ou 10 mmHg diastolique dans les 3 min suivant le lever. Mesure après repos allongé, puis debout si sûr. Rechercher hypovolémie, médicaments et dysautonomie. Si signes au lever, asseoir ou allonger d’abord. Les contre-manœuvres proposées dans le cours incluent serrer les mains et croiser les jambes chez une personne stable. Prévenir lever brusque, chaleur et station debout prolongée. Discuter apports hydrosodés et contention selon le terrain.",
            "**Syncope vagale** · Sueurs, pâleur, vertiges ou voile visuel, perte de conscience brève puis récupération. Protéger de la chute, allonger et surveiller la respiration. Nouveaux symptômes, malaise à l’effort, sans prodrome, récidive immédiate, récupération incomplète ou signe de gravité : 15/112.",
            "**Hyperventilation** · Rassurer, faire respirer calmement et chercher une cause de détresse respiratoire, douleur thoracique ou trouble métabolique. La diapo cite le sac en papier. Ce geste peut aggraver une hypoxie si le diagnostic est erroné. Au comptoir, garder une respiration guidée à l’air libre et orienter si doute ou persistance."
          ]
        ],
        [
          "Hypoglycémie, convulsion et coup de chaleur",
          [
            "**Hypoglycémie** · Repère <0,70 g/L, tremblements, sueurs, pâleur, tachycardie ou confusion. Si la personne est consciente et avale sans difficulté, donner environ 15 g de sucres rapides à l’adulte. Ameli recommande de contrôler après 15 min, le CM7 donne 20 min. Adapter au protocole du patient et orienter si persistance ou aggravation. Une fois rétabli, vérifier le prochain repas et le risque de récidive.",
            "**Vigilance altérée** · Rien par la bouche. Appeler le 15/112, vérifier la respiration, position latérale si respiration normale, réanimation si anormale selon les instructions. Glucagon de secours selon dispositif et consignes. Comparer GlucaGen injectable à reconstituer et Baqsimi nasal unidose 3 mg. Le RCP européen actuel de Baqsimi couvre le diabète dès 1 an pour l’hypoglycémie sévère. Le produit est à utiliser selon prescription et éducation de l’entourage.",
            "**Convulsion** · Chronométrer, enlever les objets dangereux, protéger la tête, éviter de contenir ou de mettre un objet dans la bouche. Après les secousses, surveiller respiration et conscience, position latérale si appropriée. Appeler si première crise, crise qui atteint 5 min, crises répétées sans reprise, blessure ou mauvaise récupération. La diapo 90 cite 30 min pour un ancien repère d’état de mal. Le repère d’alerte au comptoir est de 5 min. Si traitement de secours prescrit (midazolam buccal ou diazépam rectal), suivre le plan du patient et le 15.",
            "**Coup de chaleur** · Hyperthermie avec confusion, convulsions, dégradation rapide ou coma : 15/112, mettre à l’ombre, retirer les vêtements superflus et refroidir immédiatement avec eau et ventilation ou selon le 15. Une température proche de 40 °C est fréquente. Boisson seulement si vigilance et déglutition intactes. Les antipyrétiques ne corrigent pas le mécanisme."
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
            "**Autotest VIH** · Anticorps VIH-1 et VIH-2 sur une goutte de sang capillaire. Négatif interprétable à 3 mois selon la notice. Réactif : confirmation en laboratoire. Après une exposition récente, orienter sans attendre le délai de l’autotest. Le cours distingue le test de laboratoire, plus précoce et accessible sans ordonnance.",
            "**Infection urinaire** · Bandelette pour nitrites et leucocytes, parfois sang et protéines selon le dispositif. Distinguer autotest et TROD officinal selon le protocole. Pour une femme de 16 à 65 ans, non enceinte, symptômes récents et critères d’éligibilité remplis, le pharmacien peut évaluer et réaliser le TROD. Fièvre, douleur lombaire, grossesse ou altération de l’état général demandent une évaluation médicale.",
            "**Protéinurie** · Dépistage semi-quantitatif. Repères du dispositif de la diapo : <10 mg/L, 10–20 mg/L, >20 mg/L. Les seuils dépendent de la bandelette. Confirmer en laboratoire. Chez une femme enceinte, céphalées, troubles visuels, hypertension ou douleur épigastrique imposent une évaluation urgente.",
            "**Ovulation, grossesse et COVID** · Test d’ovulation : pic de LH, choisir le jour de début selon la notice et la durée du cycle (cycles irréguliers : cycle le plus court selon le produit). Test de grossesse : hCG, suivre le moment de lecture, répéter si fait trop tôt. Vérifier le contexte clinique en cas de douleur ou saignement sans attendre le test. La diapo 98 distingue autotest, antigénique, RT-PCR et sérologie ; le choix dépend du contexte."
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
            "**Suspecter une surdose** · Somnolence inhabituelle, personne impossible à réveiller, respiration lente, irrégulière ou absente, parfois pupilles serrées. Appeler immédiatement le 15/112, suivre le guidage respiratoire, administrer la naloxone disponible et rester sur place. L’effet opioïde peut reprendre après l’amélioration.",
            "**Nyxoid 1,8 mg nasal, ≥14 ans** · Une unidose entière dans une narine, sans amorçage. Si absence de réponse après 2–3 min, utiliser la seconde unidose dans l’autre narine. Si la dépression respiratoire réapparaît après amélioration, deuxième dose immédiatement selon le RCP. Le médicament n’interrompt pas la surveillance ni les gestes de secours.",
            "**Prenoxad 0,91 mg/mL chez l’adulte** · Seringue graduée à 5 doses de 0,4 mL. Injecter une graduation par voie IM à la fois. Répéter selon le RCP et le guidage si absence de réponse après 2–3 min. Les deux produits ont une voie différente. Vérifier les présentations en pharmacie et le statut actuel de dispensation. La ronéo indique que les modes d’emploi détaillés sont des supports pratiques, avec reconnaissance de la surdose et déclenchement de l’aide à maîtriser."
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
            "==« Fumez-vous ? Envisagez-vous d’arrêter ou de réduire ? »== Dès qu’une occasion s’y prête : demandes spontanées, ordonnance d’HTA, de BPCO ou de contraception, grossesse, chirurgie à venir, prévention cardiovasculaire. La personne souhaite arrêter : valoriser sa décision et proposer un suivi. Si elle hésite : explorer ses raisons et craintes, rester disponible et proposer la brochure si elle souhaite la lire.",
            "**Questions au comptoir** · Quantité et type de cigarettes, délai après le réveil, tabac à rouler et autres produits nicotiniques, essais et causes des reprises, en particulier le manque, les effets indésirables et les habitudes. Relever traitements, antécédents, autres consommations, grossesse éventuelle, entourage, motivations et préférence de forme.",
            "**Orientation** · Avis médical ou tabacologique en cas de pathologie grave ou instable, dépression actuelle ou antécédent à explorer, coaddiction ou échecs répétés. Pendant la grossesse, proposer un accompagnement adapté avec médecin ou sage-femme. Expliquer le motif de l’orientation et convenir de la suite."
          ]
        ],
        [
          "Fagerström et choix de la stratégie",
          [
            "==Deux questions clés en ED : combien de cigarettes par jour et combien de temps après le réveil ?== Les quatre autres questions du test long portent sur l’interdiction de fumer, la cigarette la plus difficile à abandonner, les prises plus rapprochées le matin et le tabagisme lorsqu’on doit rester au lit pour maladie. Le barème n’est pas à mémoriser selon l’ED. Les réponses et le contexte aident à choisir le traitement.",
            "**Test à six questions** · 0–2 : dépendance faible ou absente, arrêt sans substitut possible. 3–4 : dépendance faible, TNS possibles. 5–6 : dépendance moyenne, l’algorithme du cours prévoit les TNS. ≥7 : dépendance forte à très forte, soutien renforcé et orientation à proposer, avec TNS si appropriés. Le test court a sa propre échelle sur 6.",
            "**Arrêt immédiat, réduction vers l’arrêt ou abstinence temporaire.** Si réduction, convenir d’une première diminution réaliste (le CM propose environ la moitié), et remplacer les cigarettes supprimées par une forme adaptée. Prévoir des étapes et un jour d’arrêt. Vérifier que la personne n’aspire pas plus fort pour compenser.",
            "**Quantité initiale** · Le CM donne ≈1 mg de nicotine par cigarette manufacturée et ≈2 à 3 mg par roulée comme repères d’estimation. La première cigarette, le type et l’intensité du tabagisme et la réponse clinique guident la dose. Discuter forme orale seule si besoin ponctuel et patch associé à une forme rapide si besoin continu avec des pics."
          ]
        ],
        [
          "Pourquoi arrêter et que ressent-on ? · diapos 3–9",
          [
            "**Chiffres du support** · 75 000 décès liés au tabac estimés en France en 2015, 80–90 % des cancers pulmonaires attribués au tabagisme actif, environ un fumeur régulier sur deux décède des conséquences du tabac et environ 1 100 décès adultes attribués au tabagisme passif selon les données citées.",
            "**Fumée et nicotine** · Le CO se fixe sur l’hémoglobine avec une affinité environ 210 à 260 fois supérieure à celle de l’oxygène, diminuant son transport. La fumée contient aussi cancérogènes, irritants respiratoires et substances qui altèrent l’endothélium. La combustion entraîne une induction enzymatique, notamment du CYP1A2. Le support cite également le CYP2E1. La nicotine stimule les récepteurs nicotiniques et la libération de dopamine. Elle participe à la dépendance, à la stimulation, à la diminution de l’appétit et à des effets périphériques tels que tachycardie, vasoconstriction et stimulation du transit.",
            "**Risques et bénéfices** · Cancers du poumon et des voies aérodigestives, maladies cardiovasculaires (infarctus, AVC, anévrisme), BPCO, troubles érectiles et de fertilité, complications de grossesse (grossesse extra-utérine, fausse couche, prématurité, retard de croissance). Après l’arrêt, le CO baisse rapidement, goût et odorat s’améliorent en quelques jours, respiration et endurance s’améliorent progressivement. Les risques cardiovasculaire et de cancer diminuent dans les années suivantes.",
            "**Syndrome de sevrage** · Envies souvent brèves, irritabilité, anxiété, faim accrue, troubles de concentration et du sommeil. Le support donne des durées indicatives : vertiges 1–2 jours, fatigue 2–4 semaines, insomnie jusqu’à environ 3 semaines, toux autour de 3–4 semaines, constipation transitoire. Interpréter selon le moment des symptômes et les doses de nicotine reçues."
          ]
        ],
        [
          "ED 1, cas 37 · 25 cigarettes par jour puis retour à J7",
          [
            "**Profil travaillé par M. Petit** · Homme de 32 ans, 25 cigarettes manufacturées par jour, première dans les 30 minutes, Fagerström à 5. Première tentative, arrêt immédiat souhaité, préférence pour un comprimé à sucer.",
            "**Au départ** · Le cours propose un patch 21 mg/24 h et une forme orale à la demande. Expliquer la pose, le délai d’action, le repère du manque au réveil, les rêves gênants, le risque de sous-dosage, le choix concret d’une forme orale et les symptômes à surveiller. Fixer un rendez-vous à J7.",
            "**À J7** · Comprimés épuisés, goût mentholé gênant, envies encore présentes. Demander combien par jour, à quels moments, quelle technique, si le patch tient, si le patient a refumé et comment il dort. L’ED discute le passage d’une présentation à 2 mg vers une à 4 mg si le manque le justifie et si elle est tolérée. Le schéma Nicotinell Menthe 1 mg illustré ci-dessous a sa propre posologie. Une autre saveur ou un spray peut convenir selon la spécialité, les prises et la préférence. Choisir la forme rapide avec le patient et vérifier son plafond.",
            "**Variante discutée en ED · 5 cigarettes par jour** · Demander l’heure de la première et le contexte des envies. Une forme à la demande peut suffire si elles sont ponctuelles. Si besoin continu, discuter un petit patch tel que 7 mg/24 h selon le profil, sa notice et le suivi."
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
            "**Couvrir le manque continu** · 7/14/21 mg sur 24 h et 10/15/25 mg sur 16 h. Le patch diffuse progressivement, compter 1 à 2 h comme repère du cours. Le modèle 24 h couvre mieux le réveil si manque matinal. Si rêves intenses ou réveils sous patch nocturne, revoir horaires, dose et possibilité d’un dispositif 16 h. Comparer durée et débit avant un changement de gamme.",
            "**Geste** · Retirer l’ancien, poser le nouveau le matin sur peau saine, sèche, peu pileuse et sans crème. Appuyer et alterner les sites. Douche ou bain possibles si la tenue est correcte. Retirer le 16 h au coucher, le 24 h le lendemain. Replier face collante sur elle-même, éliminer hors de portée des enfants et animaux. Le découpage est signalé hors AMM dans la diapo. Choisir un dosage prévu.",
            "**Une envie ou une cigarette isolée** · Vérifier le manque et apprendre à prendre la forme rapide au début de l’envie. Le cours et Tabac info service indiquent qu’un écart isolé ne justifie pas un retrait systématique du patch. Si la reprise se répète, revoir les prises et la stratégie. En cas de symptômes de surdosage, arrêter l’apport de nicotine et demander un avis."
          ]
        ],
        [
          "Gomme : mâcher lentement puis mettre en joue",
          [
            "**2 ou 4 mg selon la dépendance et le RCP.** Mâcher lentement jusqu’à sentir le goût, placer la gomme contre la joue, reprendre par intermittence pendant environ 30 min en variant l’emplacement. Éviter les boissons acides dans les 15 min avant la prise. Utiliser tôt dans l’envie. Éviter de mâcher rapidement, source de hoquet, irritation, brûlures et inconfort digestif.",
            "**Repères du CM** · Environ 8–12/j seules, 5–6/j en renfort. Exemples de plafonds en monothérapie selon spécialité : 30/j à 2 mg, 15/j à 4 mg. Vérifier le plafond et la durée propres au produit et au schéma associé. Comparer la technique, les goûts, les prothèses dentaires et la gêne à la mastication."
          ]
        ],
        [
          "Comprimés à sucer, pastilles et sublinguaux",
          [
            "**Geste** · Sucer lentement pendant environ 20 à 30 min selon la présentation ou laisser le sublingual fondre sous la langue. Déplacer le comprimé à sucer dans la bouche. Éviter de croquer, d’avaler entier et de boire acide dans les 15 min avant la prise. Les formes sont discrètes. Si irritation, hypersalivation, hoquet ou brûlure gastrique, vérifier le geste.",
            "**Dosage et fréquence** · Le diaporama présente différentes formulations de 1,5 à 4 mg. Le CM donne environ 8–12 prises/j seules ou 5–6/j avec un patch. En monothérapie, Nicotinell Menthe 1 mg est généralement utilisé à raison d’un comprimé toutes les 1 à 2 h, le plus souvent 8–12/j, maximum 24/j selon son RCP. Vérifier la présentation et son plafond. Pour Nicotinell Menthe 1 mg associé au patch Nicotinell TTS 21 mg/24 h chez l’adulte fortement dépendant, la notice détaille au moins 4/j, en général 5–6, maximum 15/j en association.",
            "**Inhaleur, présentation historique des diapos 24–25** · La cartouche décrite contient 10 mg, se gardait 12 h après ouverture et permettait environ 20 min d’usage continu. Le cours donne 1–3 cartouches/j en pratique, max. 12. L’aspiration douce dépose la nicotine en bouche. L’intérêt était surtout gestuel. Le support indique l’arrêt de commercialisation de cette présentation."
          ]
        ],
        [
          "Spray buccal 1 mg par pulvérisation",
          [
            "**Nicorettespray Fruits rouges 1 mg/dose, adulte** · 1 pulvérisation au début de l’envie, une deuxième si elle persiste après quelques minutes. Maximum **2 par prise, 4 par heure, 64 par 24 h**. Amorcer et déverrouiller selon notice, viser l’intérieur de la bouche, éviter le fond de la gorge et l’inhalation. Attendre quelques secondes avant de déglutir. Éviter de manger ou boire pendant l’administration.",
            "**À savoir** · Effet rapide, hoquet, irritation, goût et nausées possibles. Le cours cite les arômes menthe et fruits rouges, l’éthanol en petite quantité et la puce NFC de certaines versions. Si l’arôme mentholé gêne, faire préciser la gêne et vérifier la composition de la présentation envisagée.",
            "**Diapo 27 et RCP actualisé** · La diapo écarte le spray pour une réduction progressive. Le RCP actuel de Nicorettespray Fruits rouges 1 mg/dose autorise la réduction avant l’arrêt complet chez l’adulte. Pour l’arrêt immédiat, le RCP programme une réduction des pulvérisations à partir de la 7e semaine. Vérifier l’indication et le schéma de la boîte."
          ]
        ],
        [
          "Sous-dosage, surdosage, suivi",
          [
            "**Savoir citer 2 à 3 signes de chaque côté (ronéo)** · Manque : envies fréquentes, irritabilité, reprise du tabac. Autres : anxiété, augmentation de l’appétit, troubles du sommeil ou de l’humeur. Excès : nausées, céphalées, vertiges. Autres : bouche pâteuse, diarrhée, impression d’avoir trop fumé. Vérifier si cela suit une prise ou une cigarette, et vérifier dose, horaires, produits et technique.",
            "**Ajuster** · Manque surtout au réveil : vérifier durée de couverture. Envie au café : anticiper la situation et vérifier la forme rapide. Nausées/vertiges après des prises rapprochées : revoir cumul et délai. Si signes importants ou exposition d’un enfant, demander un avis urgent auprès d’un centre antipoison ou du 15 selon la gravité.",
            "**Suivi** · Revoir à J7 puis vers J14. L’outil de la diapo 33 relève envies, colère, nervosité, anxiété, concentration, sommeil, constipation, activité, café/alcool, cigarettes et substituts utilisés. Le CM préconise environ 3 mois, avec diminution quand le manque est maîtrisé. Suivre la notice pour les étapes, la durée et les limites."
          ]
        ],
        [
          "Interactions et terrains particuliers",
          [
            "**Arrêt de la fumée et traitements** · À l’arrêt de l’induction par la fumée, certains taux peuvent augmenter malgré les TNS. Prévenir le prescripteur et organiser la surveillance. Le ronéo met en avant clozapine, propranolol, méthadone. Les diapos citent aussi olanzapine, clomipramine, imipramine, duloxétine, ropinirole, flécaïnide, vérapamil, théophylline, warfarine/acénocoumarol (INR), ondansétron, terbinafine, zolmitriptan et erlotinib. Vérifier au cas par cas le RCP, le mécanisme et le sens de l’interaction. Norset correspond à la mirtazapine.",
            "**Grossesse** · Accompagner et proposer l’aide du médecin ou de la sage-femme. Envisager un TNS si nécessaire après évaluation. Les outils de vapotage sont déconseillés pendant la grossesse. Chez l’adolescent, vérifier l’âge autorisé par le produit.",
            "**Contraception** · En cas de tabagisme, réévaluer les estroprogestatifs (comprimé, patch, anneau), en particulier à partir de 35 ans. Le tableau OMS de la diapo 42 distingue risque généralement supérieur au bénéfice à partir de 35 ans si <15 cigarettes/j et risque inacceptable à partir de 15 cigarettes/j. Discuter une méthode progestative ou un DIU avec le prescripteur selon le profil."
          ]
        ],
        [
          "Comprendre les différences entre formes · diapos 28–29",
          [
            "Le graphique illustre la montée très rapide après une cigarette, une montée plus progressive pour les gommes et une diffusion lente et prolongée avec le patch. Le spray nasal du graphique est une référence historique distincte du spray buccal illustré ici.",
            "Associer si besoin un patch pour le manque continu et une forme rapide pour les pics. Conserver la posologie de chaque présentation. La diapo 28 donne des repères d’âge et de durée généraux. Vérifier la notice individuelle, notamment chez les mineurs, pour les indications de réduction et pour la durée."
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
            "**Préparer le quotidien** · Ranger cigarettes, cendriers et briquets. Informer l’entourage et demander qu’il évite de fumer devant soi pendant les premières semaines. Identifier pause-café, repas, télévision, stress et apéritif. Préparer une autre activité et réduire le café si nervosité depuis l’arrêt.",
            "**Envie de 2 à 3 min (repère CM)** · Boire de l’eau, respirer profondément, marcher, appeler quelqu’un, se remémorer sa motivation et utiliser la forme orale si besoin. Féliciter chaque progrès. Pour limiter la prise de poids, prévoir trois repas réguliers, collation si besoin (ex. 10 h ou 16 h selon le CM), et activité adaptée.",
            "**Entretien motivationnel** · Demander ce qu’apporte la cigarette, ce qui ferait arrêter, quelles sont les craintes et la confiance de 0 à 10. Chercher avec le patient ce qui augmenterait ce score. Écouter, reformuler et accepter sa décision. Après un écart, identifier le déclencheur et ajuster ensemble. TCC (praticiens AFTCC), 39 89, application Tabac info service et brochures Cespharm."
          ]
        ],
        [
          "Varénicline et bupropion : reconnaître en deuxième intention",
          [
            "**Deuxième intention sur prescription** · Le CM situe ces options chez les personnes très dépendantes (Fagerström ≥7 dans les diapos), selon évaluation du prescripteur. Le ronéo indique que les listes détaillées de contre-indications sont secondaires pour l’examen.",
            "**Varénicline (Champix)** · Agoniste partiel des récepteurs nicotiniques. Début 1–2 semaines avant la date d’arrêt : J1–J3 0,5 mg/j, J4–J7 0,5 mg matin et soir, dès J8 1 mg matin et soir. Durée totale habituelle : 12 semaines. Si clairance <30 mL/min, 0,5 mg/j 3 jours puis 1 mg/j. Si 30–50 mL/min et mauvaise tolérance, réévaluer la dose. Non recommandée en insuffisance rénale terminale. Vérifier grossesse et allaitement, surveiller nausées, sommeil et humeur. Des idées suicidaires justifient un avis urgent.",
            "**Bupropion LP 150 mg (Zyban LP)** · Inhibe la recapture de noradrénaline et dopamine. 150 mg/j pendant 6 jours, puis 150 mg 2 fois/j à au moins 8 h d’intervalle. Prévoir une date d’arrêt au cours des 2 premières semaines. Durée habituelle : 7 à 9 semaines. Vérifier épilepsie ou risque convulsif, troubles du comportement alimentaire, trouble bipolaire, sevrage brutal alcool/benzodiazépines, grossesse, fonction rénale et traitements associés. Surveiller bouche sèche, constipation, insomnie et HTA."
          ]
        ],
        [
          "Cigarette électronique et accès aux substituts",
          [
            "**Vapotage** · Pas d’AMM de sevrage. Les e-liquides contiennent une base (ex. propylène glycol, glycérol), des arômes et éventuellement de la nicotine, jusqu’à 20 mg/mL dans le cours. L’aérosol peut contenir des aldéhydes et d’autres composés irritants ou toxiques. Si le patient vapote déjà, discuter du double usage et conserver un suivi orienté vers l’arrêt du tabac. Grossesse : privilégier les options recommandées avec l’équipe de soins.",
            "**Autres approches** · Le cours cite activité physique, acupuncture et hypnothérapie. L’efficacité de ces seules méthodes pour obtenir l’arrêt reste non établie dans le cours. Maintenir l’accompagnement et proposer les méthodes éprouvées en fonction du choix du patient.",
            "**Accès et remboursement** · L’Assurance Maladie prend en charge les TNS éligibles à 65 % sur prescription des médecins (dont médecins du travail), sages-femmes, chirurgiens-dentistes, infirmiers ou masseurs-kinésithérapeutes. Certaines présentations, dont des sprays, restent en prix libre. Vérifier l’éligibilité de la boîte sur la Base publique."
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
            "**Diarrhée ou gastro-entérite** : soluté de réhydratation orale (SRO) médical, type **ADIARIL®**.\n**Si l’eau nature ne plaît pas** : ajouter peu de sirop, environ **1 cuillère à café pour 1 L d’eau**.\n**Activité sportive habituelle, par chaleur modérée** : eau avec un peu de sel et de sucre.\n**Effort intense et prolongé par forte chaleur** : **UPSA HYDRAFIZZ Hydra+ Sport**, le produit retenu dans le cours pour son rapport glucose/sodium parmi ceux comparés.",
            "**Base du CM5** · Le cotransporteur SGLT1 absorbe sodium et glucose dans l’intestin et favorise l’absorption d’eau. Les SRO et les boissons d’effort ont des formulations destinées à des usages différents. Pour Adiaril, le sachet entier correspond à 200 mL d’eau selon le fabricant. Pour HydraFizz Sport, l’étiquette UPSA indique 2 comprimés dans 200 mL par jour.",
            "**Comparer les étiquettes** · Le CM situe Hydratis du côté du confort, cite l’absence de glucose dans la référence Panda Tea étudiée et compare les données disponibles de Waterdrop et Microdrink. Vérifier la référence actuelle, la quantité de glucides et de sodium, le volume de dilution et le terrain. Adapter les apports à la durée, à la chaleur et à la transpiration. Le repère 2–3 L/j du support varie selon la personne et la séance."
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
        ],
        [
          "Alimentation générale · diapos 3–4",
          [
            "**Glucides** · Pâtes, riz, pommes de terre, céréales et fruits selon la séance. Le glycogène hépatique aide à maintenir la glycémie et le glycogène musculaire sert directement au muscle actif.",
            "**Protéines** · Viandes, poissons, œufs, produits laitiers et légumes secs participent à l’entretien et à la récupération musculaires, en lien avec l’entraînement. Les lipides participent aussi aux apports énergétiques, particulièrement pendant les efforts d’endurance. Le cours cite poissons gras, colza, noix et soja pour les oméga-3, et tournesol ou maïs pour les oméga-6.",
            "**Vitamines et minéraux** · Fruits, légumes et céréales apportent notamment vitamines C, E et B, calcium, magnésium, fer et zinc selon les aliments. Les besoins et la tolérance guident les conseils, avec une place pour les aliments habituels et les produits spécifiques selon la séance."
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
            "**Première question** · La douleur a-t-elle commencé pendant ou après l’effort ? Puis demander : choc ou geste précis, début brutal ou progressif, claquement, hématome, gonflement, perte de force, possibilité d’appui, fièvre, antécédents, traitements récents, âge et grossesse éventuelle.",
            "**Pendant l’effort** · Contusion : choc direct, douleur au point d’impact, parfois œdème ou hématome. Crampe : contraction douloureuse soulagée par un étirement doux. Élongation : douleur type coup d’aiguille. Déchirure : douleur en coup de poignard, parfois claquement, hématome et impotence. Rupture : douleur brutale et perte de fonction. Ces descriptions orientent l’examen, certaines lésions ne donnent pas d’hématome immédiatement.",
            "**Après l’effort** · Contracture : zone musculaire localisée, parfois boule sensible. Courbature : douleur plus diffuse, typiquement retardée après un effort inhabituel. Comparer l’évolution au repos et l’effet de la reprise légère.",
            "**Décision au comptoir** · Douleur brutale avec perte de fonction, lésion suspectée, douleur persistante, hématome étendu ou déficit de force : examen. En attendant, arrêter le geste, protéger et refroidir si adapté. Pour une crampe occasionnelle sans alerte, repos bref, étirement doux et hydratation selon le contexte. Pour des courbatures simples, reprise progressive. Le CM évoque chaleur modérée et produits locaux pour une contracture après l’effort, après avoir écarté la lésion aiguë."
          ]
        ],
        [
          "Tendinopathies",
          [
            "**Tendinopathie** · Douleur liée à la charge, souvent progressive et localisée, parfois gonflement. L’inflammation peut être présente selon le tableau. Interroger sur répétition du geste, changement de volume d’entraînement, chaussage, profession, sport et traitements. Vérifier une fluoroquinolone récente, surtout avec une corticothérapie.",
            "**Stades du cours** · I : douleur liée à l’activité et calmée au repos. II : douleur en début d’effort, amélioration à l’échauffement puis retour à froid. III : gêne persistante pendant l’effort, obligeant à l’interrompre. IV : rupture, avec perte de fonction. Une douleur importante au repos, une aggravation ou un déficit exposent à une autre conduite.",
            "**Conseil et suite** · Adapter gestes, intensité et durée et organiser une reprise progressive. Rééducation et renforcement guidés si besoin. Froid protégé ou antalgie brève si adaptée. Selon localisation et évaluation, une orthèse peut décharger ou stabiliser. Les infiltrations relèvent d’une décision médicale. Si suspicion de rupture, arrêter l’effort et faire examiner rapidement."
          ]
        ],
        [
          "Antalgie et produits locaux",
          [
            "**Paracétamol adulte ≥50 kg sans facteur de risque** · 500 mg à 1 g/prise, intervalle minimal 4 h, maximum 3 g/24 h sans avis médical. Vérifier le cumul entre spécialités et les facteurs hépatiques, rénaux ou nutritionnels. Chez l’enfant, vérifier le poids et la présentation avant de calculer la dose.",
            "**Exemple d’AINS local du cours : diclofénac** · VoltarenActigo 1 % en tube, traumatisme bénin, exemple contusion ou entorse légère à partir de 15 ans. 1 application 2 à 3 fois/j, maximum 2,5 g (environ 6 cm) par application, jusqu’à 4 jours. Vérifier grossesse, allergie/AINS, région et état de la peau, autres traitements et décision d’orientation. Appliquer sur peau saine et se laver les mains, sans pansement occlusif. Éviter de masquer une douleur pour continuer l’effort.",
            "**AINS oraux et photosensibilisation** · Le CM cite ibuprofène et Toprec à titre de repères. Si un AINS est approprié, prendre la dose efficace la plus faible, le moins longtemps possible, après vérification de la grossesse, du risque digestif, rénal et cardiovasculaire, de la déshydratation, des traitements anticoagulants et des autres AINS. Vérifier les consignes d’exposition au soleil de la spécialité, surtout pour le kétoprofène local."
          ]
        ],
        [
          "Douleur musculaire sous statine · cas de comptoir",
          [
            "**Cas Officina** · Douleurs musculaires et faiblesse avec urines foncées sous simvastatine et clarithromycine : évaluation urgente, avec transmission des médicaments, doses et dates de prise. Rechercher aussi une baisse des urines, une déshydratation, un effort inhabituel ou d’autres médicaments.",
            "**Raisonnement** · La clarithromycine inhibe le CYP3A4 et augmente l’exposition à la simvastatine. L’association est contre-indiquée au RCP. Le tableau peut évoquer une rhabdomyolyse. Contacter immédiatement le prescripteur ou le 15 selon l’état. Le bilan recherché par l’équipe inclut CK, fonction rénale et électrolytes."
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
            "**Examen à faire organiser** · Préciser le sens de torsion, l’heure, l’appui immédiatement après puis au moment de l’examen, et les quatre pas. Regarder gonflement, hématome, déformation, sensibilité et couleur du pied. Demander douleur osseuse plutôt que seulement ligamentaire.",
            "**Ottawa** · Douleur de la zone malléolaire : douleur osseuse au bord postérieur des 6 derniers cm ou à la pointe d’une malléole, ou incapacité d’appui à quatre pas selon la règle. Douleur du médio-pied : douleur osseuse à la base du 5e métatarsien ou au naviculaire, ou incapacité d’appui. Un critère positif justifie un examen et une décision d’imagerie. La règle recherche une fracture et le stade ligamentaire s’évalue à part.",
            "**Attendu de M. Petit** · Orienter si <18 ans ou >55 ans dans le cadre du cours, appui impossible, point osseux, gros hématome, gonflement important, craquement, douleur syncopale ou stagnation à 48–72 h. Le seuil 18–55 ans du support est un repère de prudence officinale. La HAS prévoit l’évaluation clinique et un recours à l’imagerie selon les signes. Déformation, pied froid/pâle ou trouble sensitif : urgence."
          ]
        ],
        [
          "GREC, orthèse et rééducation",
          [
            "**GREC** · Glace protégée par un linge, repos relatif et décharge si besoin, élévation au repos et compression douce avec une bande adaptée. Le CM5 et la diapo 27 donnent **10 min, 4 fois/j**. Le débrief du cas 39 donne **15 min, 3 fois/j**. Ameli propose environ 20 min avec un linge. Éviter le froid à même la peau, retirer la compression si douleur, engourdissement, pâleur ou orteils froids.",
            "**Stades du support** · I : étirement, gêne modérée, parfois œuf de pigeon, repère de cicatrisation 10 jours. II : rupture partielle, douleur vive et appui difficile, repère 21–42 jours (IIa/IIb). III : rupture complète avec impotence et possibles lésions associées, repère d’au moins 42 jours. Le stade et la durée de port sont fixés après évaluation du traumatisme.",
            "**Réévaluer** · Le cours donne un repère à trois jours pour une entorse de cheville. Une boiterie persistante, une nouvelle douleur osseuse, un gonflement croissant ou une instabilité demandent une évaluation. Après le bilan, organiser la rééducation, l’appui progressif et le retour au sport selon la douleur, la stabilité et la fonction."
          ]
        ],
        [
          "Cas 39 de l’ED · enfant de 11 ans après le basket",
          [
            "**Données utiles** · Torsion la veille au basket, il peut marcher mais boite, sans point osseux net au toucher rapporté, sans craquement, bleu ni œdème. Glace 15 min et jambe surélevée déjà essayées, antécédents et traitements non signalés.",
            "**Réponse attendue** · Le débrief oriente chez le médecin en raison de l’âge et du traumatisme. Expliquer le GREC pendant l’attente, avec le repère **15 min de froid 3 fois/j** dans ce cas. Le produit illustré sert au froid en attendant l’évaluation. Vérifier la douleur, l’appui et les signes qui font accélérer l’avis.",
            "**Variante du débrief** · À 20 ans, un tableau comparable sans signe de gravité permet de discuter GREC, soutien léger et surveillance. Réévaluer si apparition d’hématome, douleur croissante ou appui plus difficile."
          ]
        ],
        [
          "Choisir un maintien de cheville après évaluation",
          [
            "**Strapping** · Bandes souples ou rigides selon le montage et la situation. Le CM cite Extensa et Elastoplaste pour bandes élastiques, Strapal pour le rigide. Pose par une personne formée et contrôle de la peau, de la compression et des allergies.",
            "**Chevillière à sangle** · Exemple Ligastrap Malleo : tricot souple, straps et soutien fonctionnel pour entorse légère évaluée ou reprise selon indication. Mesurer le tour de cheville selon la notice de la marque et montrer le sens de passage des sangles.",
            "**Stabilisateur à coques** · Exemple Aircast Air-Stirrup : deux coques latérales, sangle sous le talon et maintien latéral. Positionner sans appui douloureux sur les malléoles. Une botte est une immobilisation plus importante sur indication médicale, et l’autorisation d’appui dépend du bilan.",
            "**Essayage** · Demander la prescription et la consigne d’appui le cas échéant. Vérifier côté, taille, chaussures fermées, points de pression et signes de compression. Faire remettre le produit par le patient. Vérifier le modèle de la prescription et discuter avec le prescripteur en cas de difficulté."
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
            "**Lombalgie aiguë commune** · Douleur lombaire récente, le cours retient moins de 3 mois, sans signe faisant suspecter une pathologie spécifique. Rechercher mouvement déclencheur, irradiation, caractère mécanique, retentissement et antécédents.",
            "**Urgence** · Déficit neurologique progressif, anesthésie en selle, troubles récents du contrôle urinaire ou anal, faiblesse des jambes. Signaux d’orientation : traumatisme important, fièvre, amaigrissement, cancer, douleur nocturne ou au repos, aggravation, déformation, usage de drogues IV, corticothérapie prolongée, douleur thoracique ou récidives. La diapo donne <20 ans ou >55 ans à l’apparition, le ronéo transcrit <10 ans. La HAS cite <20 ans ou >55 ans parmi les éléments à interpréter avec le contexte.",
            "**Conseil si pas d’alerte** · Expliquer l’évolution généralement favorable, rester actif dans les limites tolérées et reprendre progressivement les activités habituelles. Le cours cite chaleur, antalgie selon le terrain, ceinture ponctuelle si elle aide au mouvement et kinésithérapie selon le bilan. Réévaluer si douleur persistante, aggravation ou nouveaux signes. Les diapos citent 90 % de régression en quatre semaines comme ordre de grandeur du cours."
          ]
        ],
        [
          "Entorse du genou",
          [
            "**Repères CM6** · Ligaments collatéral médial (LCM, ancien LCT) et collatéral latéral (LCL, ancien LCF), croisés antérieur (LCA) et postérieur (LCP). Le cours distingue élongation, déchirure et rupture isolée ou associée (ménisque, capsule, autres ligaments). Torsion, craquement, gonflement, blocage ou instabilité : examen. Pied froid, déformé ou insensible : urgence.",
            "**En attendant** · GREC et aide à l’appui selon le tableau. Le cours cite 10 min de froid 4 fois/j et un repère de réévaluation à 7 jours après le bilan. Vérifier une consigne d’attelle articulée (angles et durée), d’immobilisatrice type Zimmer ou de cryothérapie type Igloo selon prescription et phase. Les protocoles de chirurgie, d’appui et de retour au sport sont personnalisés.",
            "**Priorité de révision** · Le CM6 indique qu’un cas d’entorse du genou est peu attendu et souligne surtout le rôle à la délivrance d’une attelle. En cas d’œdème, le CM discute la contention sans ouverture rotulienne selon le dispositif. Ne pas modifier les butées ou substituer un modèle dont les caractéristiques s’écartent de la prescription sans vérification."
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
            "**Reconnaître** · Rougeur douloureuse après frottement puis poche de liquide clair ou sanguin, puis parfois ampoule ouverte. Chercher nouvelles chaussures, frottements répétés, plis de chaussette ou transpiration. Prévenir en corrigeant la cause, avec chaussettes sèches adaptées, protection siliconée (Epitact, Scholl) ou crème anti-frottement (NOK) sur peau intacte.",
            "**Ampoule intacte** · Laver, sécher, couvrir avec un hydrocolloïde adapté. Éviter de percer de routine. Pour Compeed, presser les bords sur peau propre et sèche et laisser se décoller seul, jusqu’à 7 jours selon la notice. Le CM donne 2–3 jours comme repère fréquent. Retirer en étirant le long de la peau, sans arracher.",
            "**Ampoule ouverte** · Laver à l’eau et au savon, rincer, conserver la peau du toit si elle est en place et protéger. Le CM évoque une chlorhexidine aqueuse selon la situation. Demander un avis si rougeur qui progresse, chaleur, pus, douleur croissante, fièvre, diabète, neuropathie ou mauvaise circulation."
          ]
        ],
        [
          "Dopage : réflexe à la dispensation",
          [
            "**Au comptoir** · Demander si le patient est soumis au contrôle antidopage et quand se tient la compétition. Vérifier la substance, la forme, la voie, la dose et la période selon la liste en vigueur. L’AFLD met à disposition une liste et des ressources utiles. Vérifier si une autorisation d’usage thérapeutique (AUT) est nécessaire avec les interlocuteurs compétents.",
            "**Exemples du CM** · Heptaminol (Ginkor Fort) et pseudoéphédrine : le cours les cite pour distinguer l’interdiction en compétition et les règles qui incluent un seuil. Vérifier la liste de la date et les conditions propres à la substance. Examiner aussi les associations et compléments. Le CM précise que la liste et ses exemples détaillés ne sont pas à réciter. Expliquer la différence entre un produit conseillé au comptoir et la vérification pour un sportif contrôlé."
          ]
        ]
      ]
    ]
  ]
};

  const sourcesOphtalmo = {
    ophtaEd: {label:"Ronéo de l’ED 1 · 27/11/2026 · cas 1, 6 et 10", url:"https://drive.google.com/file/d/1Fmtbo19RJG-FOt2mDC3G3s17s87BlKR-/view"},
    ophtaCM: {label:"Ronéo du 22/09/2026 · ophtalmologie et otologie", url:"https://drive.google.com/file/d/1_7MzvXmUCJ92EMt1cWlCdlRR2Ln2z6t9/view"},
    ophtaMydriatiques: {label:"ANSM · Mydriatiques chez l’enfant", url:"https://archive.ansm.sante.fr/content/download/44675/580078/version/1/file/pi-121120-CollyresMydriatiques.pdf"},
    ophtaHAS: {label:"HAS · OMA purulente de l’enfant, mai 2025", url:"https://www.has-sante.fr/jcms/c_2722749/fr/choix-et-duree-de-l-antibiotherapie-otite-moyenne-aigue-purulente-de-l-enfant"},
    ophtaOeil: {label:"Assurance Maladie · Œil rouge", url:"https://www.ameli.fr/assure/sante/themes/oeil-rouge/que-faire-quand-consulter"},
    ophtaConjonctivite: {label:"Assurance Maladie · Conjonctivite", url:"https://www.ameli.fr/assure/sante/themes/conjonctivite/que-faire-quand-consulter"},
    ophtaSurdite: {label:"Assurance Maladie · Surdité soudaine", url:"https://www.ameli.fr/assure/sante/urgence/pathologies/surdite-soudaine-que-faire"},
    ophtaBouchon: {label:"Assurance Maladie · Bouchon de cérumen", url:"https://www.ameli.fr/assure/sante/themes/bouchon-cerumen/bons-gestes-quand-consulter"},
    ophtaACerumen: {label:"Notice A-Cérumen · unidoses de 2 mL", url:"https://www.laboratoires-grimberg.com/wp-content/uploads/2024/11/Notice-A-Cerumen-unidose.pdf"},
    ophtaDoculyse: {label:"Vidal · Doculyse spray auriculaire", url:"https://www.vidal.fr/parapharmacie/doculyse-sol-auric-bouchon-cerumen-31620.html"}
  };
  Object.assign(D.SRC, sourcesOphtalmo);
  const noticesOphtalmo = {
    ophtaBiocidan:[60286556, "Biocidan unidose"],
    ophtaDesomedine:[62186241, "Désomédine collyre"],
    ophtaNaabak:[67658048, "Naabak unidose"],
    ophtaOflocet:[68399214, "Oflocet auriculaire"],
    ophtaCiloxan:[67901977, "Ciloxan auriculaire"]
  };
  for (const [key, [cis, nom]] of Object.entries(noticesOphtalmo)) {
    D.SRC[key] = {label:"RCP · " + nom, url:"https://base-donnees-publique.medicaments.gouv.fr/medicament/" + cis + "/extrait"};
  }

  const referencesParSujetOphtalmo = {
    "Œil rouge : urgence ou conseil ?":["ophtaOeil", "ophtaEd"],
    "Zona ophtalmique et kératite":["ophtaEd", "ophtaOeil"],
    "Anatomie et blessures oculaires · diapos 3–4 et 8":["ophtaOeil"],
    "Cataracte et fond d’œil":["ophtaMydriatiques"],
    "Conjonctivites virale, bactérienne, irritative":["ophtaConjonctivite", "ophtaBiocidan", "ophtaDesomedine"],
    "Conjonctivite allergique":["ophtaEd", "rcpCromabak", "notice-allergiflash", "ophtaNaabak"],
    "Lentilles : manipulation et réflexes de sécurité":["ophtaConjonctivite", "ophtaOeil"],
    "Bouchon de cérumen":["ophtaBouchon", "notice-cerulyse", "ophtaACerumen", "ophtaDoculyse"],
    "Otite externe":["ophtaEd", "ophtaOflocet", "ophtaCiloxan"],
    "Otite moyenne aiguë purulente : posologie à retenir":["ophtaHAS"],
    "Autres otites, audition et protection":["ophtaSurdite"]
  };
  const referencesParSujetTabac = {
    "Conseil minimal et interrogatoire": ["tabacCM"],
    "Fagerström et choix de la stratégie": ["tabacCM", "tabacED"],
    "ED 1, cas 37 · 25 cigarettes par jour puis retour à J7": ["tabacED", "notice-patch21", "notice-comprime1", "notice-sprayFruit"],
    "Patch : couvrir le besoin de fond": ["notice-patch21", "notice-patch16", "tabacEcart"],
    "Comprimés à sucer, pastilles et sublinguaux": ["tabacCM", "notice-comprime1"],
    "Gomme : mâcher lentement puis mettre en joue": ["rcpGommeNicotine"],
    "Spray buccal 1 mg par pulvérisation": ["tabacCM", "notice-sprayFruit"],
    "Sous-dosage, surdosage, suivi": ["tabacCM", "tabacED"],
    "Interactions et terrains particuliers": ["tabacCM", "tabacGrossesse", "tabacContraception"],
    "Varénicline et bupropion : reconnaître en deuxième intention": ["tabacChampix", "tabacZyban"],
    "Cigarette électronique et accès aux substituts": ["ameliTns"]
  };
  const referencesParSujetSommeil = {
    "Interrogatoire et orientation": ["anxDiapos", "anxCM", "edSommeil"],
    "Hygiène, agenda et TCC": ["anxDiapos", "edSommeil"],
    "Doxylamine · DONORMYL": ["anxCM", "notice-donormylSommeil"],
    "Mélatonine : distinguer les statuts": ["anxAnses", "anxCircadin", "anxSlenyto"],
    "Hypnotiques et déprescription": ["anxHAS", "anxDeprescrire"],
    "Phytothérapie et autres produits de conseil": ["notice-euphytoseSommeil", "notice-spasmineSommeil", "anxHedrine", "anxValeriane"],
    "ED 1, cas 13 · insomnie récente chez une patiente traitée pour HTA": ["petitEd1A", "notice-melatonine", "notice-donormylSommeil"],
    "Distinguer stress ponctuel et retentissement important": ["anxDiapos", "anxCM"],
    "Magnésium et produits à preuve limitée": ["anxCM", "notice-magneB6Sommeil"],
    "Anxiolytiques sur ordonnance": ["anxCM", "anxEtifoxine"],
    "Rechercher une cause et savoir orienter": ["anxCM", "ameliFatigue"],
    "Vitamines, stimulants, adaptogènes : raisonnement d’examen": ["anxCM", "notice-guronsanSommeil"],
    "Apnées du sommeil et jambes sans repos · diapo 45": ["anxDiapos", "anxApnees"]
  };
  const referencesParSujetUrgences = {
    "Évaluer et transmettre":["urgDiapos", "urgRCPCroixRouge"],
    "Trousse et traçabilité":["urgDiapos", "urgCM"],
    "Plaie superficielle, tétanos et cicatrice":["urgPlaie", "urgTetanos", "notice-urgBiseptine", "notice-urgSteri"],
    "Hémorragie, morsure animale, doigt sectionné":["urgPlaie", "urgMorsure", "urgCM"],
    "Brûlure":["urgCM", "brulureAmeli"],
    "Épistaxis":["urgNez", "notice-urgCoalgan"],
    "Hyménoptères : les trois réactions à distinguer":["urgPiqures", "urgCM"],
    "Anaphylaxie : stylo d’adrénaline":["notice-urgEpipen", "urgPiqures"],
    "Vipère, animaux marins et autres piqûres":["urgCM", "urgPiquresEte"],
    "AVC, douleur thoracique, jambe rouge, abdomen, respiration":["urgCM", "urgThorax"],
    "AVK : lire INR et cible":["urgHASAVK", "urgCM"],
    "Syncope, hypotension orthostatique, hyperventilation":["urgDiapos", "urgCM", "urgRespirationRapide"],
    "Hypoglycémie, convulsion et coup de chaleur":["urgGlycemie", "urgEpilepsie", "urgBaqsimiEMA"],
    "Autotests à utilité clinique":["urgCM", "urgCystite"],
    "Contraception d’urgence : délais":["edContraception", "petitEd1A", "petitEd1B"],
    "Oubli, reprise hormonale et situations particulières":["cuEllaRcp", "cuOMS"],
    "Reconnaître et utiliser la naloxone":["urgCM", "urgNyxoidEMA", "notice-urgPrenoxad"]
  };
  const referencesParSujetSport = {
    "Hydratation":["sportCM5", "notice-adiaril", "notice-sportHydra"],
    "Alimentation générale · diapos 3–4":["sportCM5", "sportDiapos"],
    "Crampe, courbature, contracture et lésion":["sportCM5", "sportMuscle"],
    "Tendinopathies":["sportCM5", "sportHASCoiffe"],
    "Antalgie et produits locaux":["notice-doliprane", "notice-sportDiclo"],
    "Douleur musculaire sous statine · cas de comptoir":["sportRhabdo"],
    "Ottawa et orientation":["sportCM5", "sportHASCheville", "petitEd1B"],
    "GREC, orthèse et rééducation":["sportDiapos", "sportAmeli", "petitEd1B"],
    "Cas 39 de l’ED · enfant de 11 ans après le basket":["petitEd1B", "sportHASCheville"],
    "Choisir un maintien de cheville après évaluation":["sportCM5", "notice-sportLigastrap", "notice-sportAircast"],
    "Lombalgie aiguë commune":["sportCM5", "sportHASDos"],
    "Entorse du genou":["sportCM6", "sportDiapos"],
    "Ampoule de frottement":["sportCM6", "sportAmpoules", "notice-sportCompeed", "notice-sportNok"],
    "Dopage : réflexe à la dispensation":["sportCM6", "sportAFLD"]
  };
  function referencesSujet(id, sujet) {
    const sujets = {ophtalmo: referencesParSujetOphtalmo, sevrage: referencesParSujetTabac, anxiete: referencesParSujetSommeil, urgence: referencesParSujetUrgences, sport: referencesParSujetSport};
    const refs = sujets[id]?.[sujet];
    const related = id === "urgence" && (sujet === "Contraception d’urgence : délais" || sujet === "Oubli, reprise hormonale et situations particulières")
      ? '<button class="btn ghost" data-a="fiche-ouvrir" data-id="contraception-urgence">Ouvrir la fiche Contraception d’urgence</button>' : "";
    const ortheses = id === "sport" && (sujet === "Choisir un maintien de cheville après évaluation" || sujet === "Entorse du genou")
      ? '<button class="btn ghost" data-a="fiche-ouvrir" data-id="attelles">Ouvrir le guide Attelles et orthèses</button>' : "";
    return (refs ? '<p class="fc-secondary">' + sources(refs) + '</p>' : "") + related + ortheses;
  }

  Object.assign(FICHES_COURS.find(f => f.id === "ophtalmo"), {
    source:"Thomas Petit · Diaporama Ophtalmologie – Otologie (94 diapos), ronéo du 22/09/2026 et ED 1 du 27/11/2026",
    exam:"**À savoir par cœur d’après le ronéo** · schémas de l’OMA pédiatrique (âge, dose au poids, fréquence, plafond, durée). **Priorités du ronéo** · bouchon, otite externe et OMA. **À l’oral de l’ED 1** · demander les signes de gravité et les lentilles d’emblée. Même si tu identifies une urgence, poursuis les questions utiles pour argumenter ton orientation. Cas 1, 6 et 10 détaillés dans la fiche.",
    informative:"Le ronéo précise que le traitement du glaucome par laser n’est pas abordé. Les chiffres épidémiologiques, listes exhaustives de marques et détails des dispositifs restent consultables dans les chapitres.",
    references:["ophtaCM", "ophtaEd", "ophtaHAS"]
  });

  Object.assign(FICHES_COURS.find(f => f.id === "sevrage"), {
    source:"Thomas Petit · Sevrage tabagique PH5 (54 diapos), CM1 du 18/09/2026 et ED 1, partie 2 du 27/11/2026",
    exam:"**À l’oral** · poser les questions clés, proposer une stratégie et une posologie cohérentes, vérifier la technique et expliquer quand revoir ou orienter. Le CM1 précise qu’un conseil ou une orientation inadaptés peuvent faire échouer le cas. **À retenir** · citer 2 à 3 signes de manque et 2 à 3 signes d’excès de nicotine.",
    priority:"**Savoir quoi dire au comptoir** · évaluer l’envie au réveil, choisir la couverture de fond et la forme rapide, vérifier son plafond puis convenir d’un suivi à J7.",
    informative:"L’ED n’exige pas le barème de Fagerström par cœur. Le CM1 situe les listes détaillées de contre-indications des traitements de deuxième intention au second plan. Les diapos restent la référence pour les repères historiques et les RCP pour la dispensation.",
    status:"Cours + ED approfondis",
    references:["tabacCM", "tabacED", "ameliTns"]
  });
  PRODUITS_COURS.sevrage = ["patch21", "patch16", "comprime1", "gommeNicorette", "sprayFruit"];

  Object.assign(FICHES_COURS.find(f => f.id === "anxiete"), {
    source:"Thomas Petit · Anxiété, insomnie et fatigue (46 diapos), ronéo CM6 du 02/10/2026 et ED 1, cas 13",
    exam:"**Attendu du débrief** · Distinguer endormissement, réveils et sommeil non réparateur. Évaluer la fréquence et le retentissement, vérifier les habitudes avant tout produit, relever les traitements et décider si le cas relève de l’officine. Le CM6 demande de vérifier le terrain et les interactions. Pour le commentaire d’ordonnance écrit, les annales 2024–25 (p. 3–4) abordent les benzodiazépines chez la personne âgée, la paroxétine et la réduction de zopiclone.",
    priority:"**Trouble récent et peu invalidant** · proposer d’abord des mesures concrètes. **Somnolence au volant, pauses respiratoires, troubles sévères ou fatigue persistante** · rechercher la cause et orienter.",
    informative:"Le CM6 demande de connaître les grandes familles de produits de la fatigue et de vérifier au cas par cas leurs précautions. Les formules exactes de chaque gamme sont des repères de dispensation.",
    status:"Cours + ED approfondis",
    references:["anxDiapos", "anxCM", "petitEd1A", "edSommeil"]
  });
  PRODUITS_COURS.anxiete = ["melatonine", "donormylSommeil", "euphytoseSommeil", "spasmineSommeil", "magneB6Sommeil", "guronsanSommeil"];

  Object.assign(FICHES_COURS.find(f => f.id === "urgence"), {
    source:"Thomas Petit · Premiers soins et urgences (132 diapos) et ronéo CM7 du 02/10/2026",
    exam:"**Attendus du CM7** · reconnaître les réactions locale, toxique et anaphylactique, montrer l’auto-injecteur d’adrénaline et vérifier l’indication et la cible d’INR avant l’algorithme AVK. Pour les gestes d’urgence, expliquer ce que tu fais immédiatement puis ce que tu transmets.",
    priority:"**Décider avant de proposer un produit** · reconnaître la gravité, appeler quand nécessaire, commencer les gestes utiles et surveiller. Les quatre cas illustrent brûlure pédiatrique, anaphylaxie, céphalée brutale et douleur thoracique.",
    informative:"Le ronéo donne les modes d’emploi détaillés de naloxone et les tableaux d’oubli de pilule, patch ou anneau comme supports de pratique. Les différents pansements s’étudient par indication et geste.",
    status:"Cours approfondi",
    references:["urgDiapos", "urgCM", "urgHASAVK", "brulureAmeli"]
  });
  PRODUITS_COURS.urgence = ["urgBiseptine", "urgSteri", "urgCoalgan", "urgEpipen", "urgBaqsimi", "urgNyxoid", "urgPrenoxad"];

  Object.assign(FICHES_COURS.find(f => f.id === "voyage"), {
    source:"Thomas Petit · Le voyageur (45 diapos) et ronéo CM2 du 18/09/2026",
    exam:"**Attendus du CM2** · Choisir la protection antivectorielle selon la situation, connaître les durées de poursuite de l’antipaludique (7 j, 3 sem, 4 sem), distinguer les vaccins vivants et raisonner sur les horaires en voyage. Appliquer les posologies à la boîte exacte.",
    informative:"Le calendrier vaccinal détaillé et les tableaux d’équivalences servent de supports de préparation au semestre suivant. Les recommandations par pays sont à vérifier au moment de la consultation.",
    status:"Cours approfondi",
    references:["voyageDiapos", "voyageCM", "voyageHCSP", "voyageTyphoide"]
  });
  PRODUITS_COURS.voyage = ["adiaril", "voyTiorfast", "voyImodiumcaps", "voySmectalia", "voyAquatabs", "voyMicropur", "repulsif", "voyMercalm", "voyNausicalm", "voyNautamine"];

  Object.assign(FICHES_COURS.find(f => f.id === "sport"), {
    source:"Thomas Petit · Pathologies du sportif (46 diapos), ronéos CM5 du 22/09/2026, CM6 du 02/10/2026 et ED 1, cas 39",
    exam:"**Attendus de M. Petit** · Cheville : localisation osseuse, quatre pas, âge, critères d’orientation et gestes GREC. Lombalgie : drapeaux rouges et maintien de l’activité tolérée si pas d’alerte. Dans l’ED 39, l’enfant qui boite est orienté même s’il arrive à prendre appui.",
    priority:"**Avant de proposer un produit** · Dater la douleur par rapport à l’effort, vérifier le mécanisme et l’appui. Repérer lésion aiguë, fracture possible et iatrogénie. Choisir ensuite le geste, l’orientation et le niveau de maintien.",
    informative:"Le CM5 propose la check-list de cheville comme aide de pratique. Le CM6 indique qu’un cas d’entorse du genou est peu attendu et donne les références d’orthèses comme repères de délivrance. La liste des substances antidopage se consulte.",
    status:"Cours + ED approfondis",
    references:["sportDiapos", "sportCM5", "sportCM6", "petitEd1B", "sportHASCheville"]
  });
  PRODUITS_COURS.sport = ["sportHydra", "sportFroid", "sportDiclo", "sportLigastrap", "sportAircast", "sportCompeed", "sportNok"];

  Object.assign(FICHES_COURS.find(f => f.id === "attelles"), {
    source:"Thomas Petit · Pathologies du sportif, diapos 19, 28–29, 32 et 34–41, ronéos CM5–CM6 et notices des modèles illustrés",
    priority:"**Avant l’essayage** · vérifier l’indication, le côté, le maintien attendu, l’appui autorisé et les réglages prescrits. La mesure et la démonstration dépendent du modèle.",
    exam:"**CM5** · distinguer strapping, chevillère souple, stabilisateur à coques et botte. **CM6** · retenir les différences de maintien du genou et vérifier les consignes de délivrance. Les photos illustrent des modèles concrets des familles du cours.",
    references:["sportDiapos", "sportCM5", "sportCM6", "sportHASCheville", "orthoSubstitution", "orthoImmobilisation"]
  });

  function encartCoursPEC(id) {
    const families = COURS_PEC[id];
    if (!families) return "";
    return '<section class="fc-pec pec-reading" aria-label="Prise en charge à l’officine">' +
      families.map(([title, items]) => '<details class="fc-accordion fc-family"><summary><span>' +
        esc(title) + '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
        items.map(([name, paragraphs]) => '<details class="fc-accordion fc-condition"><summary><span>' +
          esc(name) + '</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary><div class="fc-detail">' +
          renderPecBody(name, paragraphs) + referencesSujet(id, name) +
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
  "ankle-shell": "data:image/webp;base64,UklGRoQOAABXRUJQVlA4IHgOAADwTQCdASpoAQ4BPkkkkEWioiGRGdysKASEs7dwulCIzW66b33xubW7oifPt+dvO1/kfVf+mfYE51/mE/cr9dPeX9G/9y9QD/D9Sz6D3l0+z7/fv+1lNnhv++9qX936Mb2bnBZX61f2G/KeQn+K/HLzx9VXqBepd3bAB9O/+N+ZX9e9FX+o9APqB7AH6P/8P07/p/in0AP5f/av+T/dv8B8JX6t/wv9V+Wfsa/K/8R+z/wE/zX+p/sJ7bXqO/dz2LP1b/+wppECdESXYSWN1rG61jc5VyNhxx5o/f09krcJY3WsbrWNzmUtpJJ5YI79KKWhelDg2y9OnDLFXoGUmGknX+Ohv/9ugksbrWN1rEACUc774Tci/FpyYtcrynsOm3nC0Ltn1BD6gh9NKpmIqMhhNaDWHJ+f6nF7oh19AO1gZenThoiS67ZLhExuDAZ7HCIz3+b3fapnVyRAnREl2Eg26j+KdsSpzgQfRFN4kuwksbrWNVu4VF8zsxcuEMO+fAn74zIclicx9svTpw0RJczLEDKz7ZFbj2/WqfXqHNi4WWfgclRnCdDj5nq8OToiS7CSxrRgBWk33xPh6FgMV772CiuoJgH4VTzObNJGxiAXydi0Sy9OnDREc/hBBCCifmTsJUllCWWEq/6RcdHXFdEqHSPRABO3Llvt/lkVePcOeRzifmkALMNESXYNjqSn5bjQ3mjVATVQe70vGflxrX/0eVaCkWVonrK/KXD6hT4c0qg9JzjfYdDg2y9NxELkmfbz+QXZNPCfEOLbuW0DX+wyX3gyCFwksbrWN+CoIfUEPqCH1BD6gh9QQ+oIfUEPqCH1BD6gh9QAAAD+/7JFhx7cAAGQxViEwny6CAROFAIPW1U/7CpOPMkx22HFN5/InlS7vRdn+mJCK5X2s5eV92G0wzGGKJk4yU2HNExH1/OVsCiSWvZbTcX/SGKBHTtPrKFJPOC0jGdx11XmuEnKdf/2+SL8Nlm6b2NY3AXMWMeV6vwAn+1iUJzJgHdhFeAXhnhxSDtTrgEK0x/JD9gUZ7LQSrXhvjlS9Ycvnxi+gK2yFcyCy8fW2lKTl3yy9JafPH/+VmnxiH1Zf6wxeTPZ8HUCnit1aMJzYXZ7BScYHqH0nHKw8Tl5lS4wSEY0A8zIAuJEhgS0KlN0IlYGzdBjbF4TVUjvgP31COVGMjzhaOtZD+tN+ff8vcfaTHjE/1i7pOxcy0nk/vXntTOK6ss2jCb8Pngx16nFbpcWZBS52igVWySv/5+0Axwh8hefU2mhCDFMGsw5X/8xsapwut/xky2UgYQ/DVjlcbSiM3hYzDJmbfWlB/S5bJajBk7kyGUUXOa6m8hILAA0LV+jlldynkDK7PDZfZHLP5jwy6Gk/yqsn7IaAjC1GITR+6Kd/wrSJLamkMe4kfCTFMkcqt2iz6TSdcTEZdRFmoeAlZrwYCfhOsAP5GLGArt/4aamDDW6NagL68dn6MnzcvGG6UpzErn6NButCzWHNHdVl68SWj2b08SYtvGi6zS0XyrGLEurosq/h0WJKTC5YCR/HYWPDsokSIuC8/F0Hjb4+hEb/SEmmn0vKyCvKLqIECLO2124eXS9XZoX/QOs1BxxP6VYxnAYyajmE3kzdctihUNJoOw+qZq1nML4mEUc+jAJX71J4W1CpShjCjsf0WF9iIJtQRyXBxQAaMiKfn1wtF8h7hrXnRPdDfbmcWn3FhvG0s1+2ITwIjxnc4Y3HXjxT2jTmUNVFhg+2k/8rIPlwRFgX0W5XqIOJolu3heukff/p0bvC18DQ2l2KHwic+/9253lEe37g25fLYu15/R/iRzdAjpbZXuuSy339mRNgW2XOhcRlVW8h0JzinbTsBiSpNxFayhR/1VfnnP+zlNQvx/gi591VcCaAzdZiLHd91470QzciNOwwmzygkRg5JJN5e1Hhd8lBVr1HghjdBzKVEJOyTB3PBCAWQt5/t0QY6/ctYBdN/eBq2Z8MTKzDuS6T00HCTS56atkIZKGkXNey84fnOlWWXyjvrBPX6komkvgS7NKgFaxI874URn19A0e5KY1fBanulUme7nT7Wu851xh8VsbitT94s+lq9jC9LpKjmjOFPvmXH2KZkuvDhVho2pxGSADOzCH6YI/W2tidv3NdQC5w5SNRYVGxnbexELOgnq9B+Fp1Xj65oQV70+lAghvClXRQ2CGsWTgtJ2z3NJ8ZTYtNGsoEiaZ2TFFUl+Au67Tumj91hhbuwvh9QHlswypPOuvJwod9ACKkN0TOVtVZ8TFQzYTpON5VvOY7kOP7/UHQeE23zxkhgdya6MiuqO/Kf7qB+Ew2rIssSUJYmLwTzeaF/sgRV+GJOms/re0fgSHzimS2fT7lWQZMLhdo5Ul0T9JjaW58wrd4yB+N1r7FkOjy+XdShymff+A0K0LcQh6kqg3lLG8XXGHGf1taeWQqwOtpPS4JUUFvrxrYnkPiwR8x0zwN/2V7JMItveZ1CKE9AL/OZmw+luS8p8VEswCR//HpPh7BfGEsLR4htcfTY+iSvpjDpILz5HiZsTFtOMlCGwp8FLLORVIjG+X2ILddB4MVFggQwAmhzw8wrVhviwj11S6jnCS1P4v++NVrqnl/kjOnDvxYZtUkHmG19V8H5b1qlvdSSQuqTJG0r4HVRm6y6Jq+T2tHub5H3g8M+MH2sjY29o08PCKU0WPrGp4UCIUb0mY3supG48RycKWHn/ZBZT9e/tP7V/GT0jg++X3PKNMUk36WejuIOQew7p6DgbyKVHXqGZsnXxSHVyRr5N7uxezT7zn/AmNCjyg3OSkrJekTfQCAH8k+9ctf7tosVidvt0CtiXsGLe8W/e+3Ziid73JKHe4rKpDAYQgCdQaGtszlXsmNxPjTam0slE/idsCBaFUT3NSUYVUNx1j0NX07cMB0HhaT84flctGTlXwMcJCuWFIRZY05kcSSluvzj6TS9MIHUmrtm4Wk+XhgLeaITX/X6huAdL4VCCeIlu//PuEBVDEFURo1avF5ILn+CNZSk+ll6qlTqYdtY7ioCLDtsNgupfWQnoi7KPDSGt2YJWSvZlnN1dloUnNxMbTriToFdYDMgSnSq5SIuhpzrPKli32NdvxHHE+/PgWK8yZYkfVIV2BD4enmdMTpLjwcAVvrLCRpeYMFZa8+XPvCeO11isXEPpXYyonrH8ug547OZHYswI3sx3sj1CfD+PSWlAOgLQ8Br7idfqk0ESVYyUfRsI9ONfI8aM3CGdvxw7D5JaSkMRZpNtQrpEyRD8af5DgRfPCEQ+BehL2z62ldJQN84B9vP9p5Z+MKaUF5tQCepngTmpKXsH6TdtMQEqcmbMn9hnD1qm58uMCQmif/zAWN3DEI7zDrs+v+e/CtVJAWpu1G8BgbYEbrz4S6TuVX8vFS6l1pRnMvISS8THEbyKekGegVGdTGABHigZmMEsvA9bv/Chj7nBMMQFoLhh/Eg+MgE57o6xYA/eGWomI1RqCGaK4UfFLVaC8siTuPpjG3mrsNsJhj1g3nTnHoSceHfV959/g4mD/qDM6tB4JAILFo+4t57Wu9GnyXp6gC9TEhZhFWv4lpJvmhon7hFlfdHYcbmD5M/4GP/KY7be+mZGd9MVubhqIVuLdQ3iltQoVNmK+KvUUZNvw5gxtPJZek1JsweheuWfNSFPqKKMGO/hPBVyQ4lp3cGje+ZO1+EccEXsplSFn8CmFtcZuFIhwygC0cms4a4CT5+uCdVhpv7LISmQf0UynbCclE0sp60Y5VyNpmFyHfab/0NX6h+hbwiUCEvOHxskhSt0koBgsImHensLhMZQ9txNMNDnlFR4sVWZRx45KIVzrmQWBH8TF8sayoBNusID4qgJYqprh4+KSu0axiV9SCrEvntyvEE9j9g/xPkKZxm7yW11Tv3zlipYOo7FmBG7SwI5nUy40ONpeQkl3EWDwK5ncaNMFWnfDki3dH/jDeDpTLruHR+xhbLOnf+7ZUXvsghq1f20DnlLRuJmqt6x0pJtSBHW5nkoAw0/0GbwR4WBIyPxe8lVMSD/Pi5kX5iAXQulyoffHUh1s43I5bJqH5EhKw0NMlshsfdux1GJZQKIQtSJ1djlfmRVyxC8l5oP7+uGkkaFt/jiCF+1VC5M1bXow+oIJ1TGpF7sES869PDIhv3UZZPn2/Qh+sPva8hy21k37tgGo+XnOUet/5VE59sf8JhsO3rCcftwr2epaOVnTxlEi/TRmQtpGE5znSzA0dNK2NHKDLOo11Ctf/gPv+BKZFGA3XZmp/dadM6DdMSHsBz6fsYj+Zm3W7tNcg+Dpoehe8yfELVevPBMwYWdkDkPEvG8Nan/j9hsff0RILkCp8X7bkeI8XcDxqIfBxML6sJyKWNq1ffV8A53NuZlJWPn67JVvWmqPPDARry7B4P+WIeo3vJ/3dqpxdkFmtCEamlxROzU1Ndq9eXlgdhsndAsF+3yXXr4a/FdQgs0K9gkEPV6kBf8SO5hXmRt+uL0KS/9nYVoFjob8BsQsgpfMOQA+l5a8u+SriK9EerlvRAiT6BSh36aX+wWD4PaJCXUBKB3cCDxPMjWrXmi1PpYUSp7a/Z8meYw95Cx+zFRB+izGo85+L6kKzzq5BeHCsUrWaR2JlbrmiiMtBmaEIqmZedpK4tGXmlwYDE/NBJbeAOCdvYASzU5pHG4Bt1NV2Ofinx2TCWSIb3T78d/L1pAU/xIqDYl0h/pDYGpMM6eAZcqPFAtYchMIHiWu2Si5LQ8R9bDLD3W5DL8N9CgA/Rk0hW6B7Y1pzRIfsGhLT8IbsimsStF7HXjvObT87a1RcZXcsvSafQJ/uwOGwEKaBRr0suFCWn85RuV4e2ZeGvx2/DfplIeRJMgWi5qvaj6KL10PqXsRCnkaz9jTybb3xEQL+ddlzdZiWbEXT7WQAAAAAAAAAA==",
  "walker": "data:image/webp;base64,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",
  "warm": "data:image/webp;base64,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",
  "compression": "data:image/webp;base64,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",
  "stays": "data:image/webp;base64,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",
  "knee-strap": "data:image/webp;base64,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",
  "patella": "data:image/webp;base64,UklGRiQLAABXRUJQVlA4IBgLAABwRwCdASpoAQ4BPkkkkEYioiGhIdMZEFAJCWdu4XYBERtb2vv+bj6gi3vreTfRD6M/8P6W/pt9DfmA81f/netj0AP6f6SHq4+gb+0HrVer3+5GUk+Hf7x2lf2/ouPL3styqHqPtV99/Mz1N8JeAF6w/029KgC+mX61eQN/HelPcUf5L+f+vP9q/y3dp9gD+Kf0H/bf3D8w/pL/VP93/ovzX9k35T/bv/B7hH8v/o//e/wPZd/bv2D/1j//Yhh3n2jq1XOJp8riafK4blSJTcz29O53O5htua8THFKCgwQ7z7QwlO765toYPodHyT+Jp8riafKdx3ZilhIKW3NN6kWjq1XOJp8pq+v+kmzyxmtRdpf6lqm0dWq5xNPlPAEYLn6Iin4u4dO+sE8ivUdWq5xNPlO6a0z5M233+s4Kbhk6SM9pMLBh/+lBgh3n2jqxldxg4HH9Lv3hLX86m5vRRd6ABlwx44zKlYwcmMzfEtP5DvPtHVqrY4W3/tBSLC0bJfCoytBt21A/LhTXeSMGz+kpp8riafKbYROqgwEAIwF+tWCIV2QFJLAgDXQIUkmZ1d5dWWa6wmyuJp8riaQTuj3Fz34N+duzguQwS5d+CNy0CM8+Jp8riafK4crrY8uCHUbxFZiGrNKafK4mnyuJeWiYTp+26UQxyd55FPvPtHVqucTTwvappDrQRmdqlL5QUGCHefaOCQSXtDNSWUfZxgYId59o6tVdOhp6izVYrsPgldirsFvlcTT5XE0+V3SjSoOrVc2QAP7/0nl+iB88ACxc82Ky/nvu2X8rdipGJgco0+/BMn68SjbUtSJJcM+8SmispM7FQfU/UQUPEHwTlWnH9HrAxEIsd7rf/NUXn+X2thg2zKtz1HdFuLL45TpfL4f8EwtCNKGANlFuhzzQMVzfIeX0aHeYAEu0+Lk6IBjaSZUDn8fwCsV4cgi1YN+k7UeLyaoHv+xg+SW5NZeRfgN7Y1WKlnHSr2GimEplhSK9ooCN2sCEud/n0onSpMGtKHFDki3W3VJuupLsA9Dtb68Xq+IuoUj02blm3kxvnFkJIE5PkLqLNsxdpZeQaGaXGtQQMzQD6Jc4R/o1Ed3nkUxPl74BbqPPA4UAR0abheB8s2Y13O0cpRPbIYqm6dnVgLnBQh/uKEKedzWdpkv2Yn4HEnhqO5cCwRbpmJOgee3gLKLITfsMvfj/9VPFYvymW4CKpTs4RvVH/3dELDbioOxLyQK1E0DuJtQvXK40pBt1eqt25P2UB7loRlRn24UQp0vISzS7YWzHG37sCVCgiS29vxBhQRlPhB/6dXlrgDoLVq9xvIAGTBKACq+x/it8yAkj14Vu9pniUwRz7Jgpj2GYHQZ98zhr5ocEa+jc0YO0JQqeSP9zQqTJ6RWst0Fy3SHebZRuONsZ+Euh0X4j7svuTCI0kBbOM2NJOWNEcV/63qRKOSzHL+/q+LP/POxEcPP4QrLTvOlgWaeejI3qTNYVXN8341SnvIIKdfptFV6ejgnQSb6qRgkd2Ass9bpTXwFrJnIJMbi6vGu+5vigkEyWqjGEVkO/UtkBbn4hixkQ0/XxJJk6NNEKLpjcJEtJb9bgEO+EGW/e4IkRrk2sPFa6+8xqlvXjPjBubqOwgpKElEZ4C+HWyO+6+UARuxQvtHpdDyLgFfKR02GQ64+QX9i8LPMEINN7Fyl01/w6bZJVH85Iro3jeR0C+4Cc9f6Z6H7NIl2cNHiQIbearor1BCHOCa/2/vOGP/06hQTgJsHnLjboh+YKy9DXS/lN12AaxABtbs5peWrvmblEWrNHVj7RWgdfZbi7ZIvNpQ5l3yz58TUPpntJ8MdYkRHLIGdbQg7ocAl/2CVjLxWTRdaqV9HO+Ot1JjnpdSZRLQ92+3vKwY1qbdxMKCFMfwx44a+9tVcOP70VIUQceTYbwEh7ctFDaHlAnDMiEwZso41aofjIGW/xw5HQo6KgET5QvMl+xDD4YAHUytdZnV0yKUt+rYVfQTu+lOC2DzdsD5IJJF0TXoXIDjc3HXv33DGIAfI5hmY3y5L6nZ5wyiZKIjL0Rtpx4fdcVSY5g5qkzaL/EBa2A3hIVoDvhz3CDGcK2P7/kfNcwgXNKYV6mRva7BcUAu3M99ifJ6vwdwtBCiLALOz56wXDQhQsKSUV74D/2n44F7bre6v7XWMuGRNxFSXxPdL233SRgUjMjch/7V5EJ6y4ZJSijytJ9Ku1iq7iUn/zVfS3m0Wr1zxZjwZFCw9tQq6HN3MANB7RtXCV75l1PYTkfjUfXI+HxFLeVYMaUDI3Mw+YfStSCrP+Ay8AJOgI+Szm9QN3HcPu1jt5X68o44lfn1P4BnPcnXf44gsBM9Ctg9FPf6FZ7dD6b5GkxoDGItNySjIlwPypf8w2lDxSR2SgWwuYwEjkSfvBPTL8ZMR5Og4qyrSeaa1L8fBiTaUf3eHY1rylAycFbS/3OPzsMt7brj7y5xZ62MFdZ9jFT8AGQtJuGt4lww7p5/1k71ehECUq6G3gzGXR79mOs1dxuZCn30JCsixTiJmafgq0Nv1+/I3XXk8ndj81lShhUM/2SRi8xhvtJJhYY+hKyCIK8/nkhFu4rcXkxYEfcQ2tteMTuThUww9ys4v+vR3P9Qk3VQPazz84FhId1udjtHiLjPLoWt5yJEwY9yPhobrJzAZw6p68XDZoeHFXNyWGqL5X/44IuBZWmJ1w41LWtfJRTIEPXoYWVXHZsxW5Xrn0hQL6sjYjiG7iTnXzM//xMMyGxUPxm+svjOmEFxp5Ga6h+FTNvi2iBIkXx0Ged3dYOLDRoCdhJiWUyFrBwr30KejvbVCVp407ub4ocAlr94Sc1QoMFE6hMmRGjc5Ki3uRSyTvx/1kMgj+5roUptF6/CWpiLmEpyz2/+RVgQuBRXfegPuPkYRjtf9EaQ+inG/fNZpR/BZNIl33f5ggPVmm1QiCzontnlIF7CE7UO/kSg1t41ZOXY8OjLPCndHZWqzCOC2CM4gGsjcIZ4hvCzEMdOqHpaDiMkaVn1HwYJPy/Gs+SaefMyboOpC7f7eqh1EP/8S/ryQRyAuXfvDkT6MRK4dYoro2pS5X1TxT+c7dYCxkLouCG4X6q19+l3jfA9rfed4Dnh87Ok87guPvjtqcW0AMqilxV9ZDvzQnxrMBQys8q78TNTgCTqkv1Tmn7gnEW2sjwUZZXWVtPqwQOiVabxLlocpUBA5ElcT+BAGeTAU9FuZ52HCgsBWdpqFK8UDk0C3vPRmNE1U1X9ldQZoeTWvXCq2ZGgGeQFVYY4IcANha/yE8uMxHzB/in3EuAkrLEn/6AEwePiiWdyXEnc0Q/qrOJCxaIqX41fZHM/inku5GcUSeZRwjr+EMXxRzh9FkFyKhazuLDKZVRfnHFn/UcKEaz8sueC7grdmSyF6GyILF89EBlm/6AZGMMI4n05ptjbbkLZXGhMtK8G/O38Di2S7N0G9hbK38JJWO90Lxa1Seog/hWl8awkFmwYNXG2q/u73VivxcsBl7uzf4xOQ+IwB5wj/gfN7J9DV01lc6UD4A4ZK/KcCZfG6G+q9rWAlpvNUWPaRvc5VEd7UKMQaQPG1jcHSKZNZKXmFyg8oimahwVArthlTQnJlTRQSLjPAADA31sP6bNBoPXmtcaLySYJiC0d5AXitpQKAcI9+n1z0Nr3mOClSS3nmWzuqOFnfMo4bkvBtNc5TFcZK8UnWpP1ecDCIlvWssDUN4mis1YsJOLLLU92+9teqWpBo8PlC0dOGP99h4KjAAAAAAAA==",
  "hinged": "data:image/webp;base64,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",
  "zimmer": "data:image/webp;base64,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",
  "frame": "data:image/webp;base64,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",
  "cryo": "data:image/webp;base64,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",
  "elbow": "data:image/webp;base64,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",
  "back": "data:image/webp;base64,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"
};

  const ORTHO_MODELS = {
  "tape": [
    "Hartmann Extensa Plus · bande élastique adhésive",
    "https://media.pharmaciedesdrakkars.com/media/images/products/hartmann-extensa-plus-bande-adhesive-elastique-hartmann12-1702979040.jpg",
    "https://www.pharmaciedesdrakkars.com/extensa-plus-bande-adhesive-elastique",
    "Choisir la largeur selon la zone et le montage. Vérifier la peau et l’adhésif. La pose se fait par une personne formée sur une cheville évaluée, avec vérification de la couleur, de la sensibilité et de la température des orteils.",
    "Cette bande illustre le matériau du strapping. Le cours distingue bandes élastiques Extensa/Elastoplaste et bande rigide Strapal. Une bande cohésive de compression douce dans le GREC a une autre fonction."
  ],
  "ankle-soft": [
    "Thuasne Ligastrap Malleo",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695esrrah55u83nrqo%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/chevilleres-et-bottes-de-marche/ligastrap-malleo",
    "Mesurer le tour de cheville selon le fabricant. Exemple sur le tableau de Ligastrap Malleo : 22 cm correspond à la taille 2 (21–23 cm). Centrer le talon, suivre le trajet des sangles de la notice et essayer dans la chaussure habituelle.",
    "Le nombre de sangles et le tableau varient d’un modèle à l’autre. Vérifier que le patient sait refaire le croisement et que le maintien reste confortable en mouvement."
  ],
  "ankle-shell": [
    "Aircast Air-Stirrup",
    "https://www.enovis-medtech.de/assets/a542a62c-1309-4c05-a649-b6845019363d/web-neu/AIRCAST_Air-Stirrup_Produktbild.png",
    "https://www.enovis-medtech.de/AIRCAST-Air-Stirrup",
    "Vérifier la taille et la version du modèle selon la notice. Aligner les coques de part et d’autre de la cheville et centrer la sangle sous le talon. Faire un essai en chaussure fermée si l’appui est permis.",
    "Les coques freinent surtout les mouvements latéraux et permettent une mobilité dans d’autres plans selon le modèle. Vérifier les points de pression autour des malléoles avant de laisser repartir le patient."
  ],
  "walker": [
    "Thuasne LigaStep Fix Walker · version courte",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695ezi179s5iqafs5o%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/chevilleres-et-bottes-de-marche/ligastep-fix",
    "Vérifier la hauteur demandée, la pointure sur le tableau LigaStep Fix et l’appui autorisé. Placer le talon au fond, centrer les montants et fermer les sangles selon la notice. Contrôler que les orteils restent libres et vérifier le chaussage opposé si la marche est autorisée.",
    "Si le prescripteur indique décharge, appui partiel ou appui complet, faire reformuler cette consigne et vérifier que les aides à la marche sont adaptées. En postopératoire, confirmer le retrait autorisé et les soins de peau."
  ],
  "warm": [
    "Gibaud Genouillère Chaleur",
    "https://www.gibaud.com/sites/master/files/styles/paragraphe/public/2021-11/gibaud-genou-genouillerechaleur.jpg?itok=Aln4uZ6M",
    "https://www.gibaud.com/produits/genou/genouillere-chaleur-gamme-conseil",
    "Mesurer au repère du guide des tailles Gibaud. Centrer le manchon sans plis, demander s’il gêne la flexion et vérifier la tolérance de la peau.",
    "Le modèle en laine mérinos illustre un usage confort. Un genou chaud, rouge et gonflé brutalement, bloqué ou qui se dérobe appelle une autre évaluation."
  ],
  "compression": [
    "Thuasne GenuAction",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695esoshbobf5ftxfr%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/genouilleres/genuaction",
    "Mesurer la circonférence du genou selon le tableau GenuAction. Enfiler le manchon sans le rouler et répartir le tricot autour de la rotule et du creux du genou. Vérifier les plis en position assise puis debout si autorisé.",
    "Dans le CM6, si le but est une contention sur un œdème du genou, l’exemple pédagogique est un manchon fermé. Vérifier le terrain vasculaire et le protocole postopératoire."
  ],
  "stays": [
    "Thuasne GenuPro Comfort · exemple à baleines souples",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695esskwn7truhhjky%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/genouilleres/genupro-comfort",
    "Repérer les baleines souples le long du manchon. Choisir la taille sur le tableau du fabricant et vérifier qu’aucune baleine ne crée de point de pression à la flexion.",
    "Ce modèle possède aussi un insert rotulien amovible. Une même genouillère peut combiner plusieurs éléments. Pour reconnaître le baleinage à l’examen, regarder le renfort latéral souple et son absence d’articulation mécanique."
  ],
  "knee-strap": [
    "Thuasne Ligastrap Genu",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695ezr7sij8388ikwh%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/genouilleres/ligastrap-genu",
    "Prendre les mensurations de la notice Ligastrap Genu. Centrer le tricot sur le genou puis montrer le double sanglage, sans traction excessive ni pli derrière le genou.",
    "Les sangles donnent un soutien fonctionnel. Faire refaire le montage par le patient et vérifier l’appui et la reprise avec le diagnostic. Un dérobement récent ou persistant demande un bilan."
  ],
  "patella": [
    "Thuasne Genu-GO Silistab · version fermée",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695eziqqjx1ui7q8sy%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/genouilleres/genu-go-silistab-version-fermee",
    "Pour ce modèle : mesurer la cuisse à 15 cm au-dessus du genou et le mollet à 12 cm au-dessous selon le tableau de la marque. Centrer l’insert ovale autour de la rotule et contrôler la pression en flexion.",
    "Le modèle fermé permet de voir qu’un insert peut être présent sous le textile sans fenêtre. Vérifier le modèle si le patient a une instabilité rotulienne ou un œdème et examiner le genou s’il est bloqué ou a subi un traumatisme aigu."
  ],
  "hinged": [
    "Thuasne Genu Ligaflex · version ouverte",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695ezx3rbwri5y5zjw%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/genouilleres/genu-ligaflex-version-ouverte",
    "Vérifier les mensurations, la hauteur du modèle et la position des charnières selon la notice. Ajuster les sangles, garder le genou centré et contrôler les plis et pressions pendant une mobilisation autorisée.",
    "Une articulation peut accompagner le mouvement. Lorsque des limites de flexion et d’extension sont prescrites, vérifier que le dispositif et ses butées peuvent les respecter."
  ],
  "zimmer": [
    "Thuasne Ligaflex Immo 0° · immobilisation en extension",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695ezwcxz9trr8i5ca%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/genouilleres/ligaflex-immo-00",
    "Vérifier l’angle demandé. Pour Ligaflex Immo 0°, choisir le tour de cuisse et la hauteur (40, 50 ou 60 cm) selon la notice. Disposer le renfort postérieur et centrer les baleines, sans sangles sur une plaie ni point de pression.",
    "Ce modèle maintient à 0°. Si l’ordonnance indique un autre angle, confirmer le produit adapté. Expliquer le port nocturne, le retrait pour les soins et l’appui selon le protocole du prescripteur."
  ],
  "frame": [
    "DonJoy Armor · cadre rigide articulé",
    "https://www.enovis-medtech.de/assets/e69550c9-a5cb-4055-bd88-88b9c86c168a/web-neu/DONJOY_Armor-CI_Produktbild.png",
    "https://www.attelle.fr/orthese-genou-donjoy-armor-instabilites-combinees-action-courte-p,276.html",
    "Vérifier version, latéralité et tableau du modèle, qui peut utiliser tour de cuisse, de genou et de mollet. Centrer les articulations latérales selon la notice. Confirmer les butées et le protocole avant le réglage.",
    "Cadre et sangles guident le genou en fonction de la lésion. Les butées sont une consigne du protocole, à noter et expliquer au patient. Ne pas choisir un réglage à partir de la seule photo."
  ],
  "cryo": [
    "Igloo · attelle souple de genou avec poches de froid",
    "https://cdn.sport-orthese.com/img/prod/2104/10316/attelle-de-genou-cryogenique-souple-igloo.jpg",
    "https://www.igloo-cryo.com/produit/attelle-genou/",
    "Mesurer le tour de cuisse environ 15 cm au-dessus de la rotule si la référence choisie utilise ce repère. Montrer la housse protectrice, la pose des poches et le réglage de la pompe selon le modèle. Vérifier la sensibilité cutanée.",
    "Contre-indications et durée selon la notice. Le fabricant cite notamment troubles de sensibilité, intolérance au froid et troubles vasculaires. Si engourdissement, pâleur ou douleur croissante, arrêter le froid/la compression et faire réévaluer selon les signes. Le rôle premier est la cryothérapie compressive."
  ],
  "elbow": [
    "Thuasne Epi-med · bracelet anti-épicondylite",
    "https://www.mtm.ca/cdn/shop/files/825adb51-299a-ec11-9112-00505689b208_SUPPORT_EPICONDYLITE_EPI-MED_1200x1200.jpg?v=1733325425",
    "https://se.thuasne.com/sites/thuasne_se/files/imports/notice_EPIMED.pdf",
    "Mesurer l’avant-bras au repère du modèle. Positionner le bracelet juste sous le coude selon l’indication et la notice. Serrer progressivement puis contrôler que la main reste chaude, colorée et sensible.",
    "La pelote agit sur la masse musculaire. Vérifier le confort lors du geste qui déclenche la douleur, puis adapter la charge de travail ou de sport selon les conseils du bilan."
  ],
  "back": [
    "Thuasne Lombacross Activity · ceinture lombaire",
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695eze7c4rzprgyfjy%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/undefined/null/lombacross-activity",
    "Pour ce modèle, mesurer le tour de taille au niveau du nombril et vérifier la hauteur choisie. Centrer la ceinture sur les lombaires, ajuster la tension et tester une position assise puis un mouvement toléré.",
    "Vérifier les contre-indications de cette référence. Discuter un port ponctuel pour faciliter l’activité. Si troubles sphinctériens, anesthésie en selle ou faiblesse progressive des jambes, orientation urgente."
  ]
};

  function encartAttelles() {
    const renderAttelle = ({key, name, shape, use, counter, source}) => {
      const [model, photo, url, fitting, tip] = ORTHO_MODELS[key];
      return `<details class="fc-accordion fc-condition">
        <summary><span>${esc(name)}</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary>
        <div class="fc-detail">
          <div class="ortho-card">
            <figure>
              <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">
                <img src="${esc(photo)}" alt="${esc(model)}" width="360" height="270" loading="lazy"
                  data-fallback="${ORTHO_IMAGES[key]}" onerror="this.onerror=null;this.src=this.dataset.fallback">
              </a>
              <figcaption class="small">${esc(model)}<br><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Notice ou fiche du modèle ↗</a></figcaption>
            </figure>
            <dl>
              <div><dt>La reconnaître</dt><dd>${esc(shape)}</dd></div>
              <div><dt>Quand l’utiliser</dt><dd>${esc(use)}</dd></div>
              <div><dt>Mesure et essayage du modèle</dt><dd>${esc(fitting)}</dd></div>
              <div><dt>À vérifier au comptoir</dt><dd>${esc(counter)} ${esc(tip)}</dd></div>
            </dl>
          </div>
          <details class="card"><summary>Voir le schéma de la famille</summary>
            <img class="pec-recall-ortho" src="${ORTHO_IMAGES[key]}" alt="${esc(name + ' : ' + shape)}" loading="lazy">
          </details>
          <p class="fc-secondary">${esc(source)}</p>
        </div>
      </details>`;
    };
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
            <li>Relire l’ordonnance s’il y en a une. Vérifier la zone, le côté, la lésion, le niveau de maintien, l’amplitude, l’appui, la durée de port et le retrait autorisé.</li>
            <li>Si la référence est indisponible ou les réglages ambigus, contacter le prescripteur. Un changement de dispositif dépend du cadre de substitution et doit respecter les caractéristiques prescrites.</li>
            <li>Mesurer avec le tableau du modèle, essayer et vérifier l’alignement, le confort et l’absence de point de pression.</li>
            <li>Faire remettre l’attelle par le patient devant toi. Vérifier qu’il sait régler les sangles et qu’il a compris quand la porter ou l’enlever.</li>
            <li>Indiquer qui recontacter et quand. Douleur croissante, fourmillements ou plaie sous l’orthèse demandent un contrôle. Un pied froid, pâle, bleu ou insensible nécessite une évaluation urgente. Un mollet douloureux et gonflé sous immobilisation demande un avis rapide. Si essoufflement ou douleur thoracique associés, appeler le 15/112.</li>
          </ol>
        </div>
      </details>
      <details class="fc-accordion fc-family">
        <summary><span>Trois situations pour t’entraîner à l’essayage</span><span class="fc-chevron" aria-hidden="true">⌄</span></summary>
        <div class="fc-detail stack">
          <details class="card"><summary>Cheville stable après évaluation, tour de cheville de 22 cm</summary>
            <p>Pour Ligastrap Malleo, le tableau donne la taille 2. Vérifie la consigne de soutien fonctionnel, montre le trajet des sangles et fais essayer la chaussure. Pour une autre chevillère, utilise son tableau.</p>
          </details>
          <details class="card"><summary>Genou gonflé et demande d’une genouillère ouverte « pour que la rotule respire »</summary>
            <p>Demande si le gonflement est récent, s’il y a eu un traumatisme ou une intervention et s’il existe des signes d’alerte. Si le besoin évalué est une contention sur l’œdème, le CM6 donne l’exemple d’un manchon fermé. Une douleur rotulienne évaluée peut demander un insert, avec ou sans ouverture.</p>
          </details>
          <details class="card"><summary>Ordonnance d’une immobilisation à 0° et d’un appui interdit</summary>
            <p>Identifie une attelle d’extension conforme à la prescription, vérifie la hauteur et le tour de cuisse, puis fais reformuler l’absence d’appui. Confirme les consignes de retrait et l’accessoire de marche si nécessaire.</p>
          </details>
        </div>
      </details>
      <button class="btn ghost" data-a="fiche-ouvrir" data-id="sport">Revoir les traumatismes et le cas 39</button>
      <p class="ortho-refs">Photos des modèles illustrés et schémas de reconnaissance. Repères cliniques : <a href="https://www.has-sante.fr/upload/docs/application/pdf/2025-05/_reco475_entorse_cheville_diagdiff.pdf" target="_blank" rel="noopener noreferrer">HAS · cheville</a> et <a href="https://www.ameli.fr/assure/sante/themes/entorse-genou/traitement" target="_blank" rel="noopener noreferrer">Assurance Maladie · genou</a>.</p>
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
    ...sourcesDermatologie,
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
    const hard = 1;
    const good = Math.min(364, Math.max(3, Math.round(days * 2)));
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
      const cards = [pecCard(cle + "/conduite", "Que demandes-tu et que conseilles-tu ?", () => ulf(section.items) +
        (section.references?.length ? '<p class="fc-secondary">' + sources(section.references) + '</p>' : ""))];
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
        const additions = [...(PEC_RECALL_DERMATO[name] || []), ...(complementsDermatologie[name] || [])];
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
          pecCard("attelles/" + key + "/indication", "Indications et points à vérifier", () =>
            renderPecPoints(use) + renderPecPoints(counter) + renderPecPoints(ORTHO_MODELS[key][3])),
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
          cards: [section.title==="Question de révision"&&course.answer
            ? pecCard(id+"/chapitre/"+index,section.items[0],()=>"<p>"+fmt(course.answer)+"</p>")
            : pecCard(id+"/chapitre/"+index,"Quels points dois-tu savoir expliquer ?",()=>ulf(section.items))],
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
          (reference ? '<p class="fc-secondary"><a href="' + esc(reference[1]) + '" rel="noopener noreferrer" target="_blank">' + esc(reference[0]) + '</a></p>' : "") + referencesSujet(id, topic));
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
      .filter(([id, state]) => cards.has(id) && !store.maitrise["pec:"+id] && Number.isFinite(state?.due) && state.due <= now)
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
    delete store.maitrise["pec:"+card.id];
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

  const pratiquesPEC = {
  "c2": {
    "t": [
      "0.0",
      "3.1"
    ],
    "p": [],
    "a": "Retirez vos lentilles et gardez-les avec leur étui. La douleur et la gêne à la lumière nécessitent un examen ophtalmologique urgent aujourd’hui. Évitez les collyres de votre armoire à pharmacie."
  },
  "c3": {
    "t": [
      "2.1",
      "0.0"
    ],
    "p": [
      "allergiflash",
      "cromabak"
    ],
    "a": "Les démangeaisons des deux yeux et le larmoiement évoquent une allergie. Rincez les yeux au sérum physiologique. Choisissons un seul collyre. Si la vue baisse ou si une douleur apparaît, consultez en urgence."
  },
  "c4": {
    "t": [
      "0.1",
      "1.0",
      "1.2"
    ],
    "p": [
      "patch21",
      "comprime1"
    ],
    "a": "Vous fumez 25 cigarettes par jour et la première dès le réveil. Un patch sur 24 h couvre le manque du matin. Une forme orale aide pour les envies ponctuelles. Refaisons le point dans 24 à 48 h."
  },
  "c5": {
    "t": [
      "1.4",
      "1.0",
      "1.2"
    ],
    "p": [
      "patch21",
      "comprime1"
    ],
    "a": "Les envies prolongées malgré le patch de 14 mg évoquent un manque. Vérifions sa tenue et la durée de port avant d’adapter le dosage. Revenez dans 48 h, plus tôt en cas de nausées, palpitations ou vertiges."
  },
  "c6": {
    "t": [
      "3.0",
      "3.1",
      "3.3",
      "4.0",
      "5.0"
    ],
    "p": [
      "repulsif"
    ],
    "a": "Votre départ est dans douze jours. Prenez rapidement rendez-vous en médecine des voyages pour les vaccins et la prévention du paludisme. Prévoyez aussi une moustiquaire et des vêtements couvrants. Pour votre fils de 4 ans, vérifions séparément les limites de l’étiquette."
  },
  "c7": {
    "t": [
      "0.1",
      "4.0"
    ],
    "p": [],
    "a": "Avec cette fièvre au retour d’une zone de paludisme, il faut un examen en urgence aujourd’hui. Donnez au médecin les dates du voyage, les pays traversés et le nom du traitement préventif pris."
  },
  "c8": {
    "t": [
      "4.0",
      "4.3"
    ],
    "p": [
      "cerulyse"
    ],
    "a": "La baisse progressive après la douche peut venir d’un bouchon. Il faut vérifier que le tympan est intact avant toute instillation. En cas de doute, de douleur, d’écoulement ou de baisse brutale, faites examiner l’oreille."
  },
  "c9": {
    "t": [
      "4.3"
    ],
    "p": [],
    "a": "Une baisse brutale de l’audition, même sans douleur, impose une consultation ORL aujourd’hui. Si aucun ORL ne peut vous recevoir, allez aux urgences. N’instillez aucune goutte."
  },
  "c10": {
    "t": [
      "0.3"
    ],
    "p": [
      "activir"
    ],
    "a": "Commencez dès les picotements. Lavez-vous les mains avant et après chaque application. Évitez tout contact de la lésion avec le bébé, notamment les bisous, jusqu’à cicatrisation."
  },
  "c11": {
    "t": [
      "1.2"
    ],
    "p": [],
    "a": "Cette plaque s’agrandit après une piqûre de tique. Faites-la examiner rapidement par un médecin. Notez la date de la piqûre et prenez une photo pour montrer son évolution."
  },
  "c12": {
    "t": [
      "3.0",
      "3.1"
    ],
    "p": [],
    "a": "Vous ne pouvez pas faire quatre pas et la malléole est douloureuse. Évitez l’appui et faites examiner la cheville aujourd’hui. Une radiographie peut être nécessaire."
  },
  "c13": {
    "t": [
      "2.0"
    ],
    "p": [],
    "a": "Les douleurs musculaires et les urines foncées sous simvastatine et clarithromycine font craindre une complication grave. Il faut une évaluation urgente. Je contacte le médecin immédiatement avec vos traitements."
  },
  "c14": {
    "t": [
      "1.0",
      "0.1"
    ],
    "p": [],
    "a": "Le millepertuis peut diminuer l’efficacité de votre pilule. Je vous propose d’abord de réduire le café et les boissons énergisantes, surtout le soir. Voyons ensemble si le stress perturbe aussi votre quotidien."
  },
  "c15": {
    "t": [
      "1.0"
    ],
    "p": [],
    "a": "La douleur thoracique qui dure, le bras douloureux et les sueurs m’inquiètent. Je vous installe au repos et j’appelle le 15 tout de suite. Restez avec moi."
  },
  "c16": {
    "t": [
      "0.2",
      "0.1"
    ],
    "p": [],
    "a": "Avec vos troubles urinaires, la doxylamine expose à une rétention d’urine. Elle peut aussi provoquer des chutes. Vérifions vos traitements et ce qui vous réveille la nuit."
  },
  "c17": {
    "t": [
      "0.0",
      "0.1"
    ],
    "p": [],
    "a": "Vous décrivez aussi une perte d’envie et un réveil très précoce. Je vous propose de revoir rapidement votre médecin. Avez-vous eu des idées noires ou pensé à vous faire du mal ?"
  },
  "c18": {
    "t": [
      "2.0"
    ],
    "p": [],
    "a": "La fatigue s’aggrave, vous êtes essoufflée et vos règles sont abondantes. Il faut un avis médical rapide avec un bilan. Si vous êtes essoufflée au repos ou faites un malaise, appelez le 15."
  },
  "c19": {
    "t": [
      "2.0",
      "2.1"
    ],
    "p": [],
    "a": "Vous dormez cinq à six heures depuis dix jours. Commençons par récupérer du sommeil, prévoir des pauses et réduire le café après le déjeuner. Si la fatigue persiste ou s’aggrave, consultez."
  },
  "c20": {
    "t": [
      "1.2"
    ],
    "p": [],
    "a": "Votre enfant a deux ans et la main est brûlée avec des cloques. J’appelle le 15 immédiatement. Refroidissons uniquement la main sous l’eau tempérée, en gardant le reste du corps au chaud."
  },
  "c21": {
    "t": [
      "2.0",
      "2.1"
    ],
    "p": [],
    "a": "La gêne pour respirer et la voix qui change après la piqûre sont des signes d’urgence. J’appelle le 15 immédiatement et je reste avec vous. Avez-vous votre auto-injecteur d’adrénaline ?"
  },
  "c25": {
    "t": [
      "3.0"
    ],
    "p": [],
    "a": "Ce mal de tête maximal dès la première seconde avec vomissement nécessite une prise en charge immédiate. J’appelle le 15. Ne prenez rien par la bouche en attendant les consignes."
  },
  "chalumeau-secheresse": {
    "t": [
      "2.0"
    ],
    "p": [
      "replens",
      "mucogyne"
    ],
    "a": "Pour une sécheresse présente aussi en dehors des rapports, choisissons un hydratant vaginal à utiliser régulièrement. Évitez les douches vaginales et les produits irritants. Un saignement impose une consultation."
  },
  "chalumeau-rapports": {
    "t": [
      "2.0"
    ],
    "p": [
      "saforelle"
    ],
    "a": "La gêne apparaît pendant les rapports. Un lubrifiant à la demande peut limiter les frottements. Vérifions sa compatibilité avec votre préservatif. Consultez si la douleur persiste ou si vous saignez."
  },
  "chalumeau-saignement": {
    "t": [
      "0.0",
      "2.0"
    ],
    "p": [],
    "a": "Même léger, un saignement après la ménopause doit être exploré rapidement. Prenez rendez-vous avec un médecin. Si le saignement est important ou accompagné d’un malaise, appelez le 15."
  },
  "chalumeau-cystite": {
    "t": [
      "3.0"
    ],
    "p": [],
    "a": "Avec la fièvre, les frissons et la douleur sur le côté, il faut vous faire examiner aujourd’hui. Je vous aide à trouver une consultation rapide. En cas de malaise ou d’aggravation, appelez le 15."
  },
  "chalumeau-fuites": {
    "t": [
      "3.0"
    ],
    "p": [
      "tena"
    ],
    "a": "Les fuites surviennent à l’effort. Un bilan permettra de discuter d’une rééducation périnéale. En attendant, vous pouvez porter une protection adaptée et continuer à boire normalement."
  },
  "chalumeau-chaleur": {
    "t": [
      "1.0"
    ],
    "p": [
      "veoza"
    ],
    "a": "Les réveils répétés vous épuisent. Gardez la chambre fraîche, essayez plusieurs couches légères et limitez l’alcool le soir. Votre antécédent de thrombose doit être signalé au médecin avant tout choix de traitement."
  },
  "petit-ongle": {
    "t": [
      "2.0"
    ],
    "p": [],
    "a": "Avec votre terrain à risque, mieux vaut faire examiner le pied et confirmer la cause avant de traiter l’ongle. Évitez de le limer profondément ou de couper les tissus autour."
  },
  "petit-lentilles": {
    "t": [
      "3.1",
      "0.0"
    ],
    "p": [],
    "a": "Retirez les lentilles et conservez-les avec l’étui. L’association douleur et baisse de vision nécessite un avis ophtalmologique en urgence aujourd’hui."
  },
  "petit-sommeil": {
    "t": [
      "0.0",
      "0.1"
    ],
    "p": [],
    "a": "Les pauses respiratoires rapportées et la somnolence nécessitent un bilan médical. Évitez les somnifères en automédication et ne conduisez pas si vous somnolez."
  },
  "petit-thorax": {
    "t": [
      "3.0"
    ],
    "p": [],
    "a": "Même si cela ressemble à une brûlure digestive, les signes associés imposent d’appeler le 15. Installez-vous au repos et restez avec moi."
  },
  "petit-tabac-envies": {
    "t": [
      "1.1",
      "1.4"
    ],
    "p": [
      "gommeNicorette"
    ],
    "a": "Le manque survient à la pause et après le café. Vérifions le modèle de patch puis la technique d’une forme orale rapide. Qu’est-ce qui pourrait remplacer la cigarette à ces deux moments ?"
  },
  "petit-diarrhee-voyage": {
    "t": [
      "1.2",
      "1.1",
      "2.1"
    ],
    "p": [
      "adiaril"
    ],
    "a": "Emportez des sachets de réhydratation et prévoyez de l’eau potable. En cas de diarrhée, buvez souvent par petites quantités. Fièvre, sang dans les selles ou difficulté à boire nécessitent un avis médical rapide."
  },
  "petit-sport-retour": {
    "t": [
      "3.0",
      "3.1"
    ],
    "p": [],
    "a": "Avec la douleur sur l’os et l’appui difficile, suspendez la course. Faites examiner la cheville aujourd’hui avant de reprendre le sport."
  },
  "petit-ed1-1": {
    "t": [
      "0.0",
      "0.1"
    ],
    "p": [],
    "a": "Le soleil en montagne peut léser la cornée. La baisse de vision et la douleur justifient un examen ophtalmologique urgent aujourd’hui. Mettez vos yeux au repos et protégez-les de la lumière.",
    "note": "Même si tu as décidé d’orienter, précise l’exposition aux UV, le délai, la protection portée, la douleur, la photophobie et la vision. L’ED discute l’évolution sur 12 à 24 h. Ici, la baisse de vision justifie un examen urgent sans attendre."
  },
  "petit-ed1-6": {
    "t": [
      "2.1",
      "3.1"
    ],
    "p": [
      "cromabak",
      "beclo",
      "cetirizine"
    ],
    "a": "Enlevez d’abord les lentilles. Si l’œil reste rouge ou irrité après le retrait, faites-le examiner. Une fois les signes de gravité écartés, le choix dépend aussi des symptômes du nez et de la gorge.",
    "note": "Commence par les signes de gravité et les lentilles. Distingue une atteinte oculaire isolée (cromoglicate) d’une rhinite associée (option nasale) ou de symptômes plus diffus (option orale). Réévalue à cinq jours, plus tôt en cas d’aggravation."
  },
  "petit-ed1-10": {
    "t": [
      "4.1"
    ],
    "p": [
      "doliprane"
    ],
    "a": "La douleur après la piscine impose d’examiner le tympan. Gardez l’oreille au sec et suspendez la natation. Pour vous soulager en attendant, vérifions si vous pouvez prendre du paracétamol.",
    "note": "Piscine, douleur à la mobilisation du pavillon ou du tragus, écoulement et audition orientent l’interrogatoire. Le soulagement de la douleur ne dispense pas de l’examen du tympan."
  },
  "petit-ed1-13": {
    "t": [
      "0.0",
      "0.1",
      "0.3"
    ],
    "p": [
      "melatonine"
    ],
    "a": "Essayez d’abord de supprimer le café du soir et les écrans au lit. Apportez-moi le nom des deux traitements pour la tension. Avant toute mélatonine, demandez un avis médical compte tenu de ces traitements.",
    "note": "Distingue endormissement, réveils nocturnes et réveil précoce. Précise la fréquence, l’ancienneté et le retentissement. Pour un trouble occasionnel, travaille d’abord sur les habitudes. La présentation à 1,9 mg est un exemple à discuter."
  },
  "petit-ed1-32": {
    "t": [
      "0.0"
    ],
    "p": [
      "ellaone"
    ],
    "a": "Reprenons ensemble votre plaquette et les horaires. Le rapport date de quatre jours. Il faut agir aujourd’hui. Je peux aussi vous orienter rapidement pour un DIU au cuivre. Prévoyons une protection pour les rapports suivants.",
    "note": "Leeloo, oubli de plus de 12 h. Du lundi soir au vendredi à 15 h, plus de 72 h et moins de 120 h. Vérifie la semaine de la plaquette et les autres oublis. Explique la conduite de reprise, les préservatifs jusqu’aux prochaines règles, le test à J21 et le dépistage des IST. La ronéo écarte le détail de Qlaira pour l’interrogation."
  },
  "petit-ed1-33": {
    "t": [
      "1.0"
    ],
    "p": [
      "norlevoInducteur"
    ],
    "a": "L’éfavirenz diminue l’efficacité des contraceptifs d’urgence oraux. Le DIU au cuivre est prioritaire. Si cette option est impossible ou refusée, nous pouvons discuter du lévonorgestrel à dose adaptée dès maintenant.",
    "note": "Recherche les inducteurs pris au cours des quatre dernières semaines. Avec l’éfavirenz, privilégie le DIU au cuivre. Si impossible ou refusé, explique pourquoi les deux comprimés se prennent ensemble. Prévois le test à J21, la protection des rapports suivants et le dépistage des IST."
  },
  "petit-ed1-37": {
    "t": [
      "0.1",
      "1.0",
      "1.2",
      "1.4"
    ],
    "p": [
      "patch21",
      "comprime1",
      "gommeNicorette"
    ],
    "a": "Vous souhaitez arrêter d’un coup. Le patch sur 24 h peut couvrir l’envie au réveil. Au retour, regardons combien de comprimés vous avez utilisés et si un autre arôme ou une autre forme conviendrait mieux.",
    "note": "Demande le type de cigarettes et le délai avant la première. Fagerström à 5 dans l’ED, sans mémoriser le barème. Interroge sur les envies, les cauchemars et le goût mentholé. L’ED discute des formes à 2 puis 4 mg. Vérifie la spécialité avant d’adapter. Le schéma Nicotinell ci-dessous utilise des comprimés de 1 mg. La gomme fruitée est une alternative, sans cumul automatique."
  },
  "petit-ed1-23": {
    "t": [
      "1.0"
    ],
    "p": [
      "pouxit"
    ],
    "a": "Traitez uniquement l’enfant chez qui vous avez trouvé des poux vivants. Son asthme nous fait choisir une lotion. Vérifiez les autres têtes au peigne fin et ne partagez ni brosses ni bonnets.",
    "note": "Peigne fin, environ 30 min deux à trois fois par jour pendant une semaine, puis deux à trois fois par semaine pendant une à deux semaines. Linge à 60 °C ou sac fermé 15 jours. Distingue le schéma J0 et J7 étudié et la notice propre au produit choisi."
  },
  "petit-ed1-39": {
    "t": [
      "3.0",
      "3.1"
    ],
    "p": [],
    "a": "Votre fils boite depuis le traumatisme. Faites examiner sa cheville. En attendant, gardez la jambe surélevée, laissez-la au repos et appliquez du froid à travers un linge.",
    "note": "À 11 ans, vérifie les zones osseuses douloureuses et la possibilité de faire quatre pas. Explique le GREC en attendant l’évaluation, avec du froid à travers un linge 15 min trois fois par jour."
  }
};
  const exemplesPEC = {
  "activir": [
    "Activir 5 % · aciclovir",
    "Crème • herpès labial",
    "Dès les premiers picotements, sur la lèvre uniquement. Éviter les yeux et l’intérieur de la bouche.",
    "5 applications par jour en espaçant de 3 à 4 heures au minimum, sans application nocturne. Maximum 5 jours sans avis médical.",
    68933636
  ],
  "allergiflash": [
    "Allergiflash 0,05 % · lévocabastine",
    "Collyre unidose • dès 6 ans",
    "Option pour une conjonctivite allergique sans signe de gravité. Jeter l’unidose après usage.",
    "1 goutte dans chaque œil 2 fois par jour. Si nécessaire, jusqu’à 3 ou 4 fois par jour. Maximum 5 jours sans avis médical.",
    69456091
  ],
  "cerulyse": [
    "Cérulyse · xylène 5 g/100 g",
    "Solution auriculaire",
    "Uniquement après vérification de l’intégrité du tympan. Réchauffer le flacon dans la main.",
    "Bouchon mou, quelques gouttes 10 minutes avant lavage. Bouchon dur, quelques gouttes 3 fois par jour pendant 3 à 4 jours avant extraction. Garder l’oreille vers le haut 10 minutes.",
    69170503
  ],
  "patch16": [
    "Nicoretteskin 25 mg/16 h",
    "Patch à retirer au coucher",
    "Exemple de dosage initial de cette gamme si dépendance forte selon la notice. Vérifier le besoin au réveil, le sommeil et le profil avant un changement de patch.",
    "1 patch le matin, retiré le soir au coucher, pendant 16 h. En monothérapie, Fagerström ≥7 selon la notice : 25 mg pendant 8 semaines puis 15 mg pendant 2 semaines puis 10 mg pendant 2 semaines. Réévaluer selon les symptômes.",
    67862848
  ],
  "sprayFruit": [
    "Nicorettespray Fruits rouges 1 mg/dose",
    "Spray buccal à action rapide • adulte",
    "Viser l’intérieur de la bouche et attendre quelques secondes avant d’avaler. Éviter le fond de la gorge et l’inhalation.",
    "1 pulvérisation au début de l’envie, une deuxième après quelques minutes si besoin. Maximum 2 par prise, 4 par heure et 64 par 24 h.",
    64593798
  ],
  "patch21": [
    "Nicotinell TTS 21 mg/24 h",
    "Dispositif transdermique",
    "Exemple de dose initiale chez le fumeur de plus de 20 cigarettes par jour. Adapter au manque et à la tolérance avec un professionnel.",
    "Retirer l’ancien patch. Poser 1 patch par jour sur peau sèche, saine et peu poilue, en changeant de site. Réévaluer avant de réduire progressivement.",
    62267070
  ],
  "comprime1": [
    "Nicotinell Menthe 1 mg",
    "Comprimé à sucer • en association",
    "Exemple chez l’adulte fortement dépendant, avec Nicotinell TTS 21 mg/24 h et suivi professionnel. Laisser fondre lentement en déplaçant le comprimé, sans le croquer.",
    "En association initiale pendant 6 à 12 semaines, au moins 4 comprimés par jour, généralement 5 à 6, maximum 15 par jour. Réduction progressive ensuite. Ces chiffres sont propres à cette association.",
    61019983
  ],
  "voyTiorfast": [
    "Tiorfast 100 mg · racécadotril",
    "Gélule · diarrhée aiguë passagère de l’adulte",
    "Complément du SRO si approprié. Vérifier notamment fièvre, sang dans les selles, diarrhée après antibiotiques et association à un IEC.",
    "1 gélule initiale puis au début des repas. Maximum 3 gélules/24 h, première comprise. Arrêt après deux selles moulées successives ou plus de 12 h sans selle. RCP : maximum 3 jours. Réévaluer à 48 h selon le CM.",
    67692513
  ],
  "voyImodiumcaps": [
    "Imodiumcaps 2 mg · lopéramide",
    "Gélule · diarrhée aiguë passagère à partir de 15 ans",
    "En complément de la réhydratation, si diarrhée aqueuse gênante. Éviter en cas de fièvre, sang, colite ou diarrhée liée aux antibiotiques. Arrêter si distension ou constipation.",
    "2 gélules d’emblée, puis 1 après chaque selle non moulée. Maximum 6 gélules par jour, pendant 2 jours au plus.",
    61203061
  ],
  "voySmectalia": [
    "Smectalia 3 g · diosmectite",
    "Sachet de poudre · diarrhée aiguë, plus de 15 ans",
    "Exemple d’adsorbant en complément des mesures diététiques. Préparer le SRO si nécessaire. Espacer les autres médicaments oraux de plus de 2 h si possible.",
    "1 sachet dans un demi-verre d’eau, puis 1 après chaque nouvelle selle non moulée. Maximum 6 sachets/j et 3 jours au RCP. Réévaluer à 48 h selon le CM.",
    63732750
  ],
  "voyAquatabs": [
    "Aquatabs 1 L · 3,5 mg",
    "Comprimé effervescent · désinfection de l’eau",
    "Respecter la présentation 1 L et préparer l’eau avant le SRO. Clarifier une eau trouble selon la notice. Ne jamais avaler le comprimé.",
    "Dissoudre 1 comprimé dans 1 L d’eau claire et attendre 30 min avant de consommer selon le fabricant.",
    "https://sovedisaquatabs.com/aquatabs/9-aquatabs-1l.html"
  ],
  "voyMicropur": [
    "Micropur Classic MC 1T · ions argent",
    "Conservation de l’eau potable",
    "Utiliser sur eau potable claire pour la conserver selon les conditions de la notice. Le Classic se distingue des produits combinés chlorés.",
    "1 comprimé pour 1 L, 2 h de contact. Conservation jusqu’à 6 mois selon le fabricant.",
    "https://www.katadyngroup.com/Downloads/katadyn/factsheets/micropur/50101_50201_Micropur%20Classic_tablets_fr.pdf"
  ],
  "voyMercalm": [
    "Mercalm · diménhydrinate et caféine",
    "Comprimé pelliculé sécable · mal des transports",
    "Vérifier sédatifs, alcool, risque de rétention urinaire ou de glaucome par fermeture de l’angle. La caféine ne supprime pas la somnolence.",
    "30 min avant le départ : de 6 à 15 ans ½ à 1 comprimé (max 3/j) ; au-delà de 15 ans 1 à 2 (max 6/j). Si besoin, renouveler après plus de 6 h. Maximum 3 prises/j.",
    68461541
  ],
  "voyNausicalm": [
    "Nausicalm sirop · diménhydrinate",
    "Sirop · mal des transports à partir de 2 ans",
    "Utiliser la pipette du produit chez l’enfant. Vérifier somnolence, âge et traitements. Les doses ci-après correspondent au mal des transports.",
    "30 min avant le départ. 2–6 ans : 2,5 à 5 mL (max 25 mL/24 h). Plus de 6 à 15 ans : 5 à 10 mL (max 50 mL/24 h). À partir de 15 ans : 15 à 30 mL par prise selon notice. Si renouvellement pendant le trajet, respecter les plafonds et les consignes de la spécialité.",
    63137902
  ],
  "voyNautamine": [
    "Nautamine · diphénhydramine",
    "Comprimé sécable · mal des transports",
    "Vérifier somnolence, alcool, sédatifs, glaucome par fermeture de l’angle et rétention urinaire. Pour les 2–6 ans écraser le demi-comprimé selon la notice.",
    "30 min avant le départ. De 2 à 6 ans : ½ comprimé, max 4 demi-comprimés/j. De 6 à 12 ans : 1 comprimé, max 4/j. Plus de 12 ans : 1 à 1½, max 6/j. Si besoin, renouveler après 6 h.",
    62444574
  ],
  "sportHydra": [
    "UPSA HydraFizz Hydra+ Sport · orange",
    "Complément alimentaire effervescent pour l’effort",
    "Exemple comparé dans le CM pour une séance intense ou prolongée. Vérifier les apports, le terrain et l’étiquette. Pour une gastro-entérite, utiliser la solution de réhydratation appropriée.",
    "Fabricant : dissoudre 2 comprimés effervescents dans un grand verre d’eau de 200 mL par jour.",
    "https://www.upsa.com/produit/vitalite-et-bien-etre/hydrafizz-sport/"
  ],
  "sportFroid": [
    "Nexcare ColdHot Classic · 11 × 26 cm",
    "Coussin réutilisable de froid ou de chaleur",
    "Exemple de froid protégé en attendant le bilan après un traumatisme. Vérifier la sensibilité de la peau. Suivre la notice pour sa préparation et éviter les températures extrêmes.",
    "Au froid, placer dans sa housse ou un linge. Repères du cours : 10 min 4 fois/j dans la diapo 27 et 15 min 3 fois/j dans l’ED 39. Arrêter si brûlure, engourdissement ou coloration anormale.",
    "https://www.ameli.fr/assure/sante/themes/entorse-cheville/bons-reflexes-que-faire"
  ],
  "sportDiclo": [
    "VoltarenActigo 1 % gel en tube · diclofénac",
    "Anti-inflammatoire local · traumatisme bénin à partir de 15 ans",
    "Vérifier peau saine, âge, grossesse, allergie aux AINS et association à d’autres AINS. Orienter si fracture ou lésion grave suspectée.",
    "1 application 2 à 3 fois/j. Maximum 2,5 g (environ 6 cm) par application, 4 jours au plus. Se laver les mains après.",
    60851678
  ],
  "sportLigastrap": [
    "Thuasne Ligastrap Malleo · chevillère à sangles",
    "Chevillère souple de maintien fonctionnel",
    "Exemple pour une entorse légère après évaluation, un soutien de rééducation ou la reprise selon la notice. Mesurer le tour de cheville selon le fabricant.",
    "Enfiler et ajuster les sangles selon la notice. Faire un essai en chaussure fermée et vérifier absence de compression. Port selon l’indication et le plan de reprise.",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/chevilleres-et-bottes-de-marche/ligastrap-malleo"
  ],
  "sportAircast": [
    "Aircast Air-Stirrup · orthèse stabilisatrice",
    "Deux coques latérales · maintien après bilan",
    "Exemple d’orthèse pour limiter les mouvements latéraux après un diagnostic. La botte de marche répond à un besoin d’immobilisation différent.",
    "Placer les coques de part et d’autre et régler la sangle du talon. Contrôler la peau, la sensibilité, le chaussage et la consigne d’appui. Port selon évaluation et prescription.",
    "https://www.enovis-medtech.de/AIRCAST-Air-Stirrup"
  ],
  "sportCompeed": [
    "Compeed Ampoules · format moyen",
    "Pansement hydrocolloïde 4,2 × 6,8 cm",
    "Exemple de protection d’une ampoule de frottement simple. Évaluer une ampoule infectée et le terrain diabétique ou vasculaire.",
    "Sur peau propre et sèche, poser et presser les bords. Laisser se décoller de lui-même, jusqu’à 7 jours selon la notice. En cas de retrait, étirer doucement le long de la peau.",
    "https://www.compeed.fr/ampoules/produits/pansement-ampoule-moyen-format/"
  ],
  "sportNok": [
    "Sports Akileïne NOK · crème anti-frottements",
    "Soin préventif pour peau intacte",
    "Exemple du CM6 pour les zones sujettes aux frottements. Identifier la cause dans la chaussure et adapter chaussette ou protection.",
    "Appliquer en massage prolongé sur les zones de frottement avant chaque effort, selon le fabricant.",
    "https://www.asepta.com/produit/creme-anti-frottement-nok-sportsakileine/"
  ],
  "adiaril": [
    "Adiaril · sachet de 7 g",
    "Solution de réhydratation orale",
    "Repère pédiatrique du cours, sous contrôle médical. Pour le voyageur, choisir un SRO adapté à son âge et vérifier le volume sur son sachet.",
    "Dissoudre 1 sachet entier dans 200 mL d’eau potable, sans sucre ni sel ajoutés. Proposer souvent de petites quantités. Conserver au réfrigérateur 24 h maximum.",
    "https://www.danonesantenutrition.com/content/dam/sn/local/fra/consumer/local-approved/portail-hcp/outils-services/nutricia/professionnels-de-sante/produits-nutrition-clinique-pediatrique-hopital.pdf.coredownload.inline.pdf#page=17"
  ],
  "pouxit": [
    "Pouxit XF · diméticone",
    "Lotion antipoux",
    "Utiliser la lotion sans pulvérisation. Éloigner de toute flamme ou source de chaleur.",
    "Imprégner les cheveux secs des racines aux pointes. Laisser agir 15 minutes. Appliquer le shampooing avant de mouiller, puis rincer. Une application selon la notice XF. Contrôler au peigne fin.",
    "https://www.pouxit.fr/product/pouxit-xf"
  ],
  "tena": [
    "TENA Discreet Mini",
    "Protection absorbante",
    "Pour les petites fuites, en attendant le bilan et la rééducation si indiquée.",
    "Fixer dans le sous-vêtement, changer dès que nécessaire et adapter le degré d’absorption aux fuites.",
    "https://www.tena.fr/femmes/experts-incontinence/nouveautes/tena-discreet-mini-incontinence-pads"
  ],
  "repulsif": [
    "Insect Écran Zones Infestées · DEET 50 %",
    "Répulsif cutané • exemple adulte",
    "Compléter par vêtements et moustiquaire. Vérifier la tranche d’âge et le nombre maximal d’applications sur le flacon avant tout conseil pour l’enfant.",
    "Agiter, pulvériser dans la main, étaler sur peau découverte saine en évitant yeux et muqueuses. Attendre 20 min après la crème solaire. Contre les moustiques, renouveler si nécessaire après 8 h, maximum 2 applications par jour. Fabricant dès 2 ans, exclure les antécédents de convulsions et l’épilepsie.",
    "https://www.insectecran.com/product/zones-infestees"
  ],
  "doliprane": [
    "Doliprane 500 mg · paracétamol",
    "Gélule • antalgique",
    "Adulte d’au moins 50 kg sans facteur de risque. Vérifier les autres médicaments et les fonctions hépatique et rénale.",
    "Commencer par 1 gélule, jusqu’à 2 par prise si nécessaire. Au moins 4 h entre les prises. Maximum 6 gélules, soit 3 g par 24 h toutes spécialités confondues, sans avis médical.",
    67119691
  ],
  "beclo": [
    "Humex Rhume des foins à la béclométasone 50 µg/dose · 100 doses",
    "Béclométasone • suspension nasale",
    "Pour la rhinite allergique saisonnière à partir de 15 ans. Ne pas instiller dans l’œil.",
    "1 pulvérisation dans chaque narine 4 fois par jour pendant l’exposition aux pollens. Réévaluer si persistance.",
    63327481
  ],
  "cetirizine": [
    "Zyrtecset 10 mg · cétirizine",
    "Antihistaminique oral",
    "Option en cas de symptômes allergiques associés. Attention à la somnolence et à la conduite.",
    "Adulte à fonction rénale normale, 1 comprimé de 10 mg une fois par jour.",
    64949486
  ],
  "donormylSommeil": [
    "Donormyl 15 mg · doxylamine",
    "Comprimé pelliculé sécable · insomnie occasionnelle de l’adulte",
    "Vérifier apnées, risque de rétention urinaire ou de glaucome par fermeture de l’angle, sédatifs, alcool et conduite.",
    "½ à 1 comprimé (7,5 à 15 mg) 15 à 30 min avant le coucher en une seule prise. Maximum 30 mg/j selon le RCP. Durée 2 à 5 jours.",
    62382724
  ],
  "euphytoseSommeil": [
    "Euphytose · comprimé enrobé",
    "Médicament traditionnel à base de plantes",
    "Valériane, passiflore, aubépine, ballote. Usage traditionnel pour stress léger ou sommeil. Vérifier antécédent hépatique et traitements hépatotoxiques.",
    "Adulte : stress léger, 1 à 2 comprimés 3 fois/j. Sommeil, 1 au dîner et 1 au coucher. Avaler sans croquer. Consulter si les symptômes persistent après 2 semaines d’utilisation ou s’aggravent.",
    68171068
  ],
  "spasmineSommeil": [
    "Spasmine · comprimé enrobé",
    "Médicament traditionnel à base de valériane et d’aubépine",
    "Exemple du cours pour stress léger ou sommeil. Vérifier le niveau de preuve, les autres sédatifs et le risque de somnolence.",
    "Adulte : stress léger, 1 à 2 comprimés 1 à 3 fois/j. Sommeil, 2 au dîner et 2 au coucher. Prendre avec de l’eau. Consulter si persistance après 14 jours.",
    66085371
  ],
  "magneB6Sommeil": [
    "Magné B6 48 mg/5 mg · magnésium et pyridoxine",
    "Comprimé enrobé · carence en magnésium",
    "48 mg de magnésium élément par comprimé. Vérifier fonction rénale, traitements et apports de vitamine B6.",
    "Adulte : 6 à 8 comprimés par jour en 2 ou 3 prises pendant les repas, selon le RCP. Réévaluer si persistance. Vérifier l’espacement des médicaments qui chélatent.",
    68617360
  ],
  "guronsanSommeil": [
    "Guronsan · comprimé effervescent",
    "Médicament d’appoint de l’asthénie fonctionnelle",
    "Glucuronamide 400 mg, vitamine C 500 mg et caféine 50 mg par comprimé. Vérifier sodium, lithiase oxalocalcique, caféine totale et traitements avant le conseil.",
    "Adulte : 1 comprimé le matin et 1 le midi, à dissoudre dans un verre d’eau. Éviter la prise après 16 h. Réévaluer la fatigue si elle persiste.",
    61889660
  ],
  "urgBiseptine": [
    "Biseptine · solution pour application locale",
    "Antiseptique · chlorhexidine, benzalkonium et alcool benzylique",
    "Exemple si un antiseptique est indiqué. Laver d’abord. Éviter les yeux, les oreilles et les muqueuses. Vérifier allergie et éviter le mélange d’antiseptiques.",
    "Sur peau lésée, le RCP donne généralement 1 application, 2 fois/j.",
    61837560
  ],
  "urgSteri": [
    "3M Steri-Strip · 6 mm × 75 mm",
    "Bandelettes adhésives stériles",
    "Plaie superficielle, propre, sèche et aux berges rapprochables. Évaluer une plaie profonde, béante ou infectée avant de la refermer.",
    "Sur peau sèche, rapprocher doucement les berges et poser les bandelettes perpendiculairement. Laisser de petits espaces. Retirer selon la notice sans écarter les berges.",
    "https://multimedia.3m.com/mws/media/2322364O/instructions-for-use-r1542-stri-str-1-4-x-1-5in-50-car-4-cs.pdf"
  ],
  "urgCoalgan": [
    "Coalgan Mèche · alginate de calcium",
    "Mèche stérile non résorbable",
    "Exemple de dispositif évoqué pour certaines épistaxis. Commencer par la compression adaptée et évaluer persistance, terrain et gravité.",
    "Pour le nez, rouler la mèche, l’introduire doucement selon la notice, pincer, puis retirer après au moins 30 min. Si le saignement persiste, demander un avis.",
    "https://www.has-sante.fr/upload/docs/evamed/CNEDIMTS-7822_COALGAN_17%20f%C3%A9vrier%202026_7822_avis.pdf"
  ],
  "urgEpipen": [
    "EpiPen 0,30 mg/0,3 mL · adrénaline",
    "Dispositif d’urgence · sur ordonnance",
    "Anaphylaxie : appel immédiat au 15/112 et adrénaline IM sans attendre si le dispositif adapté est disponible. La dose présentée correspond au stylo adulte ou à l’enfant >30 kg selon RCP.",
    "Retirer la sécurité bleue. Appuyer à angle droit sur la face externe de la cuisse et maintenir 3 secondes. Si réponse insuffisante ou aggravation, seconde injection avec un nouveau stylo à 5–15 min selon notice et guidage.",
    68293517
  ],
  "urgBaqsimi": [
    "Baqsimi 3 mg · glucagon nasal",
    "Dispositif de secours · sur ordonnance",
    "Hypoglycémie sévère chez un patient diabétique, selon prescription et éducation de l’entourage. Appeler les secours. Rien par la bouche si vigilance altérée.",
    "Une dose de 3 mg dans une seule narine. Appuyer à fond sur le piston. L’inhalation volontaire n’est pas nécessaire. Suivre la respiration et donner des glucides une fois la personne bien réveillée et capable d’avaler.",
    67972497
  ],
  "urgNyxoid": [
    "Nyxoid 1,8 mg · naloxone nasale",
    "Traitement d’urgence d’une surdose aux opioïdes · sur ordonnance",
    "Appeler le 15/112 et suivre les gestes de secours. Rester auprès de la personne et surveiller sa respiration.",
    "Une unidose dans une narine. Si absence de réponse après 2–3 min, seconde unidose dans l’autre narine. En cas de rechute respiratoire après amélioration, répéter immédiatement avec la seconde unidose selon le RCP.",
    63868145
  ],
  "urgPrenoxad": [
    "Prenoxad 0,91 mg/mL · naloxone IM",
    "Kit de secours en seringue préremplie · adulte",
    "Appeler le 15/112. La seringue contient cinq doses et les concentrations sont propres à ce kit.",
    "Injecter 0,4 mL par voie IM, soit une graduation. Si absence de réponse après 2–3 min, répéter une dose selon le RCP et le guidage. Surveiller la respiration.",
    62968616
  ],
  "melatonine": [
    "Chronobiane LP 1,9 mg",
    "Complément alimentaire • avis médical préalable dans ce cas",
    "Exemple de présentation bicouche. Revoir les antihypertenseurs et les causes des réveils avant toute prise.",
    "Fabricant : avaler 1 comprimé 1 h avant le coucher. Par comprimé : 0,4 mg à libération immédiate et 1,5 mg à libération prolongée. Vérifier les traitements et réévaluer si absence de bénéfice.",
    "https://solutions.pileje.fr/fr/produit/chronobiane-lp-19-mg"
  ]
};
  for (const [id,[nom,type,usage,posologie,ref]] of Object.entries(exemplesPEC)) {
    const source = "notice-" + id;
    D.SRC[source] = typeof ref === "number" ? {label:"Base publique · notice et RCP",url:"https://base-donnees-publique.medicaments.gouv.fr/medicament/"+ref+"/extrait"} : {label:"Mode d’emploi du fabricant",url:ref};
    D.PRODUITS_COMPTOIR[id] = {nom,type,usage,posologie,source};
  }
  D.PRODUITS_COMPTOIR.gommeNicorette.posologie += " En monothérapie, généralement 8 à 12 gommes par jour, maximum 30. En association, vérifier le schéma du patch utilisé.";
  const visuelsPEC = {
  "activir": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/227/F10000227-p14.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000227/activir-5.htm"
  ],
  "cromabak": [
    "https://www.pharmacie-du-centre-albert.fr/media/finish/img/normal/70/3400934053061-cromabak-20-mg-ml-collyre-10-ml.jpg",
    "https://www.pharmacie-du-centre-albert.fr/produit/cromabak-20-mg-ml-collyre-10-ml-1273122"
  ],
  "replens": [
    "https://www.pharmacie-du-centre-albert.fr/resize/600x600/media/finish/img/normal/34/3401095384223-replens-gel-vaginal-8-unidose-de-5-9g-hydratation-vaginale-longue-duree.jpg",
    "https://www.pharmacie-du-centre-albert.fr/produit/replens-gel-vaginal-8-unidose-de-5-9g-hydratation-vaginale-longue-duree-secheresse-3401095384223"
  ],
  "mucogyne": [
    "https://fr.saforelle.com/cdn/shop/files/a-mucogyne-gel-intime-dispositif-medical-saforelle.png?v=1780998522&width=3000",
    "https://fr.saforelle.com/products/mucogyne-gel-hydratant-intime-dm"
  ],
  "saforelle": [
    "https://be.saforelle.com/on/demandware.static/-/Sites-saforelle-master-catalog/fr_BE/dwfbf4a4c9/images/medium/lubrifiant-intime-gel-vaginal-lubrifiant-saforelle-30ml-face.png",
    "https://be.saforelle.com/fr/lubrifiant-confort-et-plaisir-v4200.html"
  ],
  "gommeNicorette": [
    "https://www.mon-pharmacien-conseil.com/22703-large_default/nicorette-2mg-fruit-sugar-free-105-gums.jpg",
    "https://www.mon-pharmacien-conseil.com/en/smoking-cessation/3616-nicorette-2mg-fruit-sugar-free-105-gums.html"
  ],
  "ellaone": [
    "https://www.pharmashopi.com/media/catalog/product/cache/8fb9ccd96a3a4426c64d43d5c86136cb/E/l/EllaOne-30mg-boite-de-1-comprime-pellicule-3400930124086.jpg",
    "https://www.pharmashopi.com/ellaone-30mg-boite-de-comprime-pellicule-xml-704_24908_24906-235987.html"
  ],
  "norlevoInducteur": [
    "https://cdn.redcare-pharmacie.fr/images/F10/003/131/F10003131-p12.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10003131/norlevo-1-5-mg-comprime-boite-de-1-plaquette-de-1.htm"
  ],
  "patch16": [
    "https://www.aesiel.com/15969484-large_default/nicoretteskin-25mg-16heures-dispositif-transdermique-28.jpg",
    "https://www.aesiel.com/patchs-nicotinique/3320-nicoretteskin-25mg-16heures-dispositif-transdermique-28.html"
  ],
  "sprayFruit": [
    "https://media.pharmaciedesdrakkars.com/media/images/products/nicorette-spray-nicorette11-1688037339.jpg",
    "https://www.pharmaciedesdrakkars.com/nicorette-spray"
  ],
  "patch21": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/622/F10000622-p10.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000622/nicotinell-tts-21-mg-24-h.htm"
  ],
  "cerulyse": [
    "https://www.jevaismieuxmerci.com/fr_FR/image/shop_product_detail_big/cerulyse-solution-pour-instillation-auriculaire-10-ml-10113.ZdmvpCz5qWAe2UdEmBmUPJlm5Gs.jpg",
    "https://www.jevaismieuxmerci.com/fr_FR/cerulyse-solution-pour-instillation-auriculaire-10-ml-10113"
  ],
  "voyTiorfast": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/770/F10000770-p10.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000770/tiorfast-100-mg.htm"
  ],
  "voyImodiumcaps": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/363/F10000363-p15.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000363/imodiumcaps.htm"
  ],
  "voySmectalia": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/382/F10000382-p15.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000382/smectalia-3-g.htm"
  ],
  "voyAquatabs": [
    "https://pharmaciedesrochettes.fr/resize/600x600/media/finish/img/normal/13/3401575790261-aquatabs-desinfection-de-l-eau-60-comprimes-effervescents-2x.jpg",
    "https://pharmaciedesrochettes.fr/produit/aquatabs-desinfection-de-l-eau-60-comprimes-effervescents"
  ],
  "voyMicropur": [
    "https://www.cdiscount.com/pdt2/0/1/1/1/700x700/auc7612013501011/rw/katadyn-micropur-classic-mc-1t-100-comprimes.jpg",
    "https://www.cdiscount.com/le-sport/randonnee-camping/katadyn-micropur-classic-mc-1t-100-comprimes/f-121070404-auc7612013501011.html"
  ],
  "voyMercalm": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/238/F10000238-p10.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000238/hepatoum-mercalm.htm"
  ],
  "voyNausicalm": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/766/F10000766-p16.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000766/nausicalm-sirop.htm"
  ],
  "voyNautamine": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/424/F10000424-p10.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000424/nautamine-20-cpr-c.htm"
  ],
  "sportHydra": [
    "https://images.lasante.net/61952-199084-thickbox.jpg",
    "https://lasante.net/espace-para/bien-etre-et-minceur/sport/upsa-hydrafizz-hydra-sport-gout-orange-comprimes-effervescents-x-16.html"
  ],
  "sportFroid": [
    "https://cdn.redcare-pharmacie.fr/images/F00/005/557/F00005557-p14.jpg",
    "https://www.redcare-pharmacie.fr/hygiene-et-sante/F00005557/3m-nexcare-coldhot-coussin-classique-11-x-26-cm.htm"
  ],
  "sportDiclo": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/280/F10000280-p3.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000280/voltarenactigo-1-gel.htm"
  ],
  "sportLigastrap": [
    "https://www.thuasne.com/_next/image?q=75&url=https%3A%2F%2Fdxm.mediacenter.thuasne.com%2Fapi%2Fwedia%2Fdam%2Ftransform%2Fdrd3ezyz695esrrah55u83nrqo%2Fout.webp%3Ft%3Dfill%26width%3D1600&w=3840",
    "https://www.thuasne.com/fr-fr/produits/ortheses-et-supports/chevilleres-et-bottes-de-marche/ligastrap-malleo"
  ],
  "sportAircast": [
    "https://www.enovis-medtech.de/assets/a542a62c-1309-4c05-a649-b6845019363d/web-neu/AIRCAST_Air-Stirrup_Produktbild.png",
    "https://www.enovis-medtech.de/AIRCAST-Air-Stirrup"
  ],
  "sportCompeed": [
    "https://medias.medi-market.be/sys-master/products/18821-fr/18821-fr.jpeg?timestamp=1776899578024",
    "https://medi-market.fr/fr/c/compeed-pansement-ampoules-medium-5/p/1742"
  ],
  "sportNok": [
    "https://cdn.redcare-pharmacie.fr/images/BE0/063/696/9/BE00636969-p10.jpg",
    "https://www.redcare-pharmacie.fr/beaute/BE00636969/sports-akileine-nok-creme-anti-frottement.htm"
  ],
  "adiaril": [
    "https://www.pharmazon.fr/media/catalog/product/b/o/boite_adiaril_0322.png",
    "https://www.pharmazon.fr/sachets-7g-boite-de-10-adiaril.html"
  ],
  "pouxit": [
    "https://www.illicopharma.com/93060-thickbox_default/pouxit-xf-lotion-traitement-anti-poux-lentes-100ml.jpg",
    "https://www.illicopharma.com/traitement-anti-poux/1133-pouxit-xf-lotion-traitement-anti-poux-lentes-100ml-3401596695491.html"
  ],
  "comprime1": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/446/F10000446-p15.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000446/nicotinell-menthe-1-mg.htm"
  ],
  "tena": [
    "https://pharmaciedesrochettes.fr/media/finish/img/normal/77/7322542392836-tena-discreet-mini-20-protections-discretion-et-securite.jpg",
    "https://pharmaciedesrochettes.fr/produit/tena-discreet-mini-20-protections"
  ],
  "veoza": [
    "https://assets.medipim.be/media/large/41334538b0babf823d19351d907cccfc.jpeg",
    "https://www.pharmastassen.be/fr/veoza-45mg-comp-pell-28"
  ],
  "repulsif": [
    "https://www.insectecran.com/thumbs/1200%C3%971600%C3%9780%C3%97webp/produit/3401581537201-INSECT-ECRAN-ZONES-INFESTEES-ANTI-MOUSTIQUES-SPRAY-100ML-05.jpg",
    "https://www.insectecran.com/product/zones-infestees"
  ],
  "allergiflash": [
    "https://www.pharmaj.fr/21741-large_default/allergiflash-005-collyre-en-solution-en-rcipient-unidose.jpg",
    "https://www.pharmaj.fr/allergie/827-allergiflash-005-collyre-en-solution-en-rcipient-unidose.html"
  ],
  "doliprane": [
    "https://www.illicopharma.com/65996-thickbox_default/doliprane-500mg-16-gelules.jpg",
    "https://www.illicopharma.com/doliprane-efferalgan-dafalgan/2463-doliprane-500mg-16-gelules-3400934507786.html"
  ],
  "beclo": [
    "https://www.pharmacie-urrugne.com/resize/800x800/media/finish/img/origin/41/3400934321313-humex-rhume-des-foins-50-g-dose-spray-nasal.png",
    "https://www.pharmacie-urrugne.com/produit/humex-rhume-des-foins"
  ],
  "cetirizine": [
    "https://media.pharmaciedesdrakkars.com/media/images/products/w-532-h-532-zc-2-zyrtecset-autre5-1709119221.jpg",
    "https://www.pharmaciedesdrakkars.com/zyrtecset-10-mg"
  ],
  "donormylSommeil": [
    "https://www.pharmashopi.com/media/catalog/product/cache/0150f7f90c4350f46d5248c6d93952d1/p/a/pack_3d_donormyl_cps_pelli_janvier_2023_.png",
    "https://www.pharmashopi.com/donormyl-15-ml-comprime-xml-704_722_25414-3659.html"
  ],
  "euphytoseSommeil": [
    "https://images.lasante.net/37196-151845-thickbox.jpg",
    "https://lasante.net/nos-medicaments/forme-et-vitalite/troubles-du-sommeil/euphytose.html"
  ],
  "spasmineSommeil": [
    "https://www.pharmacie-prado-mermoz.com/client/840002/media/files/Spasmine-20214_101_1549898419.jpg",
    "https://www.pharmacie-prado-mermoz.com/SPASMINE/p/4/715/20214/"
  ],
  "magneB6Sommeil": [
    "https://images.lasante.net/61543-200740-thickbox.webp",
    "https://lasante.net/nos-medicaments/forme-et-vitalite/fatigue-et-baisse-de-tonus/magne-b6-48-mg-5-mg.html"
  ],
  "guronsanSommeil": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/034/F10000034-p16.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000034/guronsan.htm"
  ],
  "urgBiseptine": [
    "https://cdn.redcare-pharmacie.fr/images/F10/000/106/F10000106-p10.jpg",
    "https://www.redcare-pharmacie.fr/medicaments/F10000106/biseptine.htm"
  ],
  "urgSteri": [
    "https://www.pharmashopi.com/media/catalog/product/cache/0150f7f90c4350f46d5248c6d93952d1/S/t/Steri-Strip-Sutures-cutanees-adhesives-3M-boite-de-3-bandelettes-de-6mm-x-7-5cm-8470002674271.png",
    "https://www.pharmashopi.com/media/catalog/product/cache/0150f7f90c4350f46d5248c6d93952d1/S/t/Steri-Strip-Sutures-cutanees-adhesives-3M-boite-de-3-bandelettes-de-6mm-x-7-5cm-8470002674271.png"
  ],
  "urgCoalgan": [
    "https://cdn.redcare-pharmacie.fr/images/F00/003/773/F00003773-p12.jpg",
    "https://www.redcare-pharmacie.fr/hygiene-et-sante/F00003773/coalgan-tampons-hemostatique.htm"
  ],
  "urgEpipen": [
    "https://base-donnees-publique.medicaments.gouv.fr/images/N0451486/image001.png",
    "https://base-donnees-publique.medicaments.gouv.fr/medicament/68293517/extrait"
  ],
  "urgBaqsimi": [
    "https://cdn.shop-apotheke.com/images/D18/035/594/D18035594-p13.jpg",
    "https://www.shop-apotheke.com/arzneimittel/18035594/baqsimi-3-mg-nasenpulver-i-e-einzeldosisbehaeltnis.htm"
  ],
  "urgNyxoid": [
    "https://das.docmorris.de/catalog/images/ix/ps420r/13919472-5.jpg",
    "https://www.docmorris.de/nyxoid-18-mg-nasenspray-lsgeinzeldosisbehaeltn/13919472"
  ],
  "urgPrenoxad": [
    "https://cdn.prod.website-files.com/677636daef9f43c6a34f471d/67c71f371f14b7c5a4635a44_AT-Issue08-Health-EverythingYouNeedToKnowAboutNaloxone-Opt.png",
    "https://www.abouttime.org.au/health/everything-you-need-to-know-about-naloxone"
  ],
  "melatonine": [
    "https://media.pharmaciedesdrakkars.com/media/images/products/w-532-h-532-zc-2-chronobiane-lp-1-9mg-chronobiane8-1772009092.jpg.webp",
    "https://www.pharmaciedesdrakkars.com/chronobiane-lp-19-mg"
  ]
};
  for(const [id,[image,credit]] of Object.entries(visuelsPEC)) Object.assign(D.PRODUITS_COMPTOIR[id],{image,credit});
    Object.assign(D.PRODUITS_COMPTOIR, {
    acerumenUnidose: {
      nom:"A-Cérumen · unidoses de 2 mL", type:"Tensioactifs · dispositif dès 6 mois",
      usage:"Alternative pour ramollir un bouchon confirmé, une fois l’intégrité du tympan vérifiée. Le spray a son propre mode d’emploi.",
      posologie:"Instiller une demi-unidose par oreille, masser la base, laisser agir environ une minute, laisser s’écouler puis rincer selon la notice. Matin et soir 3 à 4 jours en cas de bouchon.",
      source:"ophtaACerumen",
      image:"https://giphar-giphar-storage.omn.proximis.com/Imagestorage/imagesSynchro/0/0/e7c9b3d809b87ce8d38b548238b1936c60267ccb_image_3518646060724.jpg",
      credit:"https://www.giphar.fr/fp-solution-pour-oreilles-unidoses-10x2ml-hygiene-des-oreilles-a-cerumen"
    },
    doculyse: {
      nom:"Quies Doculyse · spray 30 mL", type:"Docusate de sodium · dispositif dès 6 mois",
      usage:"Alternative sans rinçage lorsque le bouchon et l’intégrité du tympan ont été vérifiés.",
      posologie:"1 à 2 pulvérisations dans l’oreille, laisser agir 15 minutes, puis essuyer la partie externe de l’oreille. En cas d’échec, faire examiner l’oreille.",
      source:"ophtaDoculyse",
      image:"https://cdn.redcare-pharmacie.fr/images/BE0/254/441/9/BE02544419-p1.jpg",
      credit:"https://www.redcare-pharmacie.fr/hygiene-et-sante/BE02544419/quies-doculyse-solution-oreilles.htm"
    }
  });
  pratiquesPEC.c8.p.push("acerumenUnidose", "doculyse");
  pratiquesPEC.c8.a = "Vérifions que votre gêne correspond bien à un bouchon et que le tympan est intact. Je vous explique ensuite comment utiliser un seul des produits proposés. Sans amélioration après trois à quatre jours, ou si douleur, écoulement ou baisse brutale, faites examiner l’oreille.";
  pratiquesPEC.c9.t.push("4.0");
  pratiquesPEC["petit-ed1-1"].note = "L’ED fait préciser l’exposition aux UV, le délai, la protection portée, une éventuelle projection, les lentilles, la douleur, la photophobie et la vision. Le cercle périkératique peut se limiter au pourtour de la cornée. Le professeur accepte l’orientation anticipée dans ce scénario. La diapo détaille aussi les conseils pour la forme typique retenue à l’officine. Ici, la baisse d’acuité conduit à orienter en urgence.";
  pratiquesPEC["petit-ed1-6"].note = "Commence par les signes de gravité et le port de lentilles. L’ED précise le contexte d’avril ou mai, l’absence de grossesse et de traitement essayé, et la prise de Lamictal et d’Optilova. Explique quel symptôme chaque produit vise. Propose un collyre si signes oculaires isolés, une option nasale pour la rhinite ou une option orale si symptômes plus diffus. Réévalue à cinq jours, plus tôt si aggravation.";
  pratiquesPEC["petit-ed1-10"].t.push("4.3");
  for (const [id, refs] of Object.entries({
    c2:["ophtaOeil"], c3:["ophtaCM", "rcpCromabak"], c8:["ophtaCM","ophtaBouchon"],
    c9:["ophtaSurdite"], "petit-lentilles":["ophtaCM","ophtaOeil"],
    "petit-ed1-1":["ophtaEd"], "petit-ed1-6":["ophtaEd"], "petit-ed1-10":["ophtaEd"]
  })) {
    const cas = D.CAS.find(c => c.id === id);
    cas.sources = [...new Set([...(cas.sources || []), ...refs])];
  }

    Object.assign(D.PRODUITS_COMPTOIR.loceryl, {
    image:"https://cdn.redcare-pharmacie.fr/images/F10/58/127/F10058127-p15.jpg",
    credit:"https://www.redcare-pharmacie.fr/medicaments/F10058127/loceryl-amorolfine-5.htm",
    usage:"Amorolfine pour une atteinte limitée après vérification de l’ongle et du terrain. Le vernis résiste à l’eau.",
    posologie:"1 à 2 applications par semaine. Retirer le vernis antérieur, limer la partie atteinte avec une lime réservée à cet usage, nettoyer, appliquer et nettoyer la spatule selon la notice."
  });
  Object.assign(D.PRODUITS_COMPTOIR.myconail, {
    image:"https://cdn.pharma-gdd.com/cache/product_thumbnail/6d79636f6e61696c2d626f782d66722d336451681e0d.jpg",
    credit:"https://www.pharma-gdd.com/fr/mycose-des-ongles",
    usage:"Ciclopirox pour une atteinte limitée après vérification de l’ongle et du terrain. Vernis hydrosoluble.",
    posologie:"1 fois par jour le soir. Laver et sécher, appliquer sur tout l’ongle, 5 mm autour et si possible sous le bord libre, sans limage ni dissolvant. Laisser sécher 30 secondes et ne pas mouiller pendant 6 h."
  });
  pratiquesPEC["petit-ed1-23"].note += " L’ED conseille aussi de laver le linge en contact (dont doudou, bonnet, oreiller et manteau), de recourir au sèche-linge chaud quand l’étiquette le permet et de vérifier la notice si un produit d’environnement est utilisé. Il faut aspirer, aérer et tenir l’enfant asthmatique et les animaux hors de la pièce.";
  for (const [id, source] of [["c10","dermatoCM4"],["c11","dermatoCM4"],["petit-ongle","dermatoCM4"],["petit-ed1-23","dermatoED23"]]) {
    const cas = D.CAS.find(c => c.id === id);
    cas.sources = [...new Set([...(cas.sources || []), source])];
  }

  Object.assign(D.SRC, {
    tabacCM: {label:"Thomas Petit · CM1, ronéo du 18/09/2026", url:"https://drive.google.com/file/d/12I7c4H2c3H3QD3juLOOIkO_glBEjlXk-/view"},
    tabacED: {label:"Thomas Petit · ED 1 partie 2, cas 37 et discussion sur 5 cigarettes/j", url:"https://drive.google.com/file/d/1wMmg7TMtuQZsSF5oR-b7qFNbBjdrDeVq/view"},
    tabacEcart: {label:"Tabac info service · Fumer avec un patch", url:"https://www.tabac-info-service.fr/questions-reponses/04_questions-mises-en-ligne/fumer-avec-des-patchs"},
    tabacGrossesse: {label:"Assurance Maladie · Tabac et grossesse", url:"https://www.ameli.fr/node/535"},
    tabacContraception: {label:"HAS · Contraception et risque cardiovasculaire", url:"https://www.has-sante.fr/upload/docs/application/pdf/2013-09/13e_version_contraception_cardiop1-220713.pdf"},
    tabacChampix: {label:"EMA · Champix, RCP", url:"https://www.ema.europa.eu/fr/documents/product-information/champix-epar-product-information_fr.pdf"},
    tabacZyban: {label:"Base publique · Zyban LP, RCP", url:"https://base-donnees-publique.medicaments.gouv.fr/medicament/64556383/extrait"}
  });
  const edSevrage = D.CAS.find(c => c.id === "petit-ed1-37");
  edSevrage.sources = ["tabacED", "tabacCM", "notice-patch21", "notice-comprime1", "notice-sprayFruit"];
  pratiquesPEC["petit-ed1-37"].t.push("0.3", "1.3");
  pratiquesPEC["petit-ed1-37"].p.push("sprayFruit");
  pratiquesPEC["petit-ed1-37"].a = "On peut partir sur le patch 21 mg sur 24 h avec un comprimé à sucer choisi ensemble. Prenez-le au début de l’envie et notez combien vous en utilisez. On se revoit dans sept jours pour faire le point sur le manque, la nuit et le goût.";
  pratiquesPEC["petit-ed1-37"].note = "Fagerström à 5 dans l’ED. Demande à J7 combien de comprimés le patient a utilisés, comment il les a pris, quand surviennent les envies et s’il a refumé. Pour une présentation à 2 mg, l’ED discute une option à 4 mg si le manque persiste. Le comprimé Nicotinell à 1 mg illustré suit un autre schéma. Les formes rapides présentées sont des options à choisir selon le produit, le goût et les prises. Un écart isolé sans symptôme n’impose pas de retirer le patch. Si des cauchemars gênent, revoir la couverture nocturne.";
  pratiquesPEC["petit-tabac-envies"].p.push("sprayFruit");
  pratiquesPEC["petit-tabac-envies"].t.push("1.3");
  for (const id of ["c4", "c5", "petit-tabac-envies"]) {
    const cas = D.CAS.find(c => c.id === id);
    cas.sources = [...new Set([...(cas.sources || []), "tabacCM"])];
  }

  const casOubliLeeloo = D.CAS.find(c => c.id === "petit-ed1-32");
  casOubliLeeloo.sources.push("cuLeeloo", "cuEllaRcp", "cuOMS");
  pratiquesPEC["petit-ed1-32"].t.push("3.0", "4.0");
  pratiquesPEC["petit-ed1-32"].p.push("diuCuivre");
  pratiquesPEC["petit-ed1-32"].a = "Votre pilule a 19 heures de retard et le rapport de lundi date de plus de trois jours. Dans ce délai, l’ulipristal est l’option en comprimé après vérification des interactions. On peut aussi organiser une pose de DIU au cuivre. Fixons ensemble la reprise de votre pilule, les préservatifs et le test à J21.";
  pratiquesPEC["petit-ed1-32"].note = "L’ED donne ulipristal 30 mg, une nouvelle dose si vomissement dans les trois heures, et la prise du comprimé oublié. La diapo 109 et l’OMS décrivent l’intérêt de différer la reprise hormonale de cinq jours après l’ulipristal. Le RCP permet la poursuite avec protection barrière jusqu’aux prochaines règles. Détailler les consignes selon le référentiel utilisé. Vérifier le numéro du comprimé et les autres oublis. La ronéo écarte les oublis complexes de Qlaira et des pilules à doses variables.";
  const casEfavirenz = D.CAS.find(c => c.id === "petit-ed1-33");
  casEfavirenz.sources.push("cuCM");
  pratiquesPEC["petit-ed1-33"].t.push("4.0");
  pratiquesPEC["petit-ed1-33"].p.unshift("diuCuivre");
  pratiquesPEC["petit-ed1-33"].note = "Recherche les inducteurs pris dans les quatre dernières semaines. Avec l’éfavirenz, privilégie le DIU au cuivre. S’il est impossible ou refusé, explique pourquoi deux comprimés de NorLevo 1,5 mg se prennent ensemble dans les 72 h et prévois le test à J21. Aborde le suivi VIH et la prévention des IST avec tact. Discute d’une contraception régulière adaptée au traitement.";
  for (const field of ["image", "credit"]) {
    D.PRODUITS_COMPTOIR.norlevoStandard[field] = D.PRODUITS_COMPTOIR.norlevoInducteur[field];
  }

  Object.assign(D.SRC, {
    anxCM: {label:"Thomas Petit · Ronéo CM6 du 02/10/2026", url:"https://drive.google.com/file/d/1XVGPb2JWcF2ZhHjcpD-On8TX4rSStWJD/view"},
    anxDiapos: {label:"Thomas Petit · Anxiété, insomnie et fatigue, 46 diapos", url:""},
    anxAnses: {label:"Anses · Précautions des compléments à base de mélatonine", url:"https://www.anses.fr/fr/actualite/lanses-recommande-certaines-populations-deviter-consommation-complements-alimentaires"},
    anxCircadin: {label:"EMA · Circadin, RCP", url:"https://www.ema.europa.eu/fr/documents/product-information/circadin-epar-product-information_fr.pdf"},
    anxSlenyto: {label:"EMA · Slenyto, RCP", url:"https://www.ema.europa.eu/fr/documents/product-information/slenyto-epar-product-information_fr.pdf"},
    anxHAS: {label:"HAS · Benzodiazépines et insomnie", url:"https://www.has-sante.fr/jcms/c_2015058"},
    anxDeprescrire: {label:"Réseau canadien de déprescription · Sédatifs", url:"https://www.reseaudeprescription.ca/video-sedatifs"},
    anxHedrine: {label:"Hedrine · Interactions plantes et médicaments", url:"https://hedrine.ulb.be/"},
    anxValeriane: {label:"MSKCC · Valériane", url:"https://www.mskcc.org/cancer-care/integrative-medicine/herbs/valerian"},
    anxEtifoxine: {label:"Ordre des pharmaciens · Étifoxine, risques hépatiques et cutanés", url:"https://www.ordre.pharmacien.fr/les-communications/focus-sur/les-actualites/reactions-cutanees-graves-et-cytolyse-hepatique-avec-etifoxine-gelules-50-mg-stresam-et-generiques-nouvelles-contre-indications-mises-en-garde"},
    anxApnees: {label:"Assurance Maladie · Symptômes et diagnostic de l’apnée du sommeil", url:"https://www.ameli.fr/assure/sante/themes/apnee-du-sommeil/symptomes-diagnostic-evolution"}
  });
  const edInsomnie = D.CAS.find(c => c.id === "petit-ed1-13");
  edInsomnie.sources.push("anxCM", "notice-donormylSommeil", "anxAnses");
  pratiquesPEC["petit-ed1-13"].t.push("0.6");
  pratiquesPEC["petit-ed1-13"].a = "On choisit d’abord deux habitudes de sommeil à tester. Apportez-moi le nom des deux traitements pour la tension et de votre contraception pour que je puisse vérifier s’ils jouent sur le sommeil et si une option en pharmacie vous convient. On refait le point si les réveils persistent ou si vous êtes plus gênée la journée.";
  pratiquesPEC["petit-ed1-13"].note = "Le débrief propose une mélatonine 1,9 mg biphasique après évaluation des habitudes et traitements. Chronobiane LP illustre cette forme, la marque n’est pas donnée dans l’ED. La doxylamine est aussi évoquée pour un usage bref après vérification. Interroge sur les deux traitements pour la tension, dont une éventuelle toux nocturne sous IEC. Les exemples sont à discuter après vérification des traitements.";
  const casApnees = D.CAS.find(c => c.id === "petit-sommeil");
  casApnees.sources.push("anxDiapos", "anxApnees");
  pratiquesPEC["petit-sommeil"].t.unshift("2.2");
  const casDonormyl = D.CAS.find(c => c.id === "c16");
  casDonormyl.sources.push("notice-donormylSommeil");
  pratiquesPEC.c16.p.push("donormylSommeil");
  pratiquesPEC.c16.note = "Le Donormyl est le produit demandé dans le cas. La fiche de la boîte sert à repérer la contre-indication en cas de risque de rétention urinaire. Chez ce patient âgé avec troubles urinaires, expliquer aussi le risque de somnolence, de confusion et de chute.";
  pratiquesPEC.c17.t.push("1.0");
  for (const id of ["c14", "c15", "c17", "c18", "c19"]) {
    const cas = D.CAS.find(c => c.id === id);
    cas.sources = [...new Set([...(cas.sources || []), "anxDiapos"])];
  }


  Object.assign(D.SRC, {
    brulureAmeli: {label:"Assurance Maladie · Brûlures", url:"https://www.ameli.fr/assure/sante/urgence/accidents-domestiques/brulures-peau"},
    urgCM: {label:"Thomas Petit · Ronéo CM7, Premiers soins et urgences", url:"https://drive.google.com/file/d/1wendmAxbd2VE_QdbIVqJbLPsyiBZoGlW/view"},
    urgDiapos: {label:"Thomas Petit · Premiers soins et urgences, 132 diapos", url:""},
    urgRCPCroixRouge: {label:"Croix-Rouge · Arrêt cardiaque", url:"https://www.croix-rouge.fr/les-gestes-de-premiers-secours/arret-cardiaque"},
    urgPlaie: {label:"Assurance Maladie · Coupure cutanée", url:"https://www.ameli.fr/assure/sante/urgence/accidents-domestiques/coupure-cutanee"},
    urgTetanos: {label:"Ministère de la Santé · Calendrier vaccinal et plaies", url:"https://sante.gouv.fr/prevention-en-sante/preserver-sa-sante/calendrier-vaccinal"},
    urgMorsure: {label:"Assurance Maladie · Morsure de chien ou chat", url:"https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/morsure-chien-chat"},
    urgNez: {label:"Assurance Maladie · Épistaxis", url:"https://www.ameli.fr/assure/sante/urgence/pathologies/epistaxis-saignement-de-nez"},
    urgPiqures: {label:"Assurance Maladie · Hyménoptères", url:"https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/piqures-guepes-abeilles-frelons-bourdons"},
    urgPiquresEte: {label:"Assurance Maladie · Morsures et piqûres estivales", url:"https://www.ameli.fr/assure/actualites/morsures-et-piqures-les-bons-reflexes-face-aux-petits-maux-de-l-ete"},
    urgThorax: {label:"Assurance Maladie · Douleur thoracique", url:"https://www.ameli.fr/assure/sante/themes/douleur-thoracique/reconnaitre-agit-urgence"},
    urgHASAVK: {label:"HAS · Surdosages en AVK", url:"https://www.has-sante.fr/jcms/c_682188/prise-en-charge-des-surdosages-des-situations-a-risque-hemorragique-et-des-accidents-hemorragiques-chez-les-patients-traites-par-antivitamines-k-en-ville-et-en-milieu-hospitalier"},
    urgRespirationRapide: {label:"ANZCOR · Premiers secours en cas de respiration rapide", url:"https://www.anzcor.org/home/first-aid/guideline-9-2-8-first-aid-management-of-rapid-breathing-including-panic-attack"},
    urgGlycemie: {label:"Assurance Maladie · Hypoglycémie", url:"https://www.ameli.fr/assure/sante/themes/diabete-adulte/diabete-symptomes-evolution/acido-cetose-hypoglycemie-hyperglycemie"},
    urgEpilepsie: {label:"Assurance Maladie · Épilepsie et appel aux secours", url:"https://www.ameli.fr/assure/sante/themes/epilepsie/symptomes-diagnostic"},
    urgBaqsimiEMA: {label:"EMA · Baqsimi, RCP", url:"https://www.ema.europa.eu/fr/documents/product-information/baqsimi-epar-product-information_fr.pdf"},
    urgNyxoidEMA: {label:"EMA · Nyxoid, RCP", url:"https://www.ema.europa.eu/fr/documents/product-information/nyxoid-epar-product-information_fr.pdf"},
    urgCystite: {label:"Assurance Maladie · Dépistage de la cystite en pharmacie", url:"https://www.ameli.fr/assure/sante/themes/cystite/cystite-pharmacie-depistage-antibiotique"}
  });
  D.SRC["notice-urgSteri"].label = "3M · Instructions de pose et retrait";
  D.SRC["notice-urgCoalgan"].label = "HAS · Coalgan, mode d’utilisation";
  for (const [id, refs] of Object.entries({
    c20:["urgCM", "brulureAmeli"], c21:["urgCM", "urgPiqures", "notice-urgEpipen"],
    c25:["urgCM", "urgDiapos"], "petit-thorax":["urgDiapos", "urgThorax"]
  })) {
    const cas = D.CAS.find(c => c.id === id);
    cas.sources = [...new Set([...(cas.sources || []), ...refs])];
  }
  const casGuepe = D.CAS.find(c => c.id === "c21");
  Object.assign(casGuepe.options.find(o => o.correct), {
    texte:"Appeler le 15 immédiatement et donner l’adrénaline IM si un dispositif adapté est disponible, dans le cadre de l’officine, pendant l’alerte. Adapter la position et rester avec le patient.",
    pourquoi:"Les signes respiratoires et circulatoires imposent de traiter une anaphylaxie immédiatement. L’absence de stylo personnel impose de signaler au 15 le matériel disponible sur place."
  });
  casGuepe.synthese[1] = "**Adrénaline IM dans la cuisse et appel immédiat au 15** si le dispositif adapté est disponible. Demander à l’équipe de préparer l’auto-injecteur pendant l’appel si possible.";
  casGuepe.synthese[2] = "Sans auto-injecteur disponible, alerte immédiate et gestes guidés. Rester avec le patient. Surveillance médicale après l’événement.";
  pratiquesPEC.c21.p.push("urgEpipen");
  pratiquesPEC.c21.a = "Votre voix change et vous respirez mal après la piqûre. On appelle le 15 maintenant. Nous vérifions le stylo d’adrénaline disponible et je reste à côté de vous.";
  pratiquesPEC.c21.note = "La piqûre, l’urticaire diffuse et l’atteinte respiratoire font suspecter une anaphylaxie. Le patient n’a pas de stylo personnel. Chercher immédiatement le dispositif d’adrénaline de l’officine pendant l’appel. Le stylo montré correspond à l’adulte de ce scénario, sous réserve de disponibilité.";
  pratiquesPEC.c25.t.unshift("0.0");
  pratiquesPEC["petit-thorax"].t.unshift("0.0");

  Object.assign(D.SRC, {
    voyageDiapos: {label:"Thomas Petit · Le voyageur, 45 diapos", url:""},
    voyageCM: {label:"Thomas Petit · Ronéo CM2 du 18/09/2026", url:"https://drive.google.com/file/d/16ot4W-VoyF88WFOw-FUQWY4q_cfuk3YS/view"},
    voyageHCSP: {label:"HCSP · Recommandations sanitaires aux voyageurs 2026", url:"https://www.hcsp.fr/Explore.cgi/AvisRapportsDomaine?clefr=1528"},
    voyageTyphoide: {label:"HCSP · Typhoïde au Sénégal, actualisation d’octobre 2026", url:"https://www.hcsp.fr/explore.cgi/avisrapportsdomaine?clefr=1557"},
    voyageSenegal: {label:"France Diplomatie · Sénégal, santé et voyage", url:"https://www.diplomatie.gouv.fr/fr/information-par-pays/senegal/conseils-aux-voyageurs-sante"}
  });
  for (const [id, refs] of Object.entries({
    c6:["voyageCM", "voyageSenegal", "voyageTyphoide", "notice-repulsif"],
    c7:["voyageCM", "voyageHCSP"],
    "petit-diarrhee-voyage":["voyageCM", "notice-adiaril", "notice-voyAquatabs", "notice-voyImodiumcaps"]
  })) {
    const cas = D.CAS.find(c => c.id === id);
    cas.sources = [...new Set([...(cas.sources || []), ...refs])];
  }
  const departSenegal = D.CAS.find(c => c.id === "c6");
  departSenegal.questions.push(Q("poids", "Quel est le poids actuel de votre fils ?", "Je n’ai pas son poids récent.", true, "Le poids est nécessaire pour vérifier la présentation et la posologie prescrites."));
  departSenegal.options.find(o => o.correct).texte = "Orienter rapidement pour évaluer vaccins et prophylaxie prescrite, et conseiller dès maintenant un répulsif autorisé adapté à l’âge, une moustiquaire et des vêtements couvrants.";
  departSenegal.note = "Situation d’entraînement construite à partir du programme du CM2 : trois semaines en zone rurale, départ dans douze jours, enfant de 4 ans. Vérifier le poids, les escales et le carnet. Utiliser les recommandations sanitaires à jour pour le paludisme, les vaccins et les répulsifs.";
  pratiquesPEC.c6.t.push("3.4", "5.7");
  pratiquesPEC.c6.note = "Demande le poids, les escales et les vaccinations. La boîte à 50 % est un exemple avec des conditions précises dès 2 ans, à vérifier sur l’étiquette et selon le terrain. Fais expliquer les gestes de protection et la conduite si fièvre sur place ou après retour.";
  pratiquesPEC.c7.note = "Demande le nom de la prophylaxie, la date de la dernière prise, les zones et la date de sortie, sans retarder la consultation. Avec 39 °C, retour du Cameroun et vomissement, l’évaluation du paludisme est urgente aujourd’hui.";
  pratiquesPEC["petit-diarrhee-voyage"].t.push("1.8");
  pratiquesPEC["petit-diarrhee-voyage"].p.push("voyAquatabs", "voyImodiumcaps");
  pratiquesPEC["petit-diarrhee-voyage"].note = "En trek, fais reformuler comment préparer l’eau, puis le SRO. Le lopéramide illustré est une option chez l’adulte pour une diarrhée aqueuse gênante sans signe de gravité. Demande à quelle distance se trouvent les soins et convenez du seuil pour demander de l’aide.";
  D.PRODUITS_COMPTOIR.repulsif.type = "Répulsif cutané • vérifier la notice selon l’âge";
  D.PRODUITS_COMPTOIR.repulsif.usage = "Compléter par vêtements et moustiquaire. Le fabricant indique une utilisation dès 24 mois, avec précautions selon l’âge, les antécédents et le contexte. Chez l’enfant, l’adulte applique le produit en évitant les mains.";

  Object.assign(D.SRC, {
    orthoSubstitution: {label:"Légifrance · Substitution de dispositifs médicaux, L5125-23-3", url:"https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006072665/LEGISCTA000006171370/2026-08-15/"},
    orthoImmobilisation: {label:"Assurance Maladie · Surveillance pendant l’immobilisation", url:"https://www.ameli.fr/assure/sante/themes/fracture-de-la-jambe/surveillance-medicale-arret-reprise-activite"},
    sportDiapos: {label:"Thomas Petit · Pathologies du sportif, 46 diapos", url:""},
    sportCM5: {label:"Thomas Petit · Ronéo CM5 du 22/09/2026", url:"https://drive.google.com/file/d/13XrU6ODmYg--VVHRyTSyCHAdpraJBF0I/view"},
    sportCM6: {label:"Thomas Petit · Ronéo CM6 du 02/10/2026", url:"https://drive.google.com/file/d/1XVGPb2JWcF2ZhHjcpD-On8TX4rSStWJD/view"},
    sportHASCheville: {label:"HAS · Entorse latérale de cheville, avis 2025", url:"https://www.has-sante.fr/upload/docs/application/pdf/2025-05/_reco475_entorse_cheville_diagdiff.pdf"},
    sportAmeli: {label:"Assurance Maladie · Entorse, gestes et consultation", url:"https://www.ameli.fr/assure/sante/themes/entorse-cheville/bons-reflexes-que-faire"},
    sportHASDos: {label:"HAS · Lombalgie commune et drapeaux rouges", url:"https://www.has-sante.fr/jcms/c_2961857/fr/prise-en-charge-du-patient-presentant-une-lombalgie-commune-fiche-memo"},
    sportHASCoiffe: {label:"HAS · Tendinopathies de la coiffe", url:"https://www.has-sante.fr/upload/docs/application/pdf/2023-08/conduite_diagnostique_devant_une_epaule_douloureuse_non_traumatique_de_ladulte_et_prise_en_charge_des_tendinopathies_de_la_c.pdf"},
    sportRhabdo: {label:"Base publique · Clarithromycine et simvastatine", url:"https://base-donnees-publique.medicaments.gouv.fr/medicament/62901197/extrait"},
    sportMuscle: {label:"Assurance Maladie · Déchirure musculaire", url:"https://www.ameli.fr/assure/sante/themes/dechirure-musculaire/bons-reflexes-consultation-medicale"},
    sportAmpoules: {label:"Assurance Maladie · Ampoules, soins et orientation", url:"https://www.ameli.fr/assure/sante/themes/ampoules-cloques/que-faire-quand-consulter"},
    sportAFLD: {label:"AFLD · Liste des substances et méthodes interdites", url:"https://www.afld.fr/la-lutte-antidopage/les-regles-antidopage/la-liste-des-substances-et-methodes-interdites/"}
  });
  D.SRC["notice-sportFroid"].label = "Assurance Maladie · Froid protégé après traumatisme";
  for (const [id, refs] of Object.entries({
    c12:["sportCM5", "sportHASCheville"], c13:["sportCM5", "sportRhabdo"],
    "petit-sport-retour":["sportCM5", "sportHASCheville"],
    "petit-ed1-39":["sportCM5", "sportHASCheville", "sportAmeli"]
  })) {
    const cas = D.CAS.find(c => c.id === id);
    cas.sources = [...new Set([...(cas.sources || []), ...refs])];
  }
  pratiquesPEC.c12.p.push("sportFroid");
  pratiquesPEC.c12.note = "L’incapacité de faire quatre pas et la douleur osseuse justifient un examen aujourd’hui. Le coussin de froid est un geste d’attente, avec un linge entre le froid et la peau.";
  pratiquesPEC.c13.t.push("2.3");
  pratiquesPEC.c13.note = "Sous simvastatine et clarithromycine, douleurs persistantes, faiblesse et urines foncées font craindre une rhabdomyolyse. Ne banalise pas sous le terme de courbatures. L’interaction contre-indiquée et les symptômes sont à transmettre immédiatement.";
  pratiquesPEC["petit-sport-retour"].t.push("3.3");
  pratiquesPEC["petit-sport-retour"].p.push("sportFroid");
  pratiquesPEC["petit-ed1-39"].t.push("3.2");
  pratiquesPEC["petit-ed1-39"].p.push("sportFroid");
  pratiquesPEC["petit-ed1-39"].a = "Votre fils peut marcher mais il boite depuis le basket. À son âge, faites examiner la cheville. En attendant, arrêtez le sport, surélevez la jambe et utilisez le froid à travers un linge. La compression doit rester légère et confortable.";
  pratiquesPEC["petit-ed1-39"].note = "Dans l’ED, enfant de 11 ans, appui possible avec boiterie, pas de craquement, bleu, œdème ni douleur osseuse au toucher rapportée. L’âge fait orienter dans le cadre du cours. Le débrief donne 15 min de froid trois fois par jour dans le GREC. La diapo de cours donne 10 min quatre fois par jour.";
  const edCheville = D.CAS.find(c => c.id === "petit-ed1-39");
  edCheville.questions.find(q => /déjà fait/.test(q.q)).r = "Jambe surélevée et glace pendant 15 minutes hier et ce matin.";

  const brulureMain = D.CAS.find(c=>c.id==="c20");
  brulureMain.questions[0].pourquoi="Refroidir localement sans retarder l’appel au 15.";
  Object.assign(brulureMain.options.find(o=>o.correct),{
    texte:"Appeler le 15 immédiatement. En parallèle, refroidir la main à l’eau tempérée, retirer le bracelet si possible, protéger avec un linge propre et garder l’enfant au chaud.",
    pourquoi:"L’âge, la main et les cloques justifient un appel immédiat. Ne pas attendre la fin du refroidissement."
  });
  brulureMain.hypothese.mecanisme[3]="**Appel immédiat au 15** et refroidissement local en parallèle.";
  brulureMain.synthese[0]="Le cours cite 15 minutes pour une brûlure limitée. Ici, **appeler le 15 immédiatement** et suivre ses consignes. Repère Ameli pour une brûlure thermique, eau tempérée autour de 20 °C pendant 20 minutes, sans refroidir l’enfant.";

  function pratiqueCas(c, fiche=false) {
    const p = pratiquesPEC[c.id];
    if (!p) return (CONSEILS_DOSSIERS[c.id] ? `<section class="card"><h3>À dire au patient</h3><p>${esc(CONSEILS_DOSSIERS[c.id])}</p></section>` : "") + encartProduits(c.produits);
    const choix = c.options.find(o=>o.correct);
    const groupes = pecGroupsFor(chapitreCas(c));
    const lecons = (c.id==="c15"?["urgence",...p.t]:p.t).map(pair=>{
      const [g,t]=pair.split(".");
      const groupe=pair==="urgence"?pecGroupsFor("urgence")[3]:groupes[g], sujet=groupe.topics[t||0];
      return `<details class="card"><summary><strong>${esc(sujet.title==="Restituer avant de relire"?groupe.title:sujet.title)}</strong></summary><div class="stack pec-content">${sujet.cards.map(card=>`<section class="stack"><h3>${esc(card.title)}</h3>${pecRecallAnswer(card)}</section>`).join("")}</div></details>`;
    }).join("");
    return `<div class="stack">
      ${fiche?`<p class="small">${esc(origineCas(c))}</p><p class="small">${sources(c.sources)}</p><p>${esc(c.patient)}</p><p class="citation">« ${esc(c.demande)} »</p>
        <h3>Les questions à poser</h3>${c.questions.filter(q=>q.attendue).map(q=>`<div><strong>${esc(q.q)}</strong><p>« ${esc(q.r)} »</p><p class="small">${fmt(q.pourquoi||"")}</p></div>`).join("")}
        <h3>${fmt(c.hypothese.attendu)}</h3>${ulf(c.hypothese.mecanisme)}
        <p><strong>${esc(choix.texte)}</strong></p><p>${texteRisque(choix.pourquoi)}</p>${listeContreIndications(c.synthese)}
        <details><summary>Pourquoi écarter les autres choix ?</summary>${c.options.filter(o=>!o.correct).map(o=>`<p><s>${esc(o.texte)}</s></p><p>${texteRisque(o.pourquoi)}</p>`).join("")}</details>`:""}
      ${p.note?`<section class="fc-focus"><h3>${c.numeroED ? "Repères de l’ED · cas " + c.numeroED : "Point de vigilance"}</h3><p>${esc(p.note)}</p></section>`:""}
      <section class="card stack"><h3>Comment le dire au comptoir</h3><p class="citation">« ${esc(p.a)} »</p>
      ${c.id==="c20"?sources(["brulureAmeli"]):""}</section>
      ${p.p.length?encartProduits(p.p, c.id==="chalumeau-chaleur"?"Sur ordonnance uniquement":c.id==="petit-ed1-13"?"Exemple de l’ED · après vérification du traitement":c.id==="c16"?"Produit demandé · contre-indiqué dans ce cas":p.p.length>1?"Exemples à adapter · vérifier les associations":"Exemple pratique"):""}
      <h3>Revoir les points du cours</h3>${lecons}
    </div>`;
  }
  function situationsFiche(f) {
    const liste=casComptoir().filter(c=>pratiquesPEC[c.id] && chapitreCas(c)===f.id);
    if(!liste.length)return "";
    return `<section class="stack" id="f-situations" style="scroll-margin-top:12rem"><h2>Situations au comptoir · ${liste.length}</h2>${liste.map(c=>`<details id="pec-cas-${c.id}" class="fc-accordion" style="scroll-margin-top:12rem"><summary><span>${esc(titreCas(c))}</span><span class="fc-chevron">⌄</span></summary>
      <div class="fc-detail stack">${S.cas?.id===c.id && S.cas.etape===5?'<button class="btn ghost" data-a="retour-correction">Retour à ma correction</button>':""}${pratiqueCas(c,true)}</div></details>`).join("")}</section>`;
  }

  function encartProduits(ids, titre = "Produits et modes d’emploi") {
    if (!ids?.length) return "";
    return `<section class="stack produits-conseil"><h2>${esc(titre)}</h2>
      ${ids.map(id => {
        const p = D.PRODUITS_COMPTOIR[id];
        return `<article class="card produit-conseil">
          ${p.image ? `<a href="${esc(p.credit||p.image)}" target="_blank" rel="noopener noreferrer" style="max-width:min(100px,23vw)" class="small"><img src="${esc(p.image)}" width="100" height="100" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="${esc(p.nom)}" onerror="this.hidden=true"><span class="produit-credit">Voir le visuel ↗</span></a>` : ""}
          <div class="stack"><h3>${esc(p.nom)}</h3><p class="small">${esc(p.type)}</p>
          <p>${esc(p.usage)}</p><p><strong>Mode d’emploi</strong> · ${esc(p.posologie)}</p>
          <p class="small">${sources([p.source])}</p></div></article>`;
      }).join("")}</section>`;
  }

  function examensDuCours(id) {
    const ordos = {
      anemies: ["o13", "o19"],
      bipolaire: ["o34"],
      commentaire: ["o13", "o14", "o19", "o51", "o52", "o53", "o54", "o55"],
    };
    const linked = new Set([...ENTRAINEMENT.seances.filter(s=>s.fiche===id).flatMap(s=>s.ids), ...(D.CAS_COURS[id] || []), ...(ordos[id] || []), ...(REPERES_COURS[id]?.[4]||[])]);
    return ENTRAINEMENT.groupes.ed.flatMap(([, ids]) => ids.filter(subjectId => linked.has(subjectId)));
  }

  function entrainementsCours(fiche) {
    const ids = D.CAS_COURS[fiche.id];
    const clinique = ids?.find(id => dossiersCliniques[id]);
    const exams = examensDuCours(fiche.id);
    return `<section class="card stack" id="f-exercices"><h2>S’entraîner après le cours</h2>
      <button class="btn primary block" data-a="cours-examens" data-id="${fiche.id}">${exams.length ? "Simuler un sujet de ce cours" : "Ouvrir Examens"}</button>
      ${clinique ? `<button class="btn ghost block" data-a="${dossiersCliniques[clinique].ordonnance ? "ordo-open" : "cas-open"}" data-id="${dossiersCliniques[clinique].ordonnance || clinique}">Ouvrir le dossier clinique</button>` : ids?.length ? `<button class="btn ghost block" data-a="cas-par-cours" data-id="${fiche.id}">Choisir un cas de ce cours</button>` : ""}</section>`;
  }

  // Seul le texte pédagogique est indexé, jamais les brouillons ou les sauvegardes.
  const normaliserRecherche = txt => norm(txt).replace(/œ/g,"oe").replace(/[^a-z0-9]+/g," ").trim();
  const motsRecherche = txt => normaliserRecherche(txt).split(" ").filter(Boolean);
  const indexCours = new Map();
  function texteCours(f) {
    if (!indexCours.has(f.id)) {
      const texte = [];
      ajouter(REPERES_COURS[f.id]?.slice(0,3));
      function ajouter(x) {
        if (typeof x === "string") {
          if (!/^https?:|^data:/.test(x)) texte.push(x);
        } else if (x && typeof x === "object") Object.values(x).forEach(ajouter);
      }
      ajouter([f.title,f.source,f.priority,f.exam,f.atelier,f.rappel,f.reperesOrdo,f.answer,
        f.sections.map(s=>[s.title,s.items]),COURS_PEC[f.id]]);
      if (f.id === "dermato") ajouter([PEC_DERMATO,PEC_PROTOCOLS]);
      if (f.id === "voyage") ajouter(VOYAGE_DETAIL);
      if (f.id === "attelles") ajouter(ORTHO_GUIDE);
      for (const id of [...(PRODUITS_COURS[f.id] || []),...f.sections.flatMap(s=>s.produits || [])]) {
        const p = D.PRODUITS_COMPTOIR[id];
        if (p) ajouter([p.nom,p.usage,p.posologie]);
      }
      indexCours.set(f.id,normaliserRecherche(texte.join(" ")));
    }
    return indexCours.get(f.id);
  }
  function repereCours() {
    const mots = motsRecherche(S.ficheRecherche);
    if (!mots.length) return "";
    return `<button class="chip" data-a="passage">Repérer « ${esc(S.ficheRecherche)} » dans le cours</button>`;
  }
  function passage(btn) {
    const mots = motsRecherche(S.ficheRecherche);
    const zone = document.getElementById("f-chapitres");
    const candidats = [...zone.querySelectorAll("summary,h2,h3,p,li,dt,dd,td,th")];
    const scores = candidats.map(el => {
      const txt = normaliserRecherche(el.textContent);
      return mots.filter(m=>txt.includes(m)).length;
    });
    const max = Math.max(0,...scores);
    const hits = candidats.filter((_,i)=>scores[i] === max && max);
    if (!hits.length) { btn.textContent = "Aucun passage dans les chapitres"; return; }
    const i = Number(btn.dataset.next || 0) % hits.length;
    const el = hits[i];
    for (let parent = el.closest("details"); parent; parent = parent.parentElement.closest("details")) parent.open = true;
    zone.querySelector(".passage-actif")?.classList.remove("passage-actif");
    el.classList.add("passage-actif");
    el.tabIndex = -1;
    el.focus({preventScroll:true});
    el.scrollIntoView({block:"center"});
    btn.dataset.next = (i+1) % hits.length;
    btn.textContent = "Passage " + (i+1) + "/" + hits.length + (hits.length>1 ? " · Suivant" : " · Revoir");
  }
  function listeFichesCours(recherche = "") {
    const termes = motsRecherche(recherche);
    const trouvees = FICHES_COURS.filter(f => termes.every(t => texteCours(f).includes(t)));
    if (!trouvees.length) return '<p class="muted">Aucune fiche trouvée.</p>';
    return sectionsCours.map(([id, titre]) => {
      const fiches = trouvees.filter(f => f.group === id);
      if (!fiches.length) return "";
      const cartes = fiches.map(f => `<button class="card tap fc-entry" data-a="fiche-ouvrir" data-id="${esc(f.id)}"><span><strong>${esc(f.title)}</strong><small>${esc(f.source)}</small></span>${ic("chevron")}</button>`).join("");
      return `<section class="stack"><h2>${esc(titre)}</h2>${cartes}</section>`;
    }).join("");
  }

  function atelierCours(f) {
    if (!f.atelier?.length) return "";
    return `<section class="card stack"><h2>${f.group === "commentaire" ? "Méthode en trois temps" : "Réflexes au comptoir"}</h2>${ulf(f.atelier)}
      ${f.rappel ? `<p><strong>À retenir</strong> · ${fmt(f.rappel)}</p>` : ""}</section>`;
  }

  function reperesOrdonnance(f) {
    return `<section class="card stack"><h2>Quand je lis l’ordonnance</h2>
      <dl class="reperes-ordonnance">${f.reperesOrdo.map(([medicaments, classe, controle]) => `<div>
        <dt>${esc(medicaments)}</dt><dd><strong>${esc(classe)}</strong><p>${esc(controle)}</p></dd>
      </div>`).join("")}</dl></section>`;
  }

  function dispensationCours(f) {
    const liens = (f.relatedDispensation || []).map(id => FICHES_COURS.find(cours => cours.id === id)).filter(Boolean);
    const renvois = liens.length ? `<section class="card stack"><h2>Fiches liées</h2><div class="wrap">${liens.map(cours =>
      `<button type="button" class="chip" data-a="fiche-ouvrir" data-id="${esc(cours.id)}">${esc(cours.title)}</button>`).join("")}</div></section>` : "";
    const contenu = f.sections.map(section => {
      if (section.title === "Question de révision") {
        return `<section class="card stack"><h2>${esc(section.title)}</h2><p>${fmt(section.items[0])}</p>
          <details class="stack"><summary>Voir la réponse</summary><p>${fmt(f.answer)}</p></details></section>`;
      }
      return `<section class="card stack"><h2>${esc(section.title)}</h2>${ulf(section.items)}</section>`;
    }).join("");
    return reperesOrdonnance(f) + contenu + renvois;
  }

  let ph3Images = window.OFFICINA_PH3_PRIVATE_MAPS || {};
  let ph3ImportMessage = "";
  const ph3ByName = new Map(NEUROPSY_PH3.drugs.map(med => [med.name, med]));
  const ph3MedButton = name => `<button type="button" class="chip" data-a="ph3-medicament" data-id="${esc(name)}">${esc(name)}</button>`;

  function carteMentalePh3(map) {
    const names = [...new Set(map.spots.map(([name]) => name))];
    const markers = map.spots.map(([name, x, y, w, h]) =>
      `<button type="button" class="ph3-marker" data-a="ph3-repere" data-id="${esc(name)}"
        aria-label="Voir les repères · ${esc(name)}" title="${esc(name)}"
        style="left:${100*x/map.width}%;top:${100*y/map.height}%;width:${100*w/map.width}%;height:${100*h/map.height}%"></button>`).join("");
    const reperes = names.map(name => {
      const med = ph3ByName.get(name);
      return `<details class="card ph3-repere" id="ph3-repere-${esc(cleMedicament(name).replaceAll(" ", "-"))}">
        <summary><strong>${esc(name)}</strong>${med.brand ? " · " + esc(med.brand) : ""}<small>${esc(med.family)}</small></summary>
        <dl><dt>Indications et doses adultes</dt><dd>${fmt(med.dose)}</dd>
        <dt>Réflexe au comptoir</dt><dd>${texteRisque(med.reflex)}</dd>
        ${med.tobacco ? `<dt>Changement du tabagisme</dt><dd>${fmt(med.tobacco)}</dd>` : ""}</dl>
        <div class="wrap">${ph3MedButton(name)}<a class="chip" href="${esc(med.source)}" target="_blank" rel="noopener">RCP ou base publique</a></div>
      </details>`;
    }).join("");
    const image = ph3Images[map.asset] || (["https:", "http:"].includes(location.protocol) ? "assets/ph3/" + map.asset + ".webp" : "");
    return `<section class="stack ph3-annexe">
      ${image ? `<p class="small">Sélectionne une molécule sur la carte pour ouvrir ses repères. Sur téléphone, fais défiler la carte horizontalement ou utilise la liste en dessous.</p>
      <div class="ph3-map" tabindex="0" role="region" aria-label="Carte mentale originale, défilement horizontal">
        <figure><img src="${esc(image)}" width="${map.width}" height="${map.height}"
          alt="${esc(map.title)} · branches, couleurs et disposition du document PH3">
          ${markers}</figure>
      </div>
      <div class="wrap"><button type="button" class="chip" data-a="ph3-agrandir" data-id="${esc(map.asset)}">Ouvrir la carte originale en grand</button></div>`
      : `<section class="card stack"><label for="ph3-import"><strong>Importer les cartes originales PH3</strong></label>
        <input id="ph3-import" type="file" accept=".json,application/json" data-i="ph3-import">
        <p class="small">Choisis le fichier Officina_cartes_PH3.json. Les trois cartes sont conservées dans ce navigateur.</p>
        <p class="small" role="status">${esc(ph3ImportMessage)}</p></section>`}
      ${image && ph3ImportMessage ? `<p class="small" role="status">${esc(ph3ImportMessage)}</p>` : ""}
      <h2>Molécules · dispensation et examen</h2><div class="ph3-reperes">${reperes}</div>
      <h2>Rappel actif</h2>
      ${questionDuCours({id:map.id})}${map.prompts.map(([question, answer]) => `<details class="card"><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join("")}
    </section>`;
  }

  function renvoisNeuropsyPh3(item) {
    const maps = NEUROPSY_PH3.maps.filter(map => map.spots.some(([name]) => cleMedicament(name) === item.key));
    const liens = maps.map(map => `<button type="button" class="chip" data-a="med-vers-fiche" data-id="${esc(map.id)}">Voir la carte PH3 · ${esc(map.title.split(" · ")[0])}</button>`).join("");
    return liens ? `<div class="wrap">${liens}</div>` : "";
  }

  function vFichesCours() {
    if (S.pecMode === "jour") return pecRecallDaily();
    const f = S.ficheCours ? FICHES_COURS.find(x => x.id === S.ficheCours) : null;
    const map = f && NEUROPSY_PH3.maps.find(item => item.id === f.id);
    if (map) return `<header class="fc-sticky">
      <button class="back" data-a="fiche-retour">${ic("retour")} Toutes les fiches</button>
      <h1>${esc(map.title)}</h1><p class="muted">${esc(map.source)}</p></header>${carteMentalePh3(map)}`;
    const canRecall = f && pecRecallCatalog().groups.has(f.id);
    if (canRecall && S.pecMode === "actif") return `<header class="fc-sticky">
      <button class="back" data-a="fiche-retour">${ic("retour")} Toutes les fiches</button>
      <h1>${esc(f.title)}</h1><p class="muted">${esc(f.source)}</p></header>
      ${pecToolbar()}${pecRecallTree(f)}`;
    if (f) return `<div class="fc-sticky"><button class="back" data-a="fiche-retour">${ic("retour")} Toutes les fiches</button><p class="fc-eyebrow">FICHE DE RÉVISION · PH5</p><h1>${esc(f.title)}</h1><p class="muted">${esc(f.source)}</p></div>
      ${canRecall ? pecToolbar() : ""}
      ${f.group === "complement" ? `<p class="small muted">Support 2025–2026. Pour les CM et ED Fagnoni de 2026–2027, ouvrir AVC et AIT ou Infections ostéo-articulaires.</p>` : ""}
      <div class="wrap">${repereCours()}${apprendre(f)}<button class="chip" data-a="saut" data-s="chapitres">Chapitres</button>
        ${f.id === "ophtalmo" ? `<button class="chip" data-a="saut" data-s="situations">Cas comptoir</button>` : ""}
        <button class="chip" data-a="saut" data-s="exercices">Exercices</button></div>
      ${f.priority ? `<section class="fc-focus${COURS_PEC[f.id] ? " fc-focus-pec" : ""}"><strong>À retenir en priorité</strong><p>${fmt(f.priority)}</p></section>` : ""}
      ${f.exam ? `<section class="fc-exam"><strong>Annales / ED</strong><p>${fmt(f.exam)}</p></section>` : ""}
      ${f.id === "sport" ? `<button class="card tap fc-entry" data-a="fiche-ouvrir" data-id="attelles"><span><strong>Attelles et orthèses au comptoir</strong><small>Guide illustré</small></span>${ic("chevron")}</button>` : ""}
      <div id="f-chapitres" class="stack" style="scroll-margin-top:12rem">
        ${f.id === "ophtalmo" ? encartCoursPEC(f.id) : situationsFiche(f)}
        ${atelierCours(f)}
        ${f.group === "dispensation" ? dispensationCours(f) : D.COURS_COMPTOIR[f.id] ? f.sections.map(section => `<section class="card stack">
          <h2>${esc(section.title)}</h2>${ulf(section.items)}${encartProduits(section.produits)}
          ${section.references?.length ? '<p class="fc-secondary">' + sources(section.references) + '</p>' : ""}</section>`).join("")
          : `${f.sections.some(section => section.items?.length) ? `<details class="fc-accordion fc-family"><summary><span>Synthèse par chapitre</span><span class="fc-chevron">⌄</span></summary>
            <div class="fc-detail stack">${f.sections.filter(section => section.items?.length).map(section => `<section><h3>${esc(section.title)}</h3>${ulf(section.items)}</section>`).join("")}</div></details>` : ""}
            ${f.id === "attelles" ? encartAttelles() : f.id === "dermato" ? encartCoursPEC(f.id) + `<section class="fc-pec pec-reading" aria-label="Pathologies dermatologiques">${encartPEC()}</section>` : f.id === "voyage" ? encartVoyage() : COURS_PEC[f.id] && f.id !== "ophtalmo" ? encartCoursPEC(f.id) : f.id === "ophtalmo" ? situationsFiche(f) : encartDisp(f)}`}
      </div>
      ${f.informative ? `<section class="fc-info"><strong>À titre informatif — ne pas apprendre les détails signalés</strong><p>${fmt(f.informative)}</p></section>` : ""}
      ${encartProduits(PRODUITS_COURS[f.id])}
      ${questionDuCours(f)}${entrainementsCours(f)}
      ${f.references?.length ? `<p class="muted fc-source">${sources(f.references)}</p>` : ""}
      ${f.publicSources?.length ? `<ul class="fc-source">${f.publicSources.map(([label, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></li>`).join("")}</ul>` : ""}
      <p class="muted fc-source">Sources : ${esc(f.source)}.${COURS_PEC[f.id] || f.id === "voyage" || f.id === "attelles" ? "" : " Synthèse pédagogique ciblée : consulter les supports pour les détails de situations non couverts. Les ED non corrigés ne sont pas traités comme des corrigés."}</p>`;
    return `<header><h1>Fiches de cours</h1><p class="muted">${FICHES_COURS.length} fiches · PH5 et cartes PH3</p></header>
      ${pecToolbar()}
      <div class="fc-search"><input type="search" id="fc-recherche" data-i="fiche-q" placeholder="Rechercher un cours, un médicament ou un thème…" value="${esc(S.ficheRecherche || "")}" aria-label="Rechercher une fiche"></div>
      <div id="fc-liste" class="stack">${listeFichesCours(S.ficheRecherche)}</div>`;
  }
  const TABS = ["accueil", "ordonnances", "cas", "cartes", "medicaments", "fiches", "examens"];
  const TAB_LABEL = { accueil: "Accueil", ordonnances: "Ordonnances", cas: "Cas", cartes: "Cartes", medicaments: "Médicaments", fiches: "Fiches", examens: "Examens" };
  const S = { pecMode: "cours", ficheCours: null, ficheRecherche: "", tab: "accueil", ordo: null, cas: null, cls: null, hl: null, refl: null, rev: null, filtre: { niveau: 0 }, q: "", outil: null, ordoVue: "ordos", cr: null, dose: null,
    epreuve: { mode: "annales", liste: false, choix: null, copie: null, nouveau: null, confirme: false, annulation: null },
    cartes: { q: "", etat: "toutes", tri: "echeance", drug: null, ouvert: null, edit: null, ids: [], suppr: false } };

  /* ---------- Cartes : celles de l'application, ses modifications, ses propres cartes ---------- */
  const pointsVersTexte = (pts) => (pts || []).map(([l, t]) => (l ? l + " : " + t : t)).join("\n");
  const texteVersPoints = (txt) => String(txt || "").split("\n").map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf(" : "); return i > 0 && i <= 40 ? [x.slice(0, i), x.slice(i + 3)] : ["", x]; });
  // Conserver les identifiants historiques pour les sauvegardes et les éditions personnelles.
  const piegesDouleur = new Set([
    "douleur-aa-11", "douleur-aa-17", "douleur-aa-20", "douleur-aa-22",
    "douleur-aa-25", "douleur-aa-32", "douleur-aa-35", "douleur-aa-37",
    "douleur-aa-39", "douleur-aa-40", "douleur-ed-4", "douleur-ed-7",
    "douleur-ed-9", "douleur-ed-11", "douleur-ed-13", "douleur-ed-16"
  ]);
  const rappelsSimples = new Set(["k3", "k4", "k9"]);
  const autresAntalgiques = new Set(["k5", "k6", "k30", "k33", "k57", "k59", "k62", "reflexe-ordo-ed1-enfant"]);
  const estDouleur = id => id.startsWith("douleur-") || autresAntalgiques.has(id) || rappelsSimples.has(id);
  const retiree = id => rappelsSimples.has(id) || (id.startsWith("douleur-") && !piegesDouleur.has(id));

  function toutesCartes() {
    const catalogue = D.CARDS.filter(c => !retiree(c.id) || store.edits[c.id]);
    return catalogue.map(c => store.edits[c.id] ? { ...c, ...store.edits[c.id], modifiee: true } : c)
      .concat(store.custom.map(c => ({ ...c, perso: true })));
  }
  const cartesActives = () => toutesCartes().filter(c => !store.maitrise[c.id] && !store.susp[c.id] && !retiree(c.id));
  const DV = () => Object.assign({}, D, { CARDS: cartesActives() });
  const verso = (c) => `<p class="cle">${texteRisque(c.cle)}</p>${(c.points || []).length ? `<dl class="pts">${c.points.map(([l, t]) => `<div>${l ? `<dt>${esc(l)}</dt>` : ""}<dd>${texteRisque(t)}</dd></div>`).join("")}</dl>` : ""}`;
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
  const faitAujourdhui = (kind) => store.attempts.some((x) => x.kind === kind && !dossiersCliniques[x.id] && x.day === day() && essaiDisponible(store, x));
  const choisir = (kind, liste) => liste.slice().sort((a, b) => {
    const x = dernier(kind, a.id), y = dernier(kind, b.id);
    return (x ? 1 + x.score / x.max : 0) - (y ? 1 + y.score / y.max : 0) || (kind==="cas"?Number(prioriteCas(b.id))-Number(prioriteCas(a.id)):0);
  })[0];

  /* ---------- Fiche médicament (zones fixes) ---------- */
  const fiche = (id) => {
    const m = D.DRUGS[id];
    const ul = (a) => (a.length ? `<ul>${a.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul>` : `<p class="small">Rien à signaler ici.</p>`);
    return `<div class="fiche">
      <div class="z poso"><h3>Posologie usuelle</h3>${ul(m.poso)}</div>
      <div class="z alertes"><h3>Alertes</h3>${m.alertes.length ? listeContreIndications(m.alertes) : ul(m.alertes)}</div>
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
  const GA = { ci: "Contre-indication absolue", asdec: "Contre-indication relative", pe: "Précaution", apec: "À prendre en compte", ok: "Possible" };
  const ulf = (a) => `<ul>${a.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul>`;
  const dlf = (a, render = fmt) => `<dl class="pts">${a.map(([l, t]) => `<div><dt>${fmt(l)}</dt><dd>${render(t)}</dd></div>`).join("")}</dl>`;
  const grossesseVidal = {
    ibuprofene: { source: "https://www.vidal.fr/medicaments/substances/ibuprofene-1844.html", forme: "Ibuprofène oral · comprimé 400 mg", mois: [[5, "pe"], [4, "ci"]], lait: "pe" },
    leflunomide: { source: "https://www.vidal.fr/medicaments/substances/leflunomide-18942.html", forme: "Léflunomide · comprimé 20 mg", mois: [[9, "ci"]], lait: "ci" },
    isotretinoine: { source: "https://www.vidal.fr/medicaments/substances/isotretinoine-1919.html", forme: "Isotrétinoïne orale · capsule molle 10 mg", mois: [[9, "ci"]], lait: "ci" }
  };
  const grossesseParTerme = {
    ibuprofene: [["pe", "Avant 24 SA"], ["ci", "À partir de 24 SA"]],
    ramipril: [["asdec", "1er trimestre"], ["ci", "2e et 3e trimestres"]],
    ains: [["pe", "Avant 24 SA"], ["ci", "À partir de 24 SA"]],
    iec: [["asdec", "1er trimestre"], ["ci", "2e et 3e trimestres"]],
    ara2: [["asdec", "1er trimestre"], ["ci", "2e et 3e trimestres"]],
    cyclines: [["ok", "1er trimestre"], ["ci", "À partir du 2e trimestre"]]
  };
  function coteGrossesse(n, texte) {
    const t = String(texte || "").trim();
    if (!t || /^sans objet/i.test(t) || /^\*?\*?non indiqu[ée]|^non utilis[ée]\.?$|^pas d['’]utilisation[. ]*$/.test(t.toLowerCase())) return "";
    if (/^(?:à vérifier|vérifier|(?:aucune donnée|pas de donnée|données limitées)\.?$)/i.test(t)) return "";
    if (n === "ci" && /^(?:non recommand|à éviter)/i.test(t)) return "asdec";
    return n;
  }
  const pastilleGrossesse = (n) => GA[n] ? `<span class="grav ${n}">${forme(n)}${GA[n]}</span>` : "";
  function tableauGrossesseVidal(v) {
    const cellule = (n, mois) => `<td class="${n}" colspan="${mois}"><span class="sr-only">${GA[n]} </span><span aria-hidden="true">${sigleVidal(n)}</span></td>`;
    return `<div class="tablew"><table class="risques-grossesse"><caption>${esc(v.forme)}</caption>
      <thead><tr><th rowspan="2" scope="col">Risques</th><th colspan="9" scope="colgroup">Grossesse (mois)</th><th rowspan="2" scope="col">Allaitement</th></tr>
      <tr>${Array.from({ length: 9 }, (_, i) => `<th scope="col">${i + 1}</th>`).join("")}</tr></thead>
      <tbody><tr><th scope="row">VIDAL</th>${v.mois.map(([mois, n]) => cellule(n, mois)).join("")}${cellule(v.lait, 1)}</tr></tbody></table></div>
      <p class="small"><a href="${esc(v.source)}" target="_blank" rel="noopener">Consulter le tableau VIDAL</a></p>`;
  }
  // Repères saisis pour une présentation précise. Les niveaux RCP sont une lecture
  // de la rubrique 4.6 avec les pictogrammes employés dans Officina.
  const risquesParPresentation = {
    "acarbose": [["VIDAL","https://www.vidal.fr/medicaments/substances/acarbose-5963.html","Acarbose 100 mg comprimé",["ci",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63951114/extrait","GLUCOR 50 mg, comprimé",["asdec",0],["asdec",0]]],
    "acebutolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/acebutolol-4283.html","Acébutolol (chlorhydrate) 200 mg comprimé",["pe",0],["ci",0]]],
    "acenocoumarol": [["VIDAL","https://www.vidal.fr/medicaments/substances/acenocoumarol-3967.html","Acénocoumarol 1 mg comprimé",["ci",0],["pe",0]]],
    "acetazolamide": [["VIDAL","https://www.vidal.fr/medicaments/substances/acetazolamide-145.html","Acétazolamide 250 mg comprimé",["ci",0],["pe",0]]],
    "acetylcysteine": [["VIDAL","https://www.vidal.fr/medicaments/substances/acetylcysteine-148.html","Acétylcystéine 200 mg poudre pour solution buvable en sachet",["pe",0],null]],
    "acetylsalicylate de lysine equivalent aspirine + metoclopramide": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61751232/extrait","MIGPRIV, poudre pour solution buvable en sachet",["ci",2],["asdec",0]]],
    "aciclovir": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68933636/extrait","ACTIVIR 5 % crème",["ok",0],["ok",0]]],
    "acide acetylsalicylique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-acetylsalicylique-20.html","Acide acétylsalicylique 100 mg comprimé gastrorésistant",["ci",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61162942/extrait","ASPEGIC 500 mg, poudre pour solution buvable en sachet-dose",["ci",2],["asdec",0]]],
    "acide alendronique + cholecalciferol": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/fosavance-epar-product-information_fr.pdf#page=7","FOSAVANCE 70 mg/2 800 UI, comprimé",["asdec",0],["asdec",0]]],
    "acide azelaique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-azelaique-4532.html","Acide azélaïque 15 % (150 mg/g) gel",["pe",0],["pe",0]]],
    "acide bempedoique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-bempedoique-100173.html","Acide bempédoïque 180 mg comprimé",["ci",0],["ci",0]]],
    "acide borique + borax": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69667569/extrait","DACRYOSERUM, solution pour lavage ophtalmique en récipient unidose",["pe",0],["pe",0]]],
    "acide folinique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67479020/extrait","FOLINORAL 5 mg, gélule",["pe",0],["pe",0]]],
    "acide folique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-folique-68.html","Acide folique 0,4 mg comprimé",["pe",0],null]],
    "acide n acetyl aspartyl glutamique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67658048/extrait","NAABAK 19,6 mg/0,4 ml, collyre en récipient unidose",["ok",0],["ok",0]]],
    "acide salicylique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-salicylique-115.html","Acide salicylique 0,1 % (1 mg/ml) solution pour lavage ophtalmique",["ci",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66520560/extrait","CIELLA 0,1 %, solution pour lavage ophtalmique en récipient unidose",["ok",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61675902/extrait","CORICIDE LE DIABLE 11 g/100 g, solution pour application cutanée",["asdec",0],["pe",0]]],
    "acide salicylique + acide lactique": [["Notice","https://base-donnees-publique.medicaments.gouv.fr/medicament/66684969/extrait","DUOFILM, solution cutanée",["asdec",1],["asdec",0]]],
    "acide ursodesoxycholique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-ursodesoxycholique-128.html","Acide ursodésoxycholique 250 mg comprimé",["pe",0],null]],
    "acide valproique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-valproique-129.html","Valproate de sodium 500 mg comprimé à libération prolongée",["ci",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62410472/extrait","DEPAKINE 200 mg/ml, solution buvable",["ci",1],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67468312/extrait","VALPROATE DE SODIUM AGUETTANT 400 mg/4 ml, solution injectable",["ci",1],null]],
    "acide zoledronique": [["VIDAL","https://www.vidal.fr/medicaments/substances/acide-zoledronique-21797.html","Acide zolédronique 4 mg/100 ml (0,04 mg/ml) solution pour perfusion",["ci",0],["ci",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/aclasta-epar-product-information_fr.pdf","ACLASTA 5 mg, solution pour perfusion",["ci",0],["ci",0]]],
    "acitretine": [["VIDAL","https://www.vidal.fr/medicaments/substances/acitretine-4160.html","Acitrétine 10 mg gélule",["ci",0],["ci",0]]],
    "adalimumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/adalimumab-22520.html","ADALIMUMAB 40 mg/0,4 ml sol inj stylo prérempli",["pe",0],null],["RCP","https://www.ema.europa.eu/fr/documents/product-information/humira-epar-product-information_fr.pdf","HUMIRA 20 mg, solution injectable en seringue préremplie",["asdec",1],["ok",0]]],
    "adapalene": [["VIDAL","https://www.vidal.fr/medicaments/substances/adapalene-175.html","Adapalène 0,1 % (1 mg/g) crème",["ci",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69718483/extrait","DIFFERINE 0,1 %, crème",["ci",0],null]],
    "adapalene + peroxyde de benzoyle": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60972530/extrait","EPIDUO 0,1 %/2,5 %, gel",["ci",0],["ok",0]]],
    "adrenaline": [["VIDAL","https://www.vidal.fr/medicaments/substances/adrenaline-1356.html","Adrénaline (tartrate) 1 mg/ml solution injectable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62031508/extrait","ANAPEN 150 microgrammes/0,3 ml, solution injectable en seringue préremplie",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62024136/extrait","ADRENALINE AGUETTANT 0,1 mg/mL sans sulfite, solution injectable en seringue pré-remplie",["asdec",2],["asdec",0]]],
    "adrenaline auto injectable": [["VIDAL","https://www.vidal.fr/medicaments/substances/adrenaline-1356.html","Adrénaline (tartrate) 1 mg/ml solution injectable",["pe",0],["pe",0]]],
    "aflibercept": [["VIDAL","https://www.vidal.fr/medicaments/substances/aflibercept-23593.html","AFLIBERCEPT 40 mg/ml sol inj ser préremplie",["pe",0],null]],
    "aflibercept voie iv": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/zaltrap-epar-product-information_fr.pdf","ZALTRAP 25 mg/ml, solution pour perfusion",["asdec",1],["pe",1]]],
    "alendronate": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62158815/extrait","FOSAMAX 70 mg, comprimé",["asdec",0],["asdec",0]]],
    "alfacalcidol": [["VIDAL","https://www.vidal.fr/medicaments/substances/alfacalcidol-221.html","Alfacalcidol 0,25 µg capsule molle",["asdec",0],["pe",0]]],
    "alginate de sodium + bicarbonate de sodium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63636264/extrait","GAVISCON, suspension buvable en flacon",["ok",0],["ok",0]]],
    "alginates + bicarbonate carbonate de calcium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66116589/extrait","GAVISCON, suspension buvable en sachet",["ok",0],["ok",0]]],
    "alirocumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/alirocumab-24745.html","ALIROCUMAB 150 mg/1 ml sol inj stylo prérempli",["pe",0],["pe",0]]],
    "allopurinol": [["VIDAL","https://www.vidal.fr/medicaments/substances/allopurinol-233.html","Allopurinol 100 mg comprimé",["asdec",0],["asdec",0]]],
    "alprazolam": [["VIDAL","https://www.vidal.fr/medicaments/substances/alprazolam-249.html","Alprazolam 0,5 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69847791/extrait","XANAX 0,25 mg, comprimé sécable",["asdec",2],["asdec",0]]],
    "alteplase": [["VIDAL","https://www.vidal.fr/medicaments/substances/alteplase-5959.html","ALTEPLASE 10 mg pdre/solv p sol inj",["pe",0],["pe",0]]],
    "amantadine": [["VIDAL","https://www.vidal.fr/medicaments/substances/amantadine-15537.html","Amantadine chlorhydrate 100 mg capsule molle",["ci",0],["pe",0]]],
    "amiodarone": [["VIDAL","https://www.vidal.fr/medicaments/substances/amiodarone-7069.html","Amiodarone chlorhydrate 200 mg comprimé",["ci",2],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62305927/extrait","CORDARONE 150 mg/3 ml, solution injectable en ampoule (IV)",["ci",2],["ci",0]]],
    "amitriptyline": [["VIDAL","https://www.vidal.fr/medicaments/substances/amitriptyline-6678.html","Amitriptyline (chlorhydrate) 40 mg/ml solution buvable en gouttes",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65892928/extrait","LAROXYL 25 mg, comprimé pelliculé",["asdec",1],null]],
    "amlodipine": [["VIDAL","https://www.vidal.fr/medicaments/substances/amlodipine-6737.html","Amlodipine (bésilate) 10 mg gélule",["pe",0],["pe",0]]],
    "amorolfine": [["VIDAL","https://www.vidal.fr/medicaments/substances/amorolfine-4146.html","Amorolfine (chlorhydrate) 5 % (50 mg/ml) vernis à ongles médicamenteux",["pe",0],["pe",0]]],
    "amoxicilline": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64539416/extrait","CLAMOXYL 1 g, comprimé dispersible",["pe",0],["pe",0]]],
    "amoxicilline + acide clavulanique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66053338/extrait","AUGMENTIN 1 g/125 mg, sachet-dose",["asdec",1],["pe",1]]],
    "apixaban": [["VIDAL","https://www.vidal.fr/medicaments/substances/apixaban-23409.html","Apixaban 2,5 mg comprimé",["ci",0],["ci",0]]],
    "apomorphine": [["VIDAL","https://www.vidal.fr/medicaments/substances/apomorphine-5794.html","Apomorphine chlorhydrate 5 mg/ml solution injectable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64630264/extrait","APOKINON 30 mg/3 ml (1 %), solution injectable en stylo pré-rempli",["asdec",0],["asdec",0]]],
    "apraclonidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/apraclonidine-6995.html","Apraclonidine (chlorhydrate) 0,5 % (5 mg/ml) collyre en solution",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60941378/extrait","IOPIDINE 0,5 %, collyre en solution",["asdec",0],["asdec",0]]],
    "apremilast": [["VIDAL","https://www.vidal.fr/medicaments/substances/apremilast-24358.html","Aprémilast 30 mg comprimé",["ci",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/otezla-epar-product-information_fr.pdf","OTEZLA 10 mg, comprimé pelliculé, OTEZLA 20 mg, comprimé pelliculé",["ci",0],["asdec",0]]],
    "atorvastatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/atorvastatine-17825.html","Atorvastatine (calcique) 10 mg comprimé",["ci",0],["ci",0]]],
    "atropine": [["VIDAL","https://www.vidal.fr/medicaments/substances/atropine-431.html","Atropine sulfate 0,25 mg/ml solution injectable",["asdec",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69984085/extrait","ATROPINE ALCON 1 POUR CENT, collyre",null,["ci",0]]],
    "azacitidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/azacitidine-23089.html","Azacitidine 25 mg/ml poudre pour suspension injectable",["ci",0],["ci",0]]],
    "azithromycine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65740799/extrait","ZITHROMAX 250 mg, comprimé pelliculé",["pe",0],["pe",0]]],
    "aztreonam": [["VIDAL","https://www.vidal.fr/medicaments/substances/aztreonam-472.html","Aztréonam 1 g poudre pour solution injectable",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63918096/extrait","AZACTAM 1 g, poudre pour solution injectable/pour perfusion",["asdec",1],["ok",0]]],
    "baclofene": [["VIDAL","https://www.vidal.fr/medicaments/substances/baclofene-482.html","Baclofène 10 mg comprimé",["ci",0],["ci",0]]],
    "baume du perou": [["VIDAL","https://www.vidal.fr/medicaments/substances/baume-du-perou-503.html","Baume du Pérou 2 mg/g + titane dioxyde 20 mg/g + zinc oxyde 30 mg/g pommade",["pe",0],["pe",0]]],
    "benzoate de benzyle": [["VIDAL","https://www.vidal.fr/medicaments/substances/benzoate-de-benzyle-529.html","Benzoate de benzyle 10 % (100 mg/ml) émulsion cutanée",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69516026/extrait","ASCABIOL 10 %, émulsion pour application cutanée",["ok",0],["asdec",0]]],
    "beta carotene": [["VIDAL","https://www.vidal.fr/medicaments/substances/beta-carotene-549.html","BETA-CAROTENE 5 mg + MYRTILLE EXTRAIT ANTHOCYANOSIDIQUE 100 mg cp",["pe",0],["pe",0]]],
    "betamethasone": [["VIDAL","https://www.vidal.fr/medicaments/substances/betamethasone-561.html","Bétaméthasone 0,05 % (0,5 mg/ml) solution buvable en gouttes",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69337589/extrait","DIPROLENE 0,05 %, pommade",["asdec",0],null]],
    "betamethasone + acide salicylique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64435022/extrait","DIPROSALIC, lotion",["ok",0],["pe",0]]],
    "betaxolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/betaxolol-6517.html","Bétaxolol chlorhydrate 20 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60100877/extrait","BETOPTIC 0,5 POUR CENT, collyre",["asdec",1],null]],
    "bevacizumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/bevacizumab-22676.html","BEVACIZUMAB 25 mg/ml sol diluer p perf",["ci",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/avastin-epar-product-information_fr.pdf","AVASTIN 25 mg/ml, solution à diluer pour perfusion",null,["asdec",1]]],
    "bicarbonate de sodium": [["VIDAL","https://www.vidal.fr/medicaments/substances/bicarbonate-de-sodium-809.html","Bicarbonate de sodium 1,4 % (14 mg/ml) solution injectable/pour perfusion",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64294828/extrait","BICARBONATE DE SODIUM 1,4 %, RENAUDIN, solution injectable",["asdec",1],["asdec",0]]],
    "bifonazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/bifonazole-578.html","Bifonazole 1 % (10 mg/g) crème",["pe",0],null]],
    "biseptine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61837560/extrait","BISEPTINE, solution pour application locale",["nd",0],["nd",0]]],
    "bisoprolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/bisoprolol-6519.html","Bisoprolol fumarate 10 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63162282/extrait","CARDENSIEL 1,25 mg, comprimé pelliculé",["asdec",1],["asdec",0]]],
    "bortezomib": [["VIDAL","https://www.vidal.fr/medicaments/substances/bortezomib-22599.html","Bortézomib 3,5 mg poudre pour solution injectable",["pe",0],["pe",0]]],
    "brimonidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/brimonidine-18120.html","Brimonidine tartrate 0,2 % (2 mg/ml) collyre en solution",["pe",0],["pe",0]]],
    "brimonidine + timolol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60657189/extrait","COMBIGAN 2 mg/mL + 5 mg/mL, collyre en solution",["asdec",1],["asdec",0]]],
    "brinzolamide": [["VIDAL","https://www.vidal.fr/medicaments/substances/brinzolamide-18913.html","Brinzolamide 10 mg/ml collyre en suspension",["pe",0],["pe",0]]],
    "brinzolamide + timolol": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/azarga-epar-product-information_fr.pdf","AZARGA 10 mg/mL + 5 mg/mL, collyre en suspension",["asdec",1],["pe",0]]],
    "brolucizumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/brolucizumab-100117.html","BROLUCIZUMAB 120 mg/ml sol inj ser préremplie",["pe",0],["pe",0]]],
    "bromazepam": [["VIDAL","https://www.vidal.fr/medicaments/substances/bromazepam-4142.html","Bromazépam 6 mg comprimé",["pe",0],["pe",0]]],
    "calcifediol": [["VIDAL","https://www.vidal.fr/medicaments/substances/calcifediol-713.html","Calcifédiol 0,15 mg/ml solution buvable en gouttes",["pe",0],["pe",0]]],
    "calcipotriol": [["VIDAL","https://www.vidal.fr/medicaments/substances/calcipotriol-719.html","Calcipotriol 50 µg/g crème",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64016362/extrait","DAIVONEX 50 microgrammes/gramme, crème",["asdec",1],null]],
    "calcipotriol + betamethasone": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67347855/extrait","ENSTILAR 50 µg/0,5 mg/g, mousse cutanée",["pe",1],["pe",1]]],
    "calcium": [["VIDAL","https://www.vidal.fr/medicaments/substances/calcium-724.html","Atorvastatine (calcique) 10 mg comprimé",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68756577/extrait","CALCIDOSE 500, poudre pour suspension buvable en sachet",["ok",0],["ok",0]]],
    "calcium + cholecalciferol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61817860/extrait","CALCIDOSE VITAMINE D3 500 mg/400 UI, poudre pour solution buvable en sachet",["ok",0],["ok",0]]],
    "canakinumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/canakinumab-23224.html","CANAKINUMAB 150 mg/ml sol inj",["pe",0],["pe",0]]],
    "capecitabine": [["VIDAL","https://www.vidal.fr/medicaments/substances/capecitabine-18983.html","Capécitabine 500 mg comprimé",["ci",0],["ci",0]]],
    "carbamazepine": [["VIDAL","https://www.vidal.fr/medicaments/substances/carbamazepine-793.html","Carbamazépine 20 mg/ml suspension buvable",["pe",0],["pe",0]]],
    "carbimazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/carbimazole-799.html","Carbimazole 20 mg comprimé",["asdec",0],["asdec",0]]],
    "carbomere": [["VIDAL","https://www.vidal.fr/medicaments/substances/carbomere-10084.html","Carbomère 0,2 % (2 mg/g) gel ophtalmique",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63781726/extrait","AQUAREST 0,2 %, gel opthalmique en récipient unidose",null,["asdec",1]]],
    "carboplatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/carboplatine-810.html","Carboplatine 10 mg/ml solution pour perfusion",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65676955/extrait","CARBOPLATINE TEVA 10 mg/mL, solution pour perfusion",["ci",1],["ci",0]]],
    "carmellose sodique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66976254/extrait","CELLUVISC 4 mg/0,4 ml, collyre en récipient unidose",["pe",0],["pe",0]]],
    "carteolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/carteolol-6529.html","Cartéolol (chlorhydrate) 2 % (20 mg/ml) collyre à libération prolongée",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69261892/extrait","CARTEOL L.P. 1 %, collyre à libération prolongée",["asdec",1],null]],
    "cefixime": [["VIDAL","https://www.vidal.fr/medicaments/substances/cefixime-6720.html","Céfixime 200 mg comprimé",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67393849/extrait","OROKEN 200 mg, comprimé pelliculé",["ok",0],["pe",1]]],
    "cefpodoxime": [["VIDAL","https://www.vidal.fr/medicaments/substances/cefpodoxime-864.html","Cefpodoxime (proxétil) 100 mg comprimé",["pe",0],["pe",0]]],
    "ceftazidime": [["VIDAL","https://www.vidal.fr/medicaments/substances/ceftazidime-6722.html","Ceftazidime 1 g poudre pour solution injectable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69443806/extrait","FORTUM 2 g, poudre pour solution injectable (IV) ou pour perfusion",["pe",0],["ok",0]]],
    "cethexonium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60286556/extrait","BIOCIDAN 0,1 mg/0,4 ml, collyre en récipient unidose",["ok",0],["ok",0]]],
    "cetirizine": [["RCP","https://www.ema.europa.eu/fr/documents/referral/zyrtec-article-30-referral-annex-i-ii-iii_fr.pdf#page=43","ZYRTEC 10 mg/ml, solution buvable",["pe",0],["pe",0]]],
    "cetrimide": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64451731/extrait","CETAVLON, crème",["asdec",0],["asdec",0]]],
    "chlorhexidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/chlorhexidine-921.html","Chlorhexidine gluconate 0,12 % (1,2 mg/ml) solution pour bain de bouche",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62229155/extrait","DIASEPTYL 0,5 %, solution pour application cutanée",["asdec",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67960413/extrait","ELUDRILPERIO 0,20 %, solution pour bain de bouche",["asdec",0],["asdec",0]]],
    "chlorhexidine + benzalkonium + alcool benzylique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61837560/extrait","BISEPTINE, solution pour application locale",["nd",0],["nd",0]]],
    "chlorure de potassium": [["VIDAL","https://www.vidal.fr/medicaments/substances/potassium-2872.html","Losartan potassique 50 mg comprimé",["ci",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60875266/extrait","DIFFU-K 600 mg, gélule",["ok",0],["ok",0]]],
    "chlorure de sodium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66313063/extrait","CHLORURE DE SODIUM 0,9 % AGUETTANT, solution pour perfusion",["ok",0],["ok",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63060256/extrait","CHLORURE DE SODIUM 0,9 % B. BRAUN, solution injectable en ampoule",["ok",0],["ok",0]]],
    "chlorure de sodium ophtalmique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67589506/extrait","LARMABAK 0,9 POUR CENT, collyre",["ok",0],["ok",0]]],
    "cholecalciferol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61412666/extrait","ZYMAD 50 000 UI, gélule",["asdec",0],["asdec",0]]],
    "cholestyramine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65691327/extrait","QUESTRAN 4 g, poudre orale en sachet",["pe",1],["pe",1]]],
    "chondroitine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67545424/extrait","CHONDROSULF 400 mg, gélule",["asdec",0],["asdec",0]]],
    "ciclopirox": [["VIDAL","https://www.vidal.fr/medicaments/substances/ciclopirox-968.html","Ciclopirox olamine 1 % (10 mg/g) crème",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62628179/extrait","MYCONAIL 80 mg/g, vernis à ongles médicamenteux",["ok",0],null]],
    "ciclopirox olamine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67876869/extrait","MYCOSTER 1 %, solution pour application cutanée",["asdec",0],["asdec",0]]],
    "ciclosporine": [["VIDAL","https://www.vidal.fr/medicaments/substances/ciclosporine-4024.html","Ciclosporine 100 mg capsule molle",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63094408/extrait","NEORAL 10 mg, capsule molle",["pe",0],["asdec",0]]],
    "cimetidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/cimetidine-974.html","Cimétidine 200 mg comprimé effervescent",["pe",0],["pe",0]]],
    "ciprofloxacine": [["VIDAL","https://www.vidal.fr/medicaments/substances/ciprofloxacine-4070.html","Ciprofloxacine (chlorhydrate) 500 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65126598/extrait","CIFLOX 200 mg/100 mL, solution pour perfusion (IV)",["asdec",0],["asdec",0]]],
    "cisplatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/cisplatine-989.html","Cisplatine 1 mg/ml solution à diluer pour perfusion",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68377552/extrait","CISPLATINE TEVA 1 mg/1 mL, solution pour perfusion",["ci",0],["ci",0]]],
    "clarithromycine": [["VIDAL","https://www.vidal.fr/medicaments/substances/clarithromycine-4601.html","Clarithromycine 500 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61433564/extrait","ZECLAR 0,5 g, poudre pour solution à diluer pour perfusion",["asdec",1],["ok",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62901197/extrait","ZECLAR 25 mg/ml, granulés pour suspension buvable",["asdec",1],["ok",0]]],
    "clindamycine": [["VIDAL","https://www.vidal.fr/medicaments/substances/clindamycine-6742.html","Clindamycine (chlorhydrate) 300 mg gélule",["pe",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68943331/extrait","ZINDACLINE 1 %, gel",null,["asdec",0]]],
    "clindamycine + peroxyde de benzoyle": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69905935/extrait","ENCALLIK 10 mg/50 mg par g, gel",["pe",1],["pe",1]]],
    "clindamycine + tretinoine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66109897/extrait","ZANEA 10 mg/0,25 mg par g, gel",["ci",0],["asdec",0]]],
    "clobazam": [["VIDAL","https://www.vidal.fr/medicaments/substances/clobazam-1009.html","Clobazam 1 mg/ml suspension buvable",["pe",0],["ci",0]]],
    "clomipramine": [["VIDAL","https://www.vidal.fr/medicaments/substances/clomipramine-6746.html","Clomipramine chlorhydrate 75 mg comprimé",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69273510/extrait","ANAFRANIL 10 mg, comprimé enrobé",["pe",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69281119/extrait","ANAFRANIL 25 mg/2 ml, solution injectable",["pe",0],["asdec",0]]],
    "clopidogrel": [["VIDAL","https://www.vidal.fr/medicaments/substances/clopidogrel-18256.html","Clopidogrel (hydrogénosulfate) 75 mg comprimé",["pe",0],["pe",0]]],
    "clotrimazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/clotrimazole-3897.html","Clotrimazole 1 % (10 mg/g) crème vaginale",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67777579/extrait","MYCOHYDRALIN, crème",["ok",0],["ok",0]]],
    "clozapine": [["VIDAL","https://www.vidal.fr/medicaments/substances/clozapine-4016.html","Clozapine 100 mg comprimé",["pe",0],["ci",0]]],
    "colchicine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68066715/extrait","COLCHICINE OPOCALCIUM 1 mg, comprimé sécable",["ci",1],null]],
    "colistimethate": [["RCP","https://www.e-compendium.be/fr/notices/download/7073?scientific=1#page=4","COLOBREATHE, colistiméthate par inhalation",["asdec",0],["pe",1]]],
    "cotrimoxazole": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64121235/extrait","BACTRIM FORTE, comprimé sécable",["asdec",2],["ci",1]]],
    "cromabak 20 mg ml cromoglicate de sodium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67898381/extrait","CROMABAK 20 mg/ml, collyre",["ok",0],["ok",0]]],
    "cromoglicate de sodium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67898381/extrait","CROMABAK 20 mg/ml, collyre en solution",["ok",0],["ok",0]]],
    "cyamemazine": [["VIDAL","https://www.vidal.fr/medicaments/substances/cyamemazine-1136.html","Cyamémazine (tartrate) 100 mg comprimé",["pe",0],["pe",0]]],
    "cyclopentolate": [["VIDAL","https://www.vidal.fr/medicaments/substances/cyclopentolate-6752.html","Cyclopentolate chlorhydrate 0,5 % (5 mg/ml) collyre en solution",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69255195/extrait","SKIACOL 0,5 POUR CENT, collyre",["asdec",0],null]],
    "cyclophosphamide": [["VIDAL","https://www.vidal.fr/medicaments/substances/cyclophosphamide-1145.html","Cyclophosphamide 500 mg/ml solution à diluer pour solution injectable/pour perfusion",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69586327/extrait","ENDOXAN 1000 mg, poudre pour solution injectable",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62554177/extrait","ENDOXAN 50 mg, comprimé enrobé",["ci",0],["ci",0]]],
    "cystine": [["VIDAL","https://www.vidal.fr/medicaments/substances/cystine-1165.html","L-cystine 500 mg gélule",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68675328/extrait","CYSTINE B6 BAILLEUL, comprimé pelliculé",["asdec",0],["asdec",0]]],
    "cytarabine": [["VIDAL","https://www.vidal.fr/medicaments/substances/cytarabine-1167.html","Cytarabine 100 mg/ml solution injectable/pour perfusion",["pe",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69737206/extrait","ARACYTINE 500 mg, poudre pour solution pour perfusion",null,["ci",0]]],
    "dapagliflozine": [["VIDAL","https://www.vidal.fr/medicaments/substances/dapagliflozine-24092.html","Dapagliflozine (propylèneglycol) 10 mg comprimé",["pe",0],["pe",0]]],
    "daptomycine": [["VIDAL","https://www.vidal.fr/medicaments/substances/daptomycine-22846.html","Daptomycine 350 mg poudre pour solution injectable/pour perfusion",["pe",0],["pe",0]]],
    "daridorexant": [["VIDAL","https://www.vidal.fr/medicaments/substances/daridorexant-100489.html","Daridorexant (chlorhydrate) 25 mg comprimé",["pe",0],["pe",0]]],
    "deet": [["Guide","https://www.travail-sante.gouv.fr/IMG/pdf/recommandations_voyageurs_2025_27_juin.pdf#page=74","DEET · répulsif cutané, vérifier la concentration",["pe",3],["pe",4]]],
    "desloratadine": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/aerius-epar-product-information_fr.pdf","AERIUS 0,5 mg/ml, solution buvable",["asdec",0],["pe",1]]],
    "desonide": [["VIDAL","https://www.vidal.fr/medicaments/substances/desonide-1197.html","Désonide 0,05 % (0,5 mg/g) crème",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62294181/extrait","LOCATOP 0,1 %, crème",null,["asdec",0]]],
    "dexchlorpheniramine": [["VIDAL","https://www.vidal.fr/medicaments/substances/dexchlorpheniramine-6756.html","Dexchlorphéniramine maléate 2 mg comprimé",["pe",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65227405/extrait","POLARAMINE 5 mg/1 ml, solution injectable",["pe",0],["asdec",0]]],
    "diazepam": [["VIDAL","https://www.vidal.fr/medicaments/substances/diazepam-1232.html","Diazépam 10 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63196256/extrait","VALIUM 1 POUR CENT, solution buvable en gouttes",["asdec",2],["asdec",0]]],
    "diclofenac gel": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63855240/extrait","VOLTARENE EMULGEL 1 %, gel",["ci",2],["asdec",0]]],
    "diflucortolone": [["VIDAL","https://www.vidal.fr/medicaments/substances/diflucortolone-6368.html","Diflucortolone valérate 0,1 % (1 mg/g) pommade",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67945482/extrait","NERISONE, crème",["ok",0],["pe",0]]],
    "digluconate de chlorhexidine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67127581/extrait","SEPTIVON 1,5 %, solution cutanée",["nd",0],["nd",0]]],
    "digoxine": [["VIDAL","https://www.vidal.fr/medicaments/substances/digoxine-3750.html","Digoxine 0,125 mg comprimé",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67681303/extrait","DIGOXINE NATIVELLE 0,25 mg, comprimé",["pe",0],["ok",0]]],
    "dimenhydrinate": [["VIDAL","https://www.vidal.fr/medicaments/substances/dimenhydrinate-1270.html","Diménhydrinate 3,147 mg/ml sirop",null,["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68461541/extrait","MERCALM, comprimé pelliculé sécable",null,["asdec",0]]],
    "dimeticone": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69242130/extrait","POLYSILANE UPSA, gel oral en sachet-dose",null,["na",0]]],
    "diosmectite": [["VIDAL","https://www.vidal.fr/medicaments/substances/diosmectite-1280.html","Diosmectite 3 g poudre pour suspension buvable en sachet",["pe",0],["pe",0]]],
    "diphenhydramine": [["VIDAL","https://www.vidal.fr/medicaments/substances/diphenhydramine-6764.html","Diphénhydramine diacéfylline 90 mg comprimé",["pe",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62444574/extrait","NAUTAMINE, comprimé sécable",["ok",0],["asdec",0]]],
    "disopyramide": [["VIDAL","https://www.vidal.fr/medicaments/substances/disopyramide-1292.html","Disopyramide (phosphate) 250 mg comprimé à libération prolongée",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63063487/extrait","RYTHMODAN 100 mg, gélule",null,["asdec",0]]],
    "docosanol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66326694/extrait","ERAZABAN 100 mg/g, crème",["ok",0],["ok",0]]],
    "docusate de sodium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69281980/extrait","NORGALAX, gel rectal en récipient unidose",["asdec",1],["asdec",1]]],
    "domperidone": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62128302/extrait","DOMPERIDONE ARROW 10 mg, comprimé orodispersible",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68427304/extrait","DOMPERIDONE ARROW 10 mg, comprimé orodispersible",["pe",1],["pe",1]]],
    "dornase alfa": [["VIDAL","https://www.vidal.fr/medicaments/substances/dornase-alfa-19914.html","DORNASE ALFA 2 500 UI/2,5 ml sol p inhal p nébulis",["pe",0],["pe",0]]],
    "dorzolamide": [["VIDAL","https://www.vidal.fr/medicaments/substances/dorzolamide-8243.html","Dorzolamide (chlorhydrate) 2 % (20 mg/ml) collyre en solution",["pe",0],["pe",0]]],
    "dorzolamide + timolol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62782316/extrait","COSOPT 20 mg/ml + 5 mg/ml, collyre en solution",["asdec",1],["asdec",0]]],
    "doxylamine": [["VIDAL","https://www.vidal.fr/medicaments/substances/doxylamine-9646.html","Doxylamine succinate 15 mg comprimé",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67103299/extrait","DONORMYL 15 mg, comprimé effervescent sécable",["ok",0],["asdec",0]]],
    "dulaglutide": [["VIDAL","https://www.vidal.fr/medicaments/substances/dulaglutide-24468.html","Dulaglutide 0,75 mg solution injectable en stylo prérempli",["pe",0],["pe",0]]],
    "duloxetine": [["VIDAL","https://www.vidal.fr/medicaments/substances/duloxetine-22918.html","Duloxétine (chlorhydrate) 30 mg gélule gastrorésistante",["pe",0],["pe",0]]],
    "dutasteride": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60051234/extrait","AVODART 0,5 mg, capsule molle",["ci",0],["na",0]]],
    "econazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/econazole-4037.html","Éconazole nitrate 1 % (10 mg/g) crème",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65373901/extrait","MYCOAPAISYL 1 POUR CENT, crème",["asdec",2],["pe",0]]],
    "efavirenz": [["VIDAL","https://www.vidal.fr/medicaments/substances/efavirenz-18667.html","Efavirenz 600 mg comprimé",["ci",0],["pe",0]]],
    "efavirenz + emtricitabine + tenofovir disoproxil": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/atripla-epar-product-information_fr.pdf","ATRIPLA 600 mg/200 mg/245 mg, comprimé",["asdec",1],["asdec",0]]],
    "eletriptan": [["VIDAL","https://www.vidal.fr/medicaments/substances/eletriptan-21846.html","Élétriptan (bromhydrate) 40 mg comprimé",["pe",0],null]],
    "ellaone 30 mg ulipristal": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/ellaone-epar-product-information_fr.pdf#page=5","ellaOne 30 mg, comprimé pelliculé",["asdec",0],["pe",1]]],
    "empagliflozine": [["VIDAL","https://www.vidal.fr/medicaments/substances/empagliflozine-24203.html","Empagliflozine 10 mg comprimé",["pe",0],["pe",0]]],
    "emtricitabine": [["VIDAL","https://www.vidal.fr/medicaments/substances/emtricitabine-22578.html","Emtricitabine 10 mg/ml solution buvable",["pe",0],["pe",0]]],
    "enoxaparine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67753717/extrait","LOVENOX 30 000 UI (300 mg)/3 ml, solution injectable",["pe",0],["ok",0]]],
    "eplerenone": [["VIDAL","https://www.vidal.fr/medicaments/substances/eplerenone-22739.html","Éplérénone 25 mg comprimé",["pe",0],["pe",0]]],
    "erlotinib": [["VIDAL","https://www.vidal.fr/medicaments/substances/erlotinib-22703.html","Erlotinib (chlorhydrate) 100 mg comprimé",["pe",0],["ci",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/tarceva-epar-product-information_fr.pdf","TARCEVA 150 mg, comprimé pelliculé",["pe",0],["asdec",0]]],
    "erythromycine": [["VIDAL","https://www.vidal.fr/medicaments/substances/erythromycine-1371.html","Érythromycine (lactobionate) 1 g poudre pour solution à diluer pour perfusion",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65256289/extrait","ERYTHROGEL 4 %, gel pour application cutanée",null,["pe",0]]],
    "erythromycine + tretinoine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61381765/extrait","ERYLIK, gel pour application cutanée",["ci",0],["asdec",0]]],
    "escitalopram": [["VIDAL","https://www.vidal.fr/medicaments/substances/escitalopram-21916.html","Escitalopram (oxalate) 10 mg comprimé",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67219535/extrait","SEROPLEX 10 mg, comprimé pelliculé sécable",["pe",0],["asdec",0]]],
    "esomeprazole": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63451237/extrait","INEXIUM 10 mg, granulés pour suspension buvable gastrorésistante en sachet",null,["asdec",0]]],
    "estazolam": [["VIDAL","https://www.vidal.fr/medicaments/substances/estazolam-1388.html","Estazolam 2 mg comprimé",["pe",0],["pe",0]]],
    "estradiol": [["VIDAL","https://www.vidal.fr/medicaments/substances/estradiol-1389.html","Estradiol 50 µg/24 h patch transdermique hebdomadaire",null,["pe",0]]],
    "estriol": [["VIDAL","https://www.vidal.fr/medicaments/substances/estriol-1402.html","Estriol 1 mg/dose crème vaginale",null,["pe",0]]],
    "etanercept": [["VIDAL","https://www.vidal.fr/medicaments/substances/etanercept-20006.html","ETANERCEPT 25 mg sol inj ser préremplie",["pe",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/enbrel-epar-product-information_fr.pdf","ENBREL 10 mg, poudre et solvant pour solution injectable pour usage pédiatrique",["asdec",0],["ok",0]]],
    "ethinylestradiol + levonorgestrel": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66819566/extrait","LEELOO 0,1 mg/0,02 mg, comprimé enrobé",["ci",0],null]],
    "ethinylestradiol + levonorgestrel 2e generation": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66819566/extrait","LEELOO 0,1 mg/0,02 mg, comprimé enrobé",["ci",0],null]],
    "etifoxine": [["VIDAL","https://www.vidal.fr/medicaments/substances/etifoxine-9881.html","Étifoxine chlorhydrate 50 mg gélule",["pe",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63136857/extrait","STRESAM, gélule",["asdec",0],["asdec",0]]],
    "euphytose": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68171068/extrait","EUPHYTOSE, comprimé enrobé",["asdec",0],["asdec",0]]],
    "everolimus": [["VIDAL","https://www.vidal.fr/medicaments/substances/everolimus-22714.html","Évérolimus 10 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63177804/extrait","CERTICAN 0,1 mg, comprimé dipersible",["asdec",1],["asdec",0]]],
    "evolocumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/evolocumab-24494.html","EVOLOCUMAB 140 mg/1 ml sol inj stylo prérempli",["pe",0],["pe",0]]],
    "ezetimibe + atorvastatine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69289176/extrait","LIPTRUZET 10 mg/20 mg, comprimé pelliculé",["ci",0],["ci",0]]],
    "faricimab": [["VIDAL","https://www.vidal.fr/medicaments/substances/faricimab-100429.html","FARICIMAB 120 mg/ml sol inj",["pe",0],["pe",0]]],
    "fentanyl": [["VIDAL","https://www.vidal.fr/medicaments/substances/fentanyl-1476.html","Fentanyl 100 µg/h patch transdermique",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68336954/extrait","ABSTRAL 100 microgrammes, comprimé sublingual",["pe",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65409532/extrait","DUROGESIC 100 microgrammes/heure, dispositif transdermique",["asdec",1],null]],
    "fenticonazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/fenticonazole-13099.html","Fenticonazole nitrate 2 % (20 mg/g) crème",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63987103/extrait","LOMEXIN 2 %, crème",["ok",0],["ok",0]]],
    "fer + acide folique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64875192/extrait","TARDYFERON B9, comprimé pelliculé",["ok",0],["ok",0]]],
    "fesoterodine": [["VIDAL","https://www.vidal.fr/medicaments/substances/fesoterodine-23531.html","Fésotérodine fumarate 4 mg comprimé à libération prolongée",["pe",0],["pe",0]]],
    "fezolinetant": [["VIDAL","https://www.vidal.fr/medicaments/substances/fezolinetant-100624.html","Fézolinétant 45 mg comprimé",null,["ci",0]]],
    "fidaxomicine": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/dificlir-epar-product-information_fr.pdf","DIFICLIR 200 mg, comprimé pelliculé",["asdec",0],null]],
    "filgrastim": [["VIDAL","https://www.vidal.fr/medicaments/substances/filgrastim-1493.html","PEGFILGRASTIM 6 mg/0,6 ml sol inj ser préremplie",["pe",0],["pe",0]]],
    "finasteride": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61798869/extrait","FINCREZO 2,275 mg/mL, solution pour pulvérisation cutanée",["ci",0],null]],
    "finerenone": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/kerendia-epar-product-information_fr.pdf","Kerendia 10 mg comprimés pelliculés",["asdec",1],["pe",0]]],
    "flecainide": [["VIDAL","https://www.vidal.fr/medicaments/substances/flecainide-15580.html","Flécaïnide acétate 100 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69487126/extrait","FLECAINE 10 mg/ml, solution injectable",["asdec",0],["pe",0]]],
    "fludrocortisone": [["VIDAL","https://www.vidal.fr/medicaments/substances/fludrocortisone-5449.html","Fludrocortisone (acétate) 50 µg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64199305/extrait","FLUCORTAC 50 microgrammes, comprimé sécable",null,["asdec",0]]],
    "fluoxetine": [["VIDAL","https://www.vidal.fr/medicaments/substances/fluoxetine-6007.html","Fluoxétine (chlorhydrate) 20 mg gélule",["pe",0],["pe",0]]],
    "fluticasone + salmeterol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60569419/extrait","SERETIDE DISKUS 500 microgrammes/50 microgrammes/dose, poudre pour inhalation en récipient unidose",["pe",0],null]],
    "fluvastatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/fluvastatine-15295.html","Fluvastatine (sodique) 20 mg gélule",["ci",0],["ci",0]]],
    "fumarate ferreux": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64404201/extrait","FUMAFER 66 mg, comprimé pelliculé",["ok",0],["ok",0]]],
    "furosemide": [["VIDAL","https://www.vidal.fr/medicaments/substances/furosemide-1579.html","Furosémide 40 mg comprimé",["asdec",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63736250/extrait","LASILIX 10 mg/ml, solution buvable",["asdec",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66441419/extrait","LASILIX 20 mg/2 ml, solution injectable en ampoule",["asdec",0],null]],
    "gabapentine": [["VIDAL","https://www.vidal.fr/medicaments/substances/gabapentine-7048.html","Gabapentine 300 mg gélule",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62678755/extrait","NEURONTIN 100 mg, gélule",["pe",0],["pe",0]]],
    "ginkor fort": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66043002/extrait","GINKOR FORT, gélule",["asdec",0],["asdec",0]]],
    "gliclazide": [["VIDAL","https://www.vidal.fr/medicaments/substances/gliclazide-1641.html","Gliclazide 60 mg comprimé à libération modifiée",["pe",0],["ci",0]]],
    "glucagon": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/baqsimi-epar-product-information_fr.pdf","BAQSIMI 3 mg, poudre nasale en récipient unidose",["ok",0],["ok",0]]],
    "guronsan": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61889660/extrait","GURONSAN, comprimé effervescent",null,["asdec",0]]],
    "haloperidol": [["VIDAL","https://www.vidal.fr/medicaments/substances/haloperidol-1726.html","Halopéridol (décanoate) 50 mg/ml solution injectable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61490049/extrait","HALDOL 1 mg, comprimé",["asdec",0],["pe",0]]],
    "helicidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/helicidine-1749.html","Hélicidine 10 % (100 mg/ml) sirop",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61404858/extrait","HELICIDINE 10 POUR CENT SANS SUCRE, sirop édulcoré à la saccharine sodique et au maltitol liquide",["pe",0],["pe",0]]],
    "hexamidine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69555100/extrait","HEXOMEDINE TRANSCUTANEE 1,5 POUR MILLE, solution pour application locale",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62186241/extrait","DESOMEDINE 0,1 %, collyre en solution",["ok",0],["ok",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61898734/extrait","DESOMEDINE 0,1 %, solution pour pulvérisations nasales",["ok",0],["ok",0]]],
    "homeoptic": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60925192/extrait","HOMEOPTIC, collyre en récipient unidose",["ok",0],["ok",0]]],
    "hydrochlorothiazide": [["VIDAL","https://www.vidal.fr/medicaments/substances/hydrochlorothiazide-1798.html","Hydrochlorothiazide 25 mg comprimé",["ci",0],["ci",0]]],
    "hydrocortisone + lidocaine + mefenidramium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63105203/extrait","ONCTOSE HYDROCORTISONE, crème",["ok",0],["pe",0]]],
    "hydroxychloroquine": [["VIDAL","https://www.vidal.fr/medicaments/substances/hydroxychloroquine-15583.html","Hydroxychloroquine sulfate 200 mg comprimé",["ci",0],["ci",0]]],
    "hydroxyzine": [["VIDAL","https://www.vidal.fr/medicaments/substances/hydroxyzine-6796.html","Hydroxyzine chlorhydrate 25 mg comprimé",["pe",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61162294/extrait","ATARAX 2 mg/mL, sirop",["pe",0],["asdec",0]]],
    "hypromellose": [["VIDAL","https://www.vidal.fr/medicaments/substances/hypromellose-1837.html","Vémurafénib (succinate d'acétate d'hypromellose) 240 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65042132/extrait","ARTELAC 1,6 mg/0,5 mL, collyre en récipient unidose",["ok",0],["ok",0]]],
    "ibuprofene": [["VIDAL","https://www.vidal.fr/medicaments/substances/ibuprofene-1844.html","Ibuprofène 400 mg comprimé",["ci",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68634000/extrait","ADVIL 200 mg, comprimé enrobé",["ci",2],["asdec",0]]],
    "icaridine": [["Guide","https://www.travail-sante.gouv.fr/IMG/pdf/recommandations_voyageurs_2025_27_juin.pdf#page=74","Icaridine · répulsif cutané, vérifier la concentration",["pe",3],["pe",4]]],
    "icosapent ethyl": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/vazkepa-epar-product-information_fr.pdf","VAZKEPA 998 mg, capsule molle",["asdec",1],["pe",1]]],
    "imipramine": [["VIDAL","https://www.vidal.fr/medicaments/substances/imipramine-6798.html","Imipramine chlorhydrate 10 mg comprimé",null,["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68574699/extrait","TOFRANIL 10 mg, comprimé enrobé",["ok",0],["ci",0]]],
    "imiquimod": [["VIDAL","https://www.vidal.fr/medicaments/substances/imiquimod-18519.html","Imiquimod 5 % (50 mg/g) crème en sachet",["pe",0],["pe",0]]],
    "inclisiran": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/leqvio-epar-product-information_fr.pdf#page=4","LEQVIO 284 mg, solution injectable",["asdec",0],["pe",1]]],
    "indacaterol": [["VIDAL","https://www.vidal.fr/medicaments/substances/indacaterol-23302.html","Indacatérol (maléate) 150 µg poudre pour inhalation en gélule",["pe",0],["pe",0]]],
    "insuline asparte": [["VIDAL","https://www.vidal.fr/medicaments/substances/insuline-asparte-21830.html","INSULINE ASPARTE 100 UI/ml sol inj cart",["pe",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/novorapid-epar-product-information_fr.pdf","NOVORAPID 100 unités/ml, solution injectable",["ok",0],null]],
    "insuline glargine": [["VIDAL","https://www.vidal.fr/medicaments/substances/insuline-glargine-20401.html","INSULINE GLARGINE 100 UI/ml sol inj stylo prérempli",["pe",0],["pe",0]]],
    "insuline lispro": [["VIDAL","https://www.vidal.fr/medicaments/substances/insuline-lispro-17013.html","INSULINE LISPRO 100 UI/ml sol inj stylo prérempli",["pe",0],["pe",0]]],
    "ir3535": [["Guide","https://www.travail-sante.gouv.fr/IMG/pdf/recommandations_voyageurs_2025_27_juin.pdf#page=74","IR3535 · répulsif cutané, vérifier la concentration",["pe",3],["pe",4]]],
    "irbesartan": [["VIDAL","https://www.vidal.fr/medicaments/substances/irbesartan-17778.html","Irbésartan 150 mg comprimé",["ci",0],["pe",0]]],
    "isavuconazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/isavuconazole-24436.html","Isavuconazonium (sulfate) 100 mg gélule",["ci",0],["ci",0]]],
    "isoconazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/isoconazole-6812.html","Isoconazole nitrate 2 % (20 mg/g) crème",["pe",2],["pe",0]]],
    "isoniazide": [["VIDAL","https://www.vidal.fr/medicaments/substances/isoniazide-1913.html","Isoniazide 150 mg comprimé",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69568222/extrait","RIMIFON 150 mg, comprimé",["ok",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69515643/extrait","RIMIFON 500 mg/5 ml, solution injectable/pour perfusion",["ok",0],["asdec",0]]],
    "isotretinoine": [["VIDAL","https://www.vidal.fr/medicaments/substances/isotretinoine-1919.html","Isotrétinoïne 10 mg capsule molle",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66296030/extrait","ROACCUTANE 0,05 POUR CENT, gel pour application locale",["ci",0],["asdec",0]]],
    "ivabradine": [["VIDAL","https://www.vidal.fr/medicaments/substances/ivabradine-22788.html","Ivabradine (chlorhydrate) 5 mg comprimé",["ci",0],["ci",0]]],
    "ivacaftor": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/kalydeco-epar-product-information_fr.pdf#page=13","KALYDECO, ivacaftor par voie orale",["asdec",0],["pe",1]]],
    "ivacaftor + tezacaftor + elexacaftor": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/kaftrio-epar-product-information_fr.pdf","KAFTRIO 37,5 mg/25 mg/50 mg, comprimé pelliculé",["asdec",0],["pe",0]]],
    "ivermectine": [["VIDAL","https://www.vidal.fr/medicaments/substances/ivermectine-4063.html","Ivermectine 3 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69444281/extrait","SOOLANTRA 10 mg/g, crème",["asdec",0],["pe",0]]],
    "ketoconazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/ketoconazole-1956.html","Kétoconazole 2 % (20 mg/g) gel en sachet",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60557096/extrait","KETODERM 2 %, crème",["ok",0],["ok",0]]],
    "ketoprofene": [["VIDAL","https://www.vidal.fr/medicaments/substances/ketoprofene-1957.html","Kétoprofène 100 mg comprimé à libération prolongée",["ci",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64768525/extrait","TOPREC 25 mg, comprimé",["ci",2],["asdec",0]]],
    "lacosamide": [["VIDAL","https://www.vidal.fr/medicaments/substances/lacosamide-23027.html","Lacosamide 100 mg comprimé",["pe",0],["asdec",0]]],
    "lactulose": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60155329/extrait","DUPHALAC 10 g/15 ml, solution buvable en sachet",["ok",0],["ok",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67432348/extrait","LACTULOSE ARROW 10 g/15 ml, solution buvable en sachet-dose",["ok",0],["ok",0]]],
    "lamotrigine": [["VIDAL","https://www.vidal.fr/medicaments/substances/lamotrigine-12097.html","Lamotrigine 100 mg comprimé dispersible / à croquer",["pe",0],["asdec",0]]],
    "lansoprazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/lansoprazole-2059.html","Lansoprazole 15 mg gélule gastrorésistante",null,["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69966450/extrait","LANSOPRAZOLE ALMUS PHARMA 15 mg, gélule gastro-résistante",["asdec",0],null]],
    "latanoprost + netarsudil": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/roclanda-epar-product-information_fr.pdf#page=5","ROCLANDA 50 µg/ml + 200 µg/ml, collyre",["asdec",0],["pe",1]]],
    "letrozole": [["VIDAL","https://www.vidal.fr/medicaments/substances/letrozole-16954.html","Létrozole 2,5 mg comprimé",["ci",0],["ci",0]]],
    "levetiracetam": [["VIDAL","https://www.vidal.fr/medicaments/substances/levetiracetam-18990.html","Lévétiracétam 500 mg comprimé",["pe",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/keppra-epar-product-information_fr.pdf","KEPPRA 100 mg/ml, solution buvable",["ok",0],["asdec",0]]],
    "levobunolol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63572025/extrait","BETAGAN 0,5 % , collyre en solution en récipient unidose",["asdec",1],null]],
    "levocabastine": [["VIDAL","https://www.vidal.fr/medicaments/substances/levocabastine-2081.html","Lévocabastine (chlorhydrate) 0,05 % (0,5 mg/ml) collyre en suspension",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60596010/extrait","ALLERGIFLASH 0,05 %, collyre en solution",["ok",0],["asdec",0]]],
    "levodopa + benserazide": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65122219/extrait","MODOPAR 125 (100 mg/25 mg), gélule",["ci",0],["ci",0]]],
    "levodopa + carbidopa": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64757532/extrait","DUODOPA 20 mg/ml + 5 mg/ml, gel intestinal",["asdec",1],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69606865/extrait","SINEMET 100 mg/10 mg, comprimé",["ok",0],["asdec",0]]],
    "levofloxacine": [["VIDAL","https://www.vidal.fr/medicaments/substances/levofloxacine-18499.html","Lévofloxacine 500 mg comprimé",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67660704/extrait","LEVOFLOXACINE ARROW 5 mg/mL, solution pour perfusion en poche",["ci",0],["ci",0]]],
    "levonorgestrel": [["VIDAL","https://www.vidal.fr/medicaments/substances/levonorgestrel-2086.html","Lévonorgestrel 1,5 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68486929/extrait","MICROVAL, comprimé enrobé",null,["ok",0]]],
    "levothyroxine": [["VIDAL","https://www.vidal.fr/medicaments/substances/levothyroxine-14697.html","Lévothyroxine sodique 100 µg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68416845/extrait","LEVOTHYROX 100 microgrammes, comprimé sécable",null,["ok",0]]],
    "lidocaine": [["VIDAL","https://www.vidal.fr/medicaments/substances/lidocaine-2097.html","Lidocaïne chlorhydrate 1 % (10 mg/ml) solution injectable",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65538840/extrait","VERSATIS 700 mg, emplâtre médicamenteux",["asdec",1],null]],
    "lidocaine prilocaine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63396602/extrait","EMLA 5 POUR CENT, crème",null,["ok",0]]],
    "linezolide": [["VIDAL","https://www.vidal.fr/medicaments/substances/linezolide-21801.html","Linézolide 2 mg/ml solution pour perfusion",["pe",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68311278/extrait","ZYVOXID 600 mg, comprimé pelliculé",["asdec",1],null]],
    "liraglutide": [["VIDAL","https://www.vidal.fr/medicaments/substances/liraglutide-23220.html","LIRAGLUTIDE 6 mg/ml sol inj stylo prérempli",["pe",0],["pe",0]]],
    "lithium": [["VIDAL","https://www.vidal.fr/medicaments/substances/lithium-2117.html","Lithium (citrate) 1 mg/2 ml (0,5 mg/ml) solution buvable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62124478/extrait","TERALITHE 250 mg, comprimé sécable",["asdec",2],["ci",0]]],
    "lithium carbonate": [["VIDAL","https://www.vidal.fr/medicaments/substances/lithium-2117.html","Lithium (citrate) 1 mg/2 ml (0,5 mg/ml) solution buvable",["pe",0],["pe",0]]],
    "loperamide": [["VIDAL","https://www.vidal.fr/medicaments/substances/loperamide-5732.html","Lopéramide chlorhydrate 2 mg gélule",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65272215/extrait","IMODIUMLINGUAL 2 mg, lyophilisat oral",["pe",0],["asdec",0]]],
    "loratadine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67918713/extrait","LORATADINE ALMUS 10 mg, comprimé",["asdec",0],["asdec",0]]],
    "lormetazepam": [["VIDAL","https://www.vidal.fr/medicaments/substances/lormetazepam-2138.html","Lormétazépam 1 mg comprimé",["pe",0],["pe",0]]],
    "lymecycline": [["VIDAL","https://www.vidal.fr/medicaments/substances/lymecycline-2146.html","Lymécycline 226 mg gélule",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60061171/extrait","TETRALYSAL 150 mg, gélule",["asdec",0],["asdec",0]]],
    "macrogol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69298346/extrait","FORLAX 10 g, poudre pour solution buvable en sachet",["ok",0],["ok",0]]],
    "magnesium": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68633852/extrait","MAG 2 100 mg, comprimé",["pe",0],["asdec",0]]],
    "medrogestone": [["VIDAL","https://www.vidal.fr/medicaments/substances/medrogestone-2251.html","Médrogestone 5 mg comprimé",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69346531/extrait","COLPRONE 5 mg, comprimé",null,["asdec",0]]],
    "mefenidramium + lidocaine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60291795/extrait","ONCTOSE, crème",["pe",0],["pe",0]]],
    "melatonine": [["VIDAL","https://www.vidal.fr/medicaments/substances/melatonine-20629.html","Mélatonine 2 mg comprimé à libération prolongée",["ci",0],["ci",0]]],
    "meropenem": [["VIDAL","https://www.vidal.fr/medicaments/substances/meropenem-17685.html","Méropénem 1 g poudre pour solution injectable/pour perfusion",["pe",0],["pe",0]]],
    "mesalazine": [["VIDAL","https://www.vidal.fr/medicaments/substances/mesalazine-2329.html","Mésalazine 1 g suppositoire",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65855463/extrait","FIVASA 1 g, suppositoire",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65633046/extrait","FIVASA 1600 mg, comprimé gastro-résistant",["asdec",1],["pe",0]]],
    "mesna": [["VIDAL","https://www.vidal.fr/medicaments/substances/mesna-2330.html","Mesna 1 g/10 ml (0,1 g/ml) solution pour perfusion",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66889194/extrait","UROMITEXAN 400 mg, comprimé pelliculé sécable",null,["ci",0]]],
    "metformine": [["VIDAL","https://www.vidal.fr/medicaments/substances/metformine-2339.html","Metformine chlorhydrate 1 000 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61052830/extrait","GLUCOPHAGE 1000 mg, comprimé pelliculé sécable",null,["asdec",0]]],
    "metformine + sitagliptine": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/janumet-epar-product-information_fr.pdf#page=8","JANUMET 50 mg/1 000 mg, comprimé",["asdec",0],["ci",0]]],
    "methionine": [["VIDAL","https://www.vidal.fr/medicaments/substances/methionine-2343.html","CETOLEUCINE SEL DE CA 101 mg + CETOPHENYLALANINE SEL DE CA 68 mg + CETOVALINE SEL DE CA 86 mg + DL-CETO-ISOLEUCINE SEL DE CA 67 mg + DL-HYDROXYMETHIONINE SEL DE CA 59 mg + L-HISTIDINE 38 mg + L-LYSINE ACETATE 105 mg + L-THREONINE 53 mg + L-TRYPTOPHANE 23 mg + L-TYROSINE 30 mg cp",["pe",0],["pe",0]]],
    "methotrexate": [["VIDAL","https://www.vidal.fr/medicaments/substances/methotrexate-2347.html","Méthotrexate 2,5 mg comprimé",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65415275/extrait","IMETH 10 mg/0,4 ml, solution injectable en seringue préremplie",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64768062/extrait","METOJECT 10 mg/0,2 ml, solution injectable en seringue préremplie",["ci",0],["ci",0]]],
    "methylphenidate": [["VIDAL","https://www.vidal.fr/medicaments/substances/methylphenidate-6226.html","Méthylphénidate chlorhydrate 54 mg comprimé à libération prolongée",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60059081/extrait","RITALINE 10 mg, comprimé sécable",["asdec",1],null]],
    "metoclopramide": [["VIDAL","https://www.vidal.fr/medicaments/substances/metoclopramide-2362.html","Métoclopramide chlorhydrate 10 mg comprimé",["pe",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61729093/extrait","PRIMPERAN 10 mg/2 ml, solution injectable en ampoule",["pe",0],["asdec",0]]],
    "metoprolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/metoprolol-6539.html","Métoprolol tartrate 100 mg comprimé",["pe",0],["pe",0]]],
    "metronidazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/metronidazole-2370.html","Métronidazole 0,5 % (5 mg/ml) solution pour perfusion",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65020253/extrait","FLAGYL 125 mg/5 ml, suspension buvable",["ok",0],null]],
    "mianserine": [["VIDAL","https://www.vidal.fr/medicaments/substances/mianserine-2374.html","Miansérine chlorhydrate 10 mg comprimé",["pe",0],["pe",0]]],
    "miconazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/miconazole-2376.html","Miconazole 2 % (20 mg/g) gel buccal",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69184289/extrait","DAKTARIN 2 %, gel buccal",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62555293/extrait","DAKTARIN 2 %, poudre pour application cutanée",["ok",0],null]],
    "midazolam": [["VIDAL","https://www.vidal.fr/medicaments/substances/midazolam-2380.html","Midazolam 5 mg/ml solution injectable/rectale",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68341392/extrait","MIDAZOLAM ACCORD 1 mg/ml, solution injectable",["ok",0],["asdec",0]]],
    "midodrine": [["VIDAL","https://www.vidal.fr/medicaments/substances/midodrine-6227.html","Midodrine chlorhydrate 2,5 mg comprimé",["pe",0],["pe",0]]],
    "millepertuis extrait": [["VIDAL","https://www.vidal.fr/medicaments/substances/millepertuis-15066.html","MILLEPERTUIS EXTRAIT SEC DE SOMMITE FLEURIE 300 mg cp",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65167997/extrait","MILDAC 600 mg, comprimé enrobé",["ci",0],["asdec",0]]],
    "minoxidil": [["VIDAL","https://www.vidal.fr/medicaments/substances/minoxidil-2395.html","Minoxidil 2 % (20 mg/ml) solution pour application capillaire",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62725176/extrait","ALOPEXY 2 %, solution pour application cutanée",["asdec",0],["asdec",0]]],
    "mirtazapine": [["VIDAL","https://www.vidal.fr/medicaments/substances/mirtazapine-18051.html","Mirtazapine 15 mg comprimé",["pe",0],["pe",0]]],
    "moclobemide": [["VIDAL","https://www.vidal.fr/medicaments/substances/moclobemide-4149.html","Moclobémide 150 mg comprimé",["pe",0],["ci",0]]],
    "morphine sulfate": [["VIDAL","https://www.vidal.fr/medicaments/substances/morphine-5636.html","Morphine chlorhydrate 10 mg/ml solution injectable",["pe",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66828412/extrait","MOSCONTIN 10 mg, comprimé enrobé à libération prolongée",["pe",0],["ci",0]]],
    "moxonidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/moxonidine-6984.html","Moxonidine 0,2 mg comprimé",["pe",0],["pe",0]]],
    "mupirocine": [["VIDAL","https://www.vidal.fr/medicaments/substances/mupirocine-3997.html","Mupirocine 2 % (20 mg/g) pommade",null,["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69265691/extrait","MUPIDERM 2 %, pommade",null,["ok",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66325311/extrait","BACTROBAN 2 %, pommade nasale",null,["ok",0]]],
    "mycophenolate mofetil": [["RCP","https://www.ema.europa.eu/en/documents/product-information/cellcept-epar-product-information_en.pdf","CELLCEPT, mycophénolate mofétil par voie orale",["ci",1],["ci",0]]],
    "naldemedine": [["VIDAL","https://www.vidal.fr/medicaments/substances/naldemedine-25954.html","Naldémédine (tosilate) 200 µg comprimé",["pe",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/rizmoic-epar-product-information_fr.pdf","RIZMOIC 200 microgrammes, comprimé pelliculé",["asdec",1],["asdec",0]]],
    "naloxegol": [["VIDAL","https://www.vidal.fr/medicaments/substances/naloxegol-24946.html","Naloxégol (oxalate) 12,5 mg comprimé",["pe",0],["pe",0]]],
    "naloxone": [["VIDAL","https://www.vidal.fr/medicaments/substances/naloxone-8896.html","Naloxone chlorhydrate 0,4 mg/ml solution injectable",["pe",0],null],["RCP","https://www.ema.europa.eu/fr/documents/product-information/nyxoid-epar-product-information_fr.pdf","NYXOID 1,8 mg, solution pour pulvérisation nasale en récipient unidose",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62968616/extrait","PRENOXAD 0,91 mg/ml, solution injectable en seringue préremplie",["ok",0],null]],
    "nebivolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/nebivolol-16986.html","Nébivolol (chlorhydrate) 5 mg comprimé",["pe",0],["pe",0]]],
    "nefopam": [["VIDAL","https://www.vidal.fr/medicaments/substances/nefopam-11988.html","Néfopam chlorhydrate 20 mg/2 ml (10 mg/ml) solution injectable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62580656/extrait","ACUPAN 20 mg/2 mL, solution injectable",["pe",0],["pe",0]]],
    "nicorette fruits 2 mg sans sucre": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61683322/extrait","NICORETTE FRUITS 2 mg SANS SUCRE, gomme à mâcher",["pe",2],["asdec",1]]],
    "nicotine": [["VIDAL","https://www.vidal.fr/medicaments/substances/nicotine-2495.html","Nicotine (résinate) 2 mg gomme à mâcher médicamenteuse",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60052222/extrait","NICOTINELL 1 mg/dose, solution pour pulvérisation buccale",null,["asdec",0]]],
    "nirsevimab": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/beyfortus-epar-product-information_fr.pdf#page=5","BEYFORTUS 100 mg, seringue préremplie",["na",0],["na",0]]],
    "nitrazepam": [["VIDAL","https://www.vidal.fr/medicaments/substances/nitrazepam-4151.html","Nitrazépam 5 mg comprimé",["ci",0],["ci",0]]],
    "nomegestrol": [["VIDAL","https://www.vidal.fr/medicaments/substances/nomegestrol-6839.html","Nomégestrol acétate 5 mg comprimé",["pe",0],["pe",0]]],
    "norlevo 1 5 mg levonorgestrel": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60812935/extrait","NORLEVO 1,5 mg, comprimé",["na",0],["pe",1]]],
    "nux vomica": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62459811/extrait","NUX VOMICA COMPLEXE N°49, solution buvable en gouttes",["asdec",0],["asdec",0]]],
    "ofloxacine": [["VIDAL","https://www.vidal.fr/medicaments/substances/ofloxacine-2539.html","Ofloxacine 200 mg comprimé",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68399214/extrait","OFLOCET 1,5 mg/0,5 ml, solution auriculaire en récipient unidose",["asdec",0],["asdec",0]]],
    "olanzapine": [["VIDAL","https://www.vidal.fr/medicaments/substances/olanzapine-17677.html","Olanzapine 10 mg comprimé",["pe",0],["pe",0]]],
    "omeprazole": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69606819/extrait","MOPRAL 10 mg, gélule gastro-résistante",["ok",0],null]],
    "ondansetron": [["VIDAL","https://www.vidal.fr/medicaments/substances/ondansetron-6843.html","Ondansétron (chlorhydrate) 8 mg comprimé",["ci",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65991171/extrait","ZOPHREN 2 mg/ml, solution injectable en ampoule (IV)",["asdec",2],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60530882/extrait","ZOPHREN 4 mg, comprimé pelliculé",["asdec",2],["asdec",0]]],
    "ornidazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/ornidazole-3748.html","Ornidazole 1 g/6 ml (166,667 mg/ml) solution pour perfusion",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61921510/extrait","TIBERAL, comprimé",["asdec",2],["asdec",0]]],
    "oxaliplatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/oxaliplatine-16665.html","Oxaliplatine 5 mg/ml solution à diluer pour perfusion",["pe",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61941057/extrait","ELOXATINE 5 mg/ml, solution à diluer pour perfusion",null,["ci",0]]],
    "oxazepam": [["VIDAL","https://www.vidal.fr/medicaments/substances/oxazepam-2601.html","Oxazépam 10 mg comprimé",["pe",0],["pe",0]]],
    "oxomemazine": [["VIDAL","https://www.vidal.fr/medicaments/substances/oxomemazine-2608.html","Oxomémazine 0,33 mg/ml solution buvable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62982231/extrait","TOPLEXIL 0,33 mg/ml, sirop",["asdec",2],["asdec",0]]],
    "oxybutynine": [["VIDAL","https://www.vidal.fr/medicaments/substances/oxybutynine-5699.html","Oxybutynine chlorhydrate 5 mg comprimé",["pe",0],["pe",0]]],
    "oxycodone": [["VIDAL","https://www.vidal.fr/medicaments/substances/oxycodone-6329.html","Oxycodone chlorhydrate 40 mg comprimé à libération prolongée",["pe",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61200108/extrait","OXYCONTIN LP 10 mg, comprimé pelliculé à libération prolongée",["asdec",0],["ci",0]]],
    "oxyde de zinc": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60756600/extrait","OXYPLASTINE 46 %, pommade",["asdec",0],["pe",0]]],
    "oxygene medicinal": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64606174/extrait","OXYGENE MEDICINAL AIR LIQUIDE ANTILLES GUYANE 200 bar, gaz pour inhalation, en bouteille",["pe",0],null]],
    "oxygenotherapie": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64606174/extrait","OXYGENE MEDICINAL AIR LIQUIDE ANTILLES GUYANE 200 bar, gaz pour inhalation, en bouteille",["pe",0],null]],
    "oxymetazoline": [["VIDAL","https://www.vidal.fr/medicaments/substances/oxymetazoline-6847.html","Oxymétazoline chlorhydrate 0,05 % (0,5 mg/ml) solution pour pulvérisation nasale",["pe",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65639939/extrait","PERNAZENE 0,05 POUR CENT, solution pour pulvérisation nasale",["asdec",0],["asdec",0]]],
    "paclitaxel": [["VIDAL","https://www.vidal.fr/medicaments/substances/paclitaxel-4403.html","Paclitaxel 6 mg/ml solution à diluer pour perfusion",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65394660/extrait","PACLITAXEL AHCL 6 mg/ml, solution à diluer pour perfusion",["asdec",1],["ci",0]]],
    "pancreatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/pancreatine-10161.html","PANCREATINE 244 mg gél (glé gastrorésis)",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65132633/extrait","EUROBIOL 12500 U/dose, granulés",["pe",0],["ok",0]]],
    "pantoprazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/pantoprazole-8160.html","Pantoprazole (sel de Na) 20 mg comprimé gastrorésistant",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60550568/extrait","EUPANTOL 40 mg, poudre pour solution injectable (IV)",["asdec",0],null]],
    "paracetamol": [["VIDAL","https://www.vidal.fr/medicaments/substances/paracetamol-2649.html","Paracétamol 1 g comprimé",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67458001/extrait","CLARADOL 500 mg, comprimé sécable",["ok",0],["ok",0]]],
    "paracetamol + cafeine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61964091/extrait","CEFALINE HAUTH 500 mg/50 mg, comprimé pelliculé sécable",["pe",0],null]],
    "paracetamol + codeine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66003374/extrait","DAFALGAN CODEINE, comprimé pelliculé",["ok",0],["ci",0]]],
    "paroxetine": [["VIDAL","https://www.vidal.fr/medicaments/substances/paroxetine-5854.html","Paroxétine (chlorhydrate) 20 mg comprimé",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60160707/extrait","DEROXAT 20 mg, comprimé pelliculé sécable",["pe",0],["ok",0]]],
    "pemetrexed": [["VIDAL","https://www.vidal.fr/medicaments/substances/pemetrexed-22628.html","Pémétrexed (diarginine) 25 mg/ml solution à diluer pour perfusion",["pe",0],["ci",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/alimta-epar-product-information_fr.pdf","ALIMTA 100 mg, poudre pour solution à diluer pour perfusion",["asdec",1],["asdec",0]]],
    "perindopril": [["VIDAL","https://www.vidal.fr/medicaments/substances/perindopril-5690.html","Périndopril tert-butylamine 4 mg comprimé",["ci",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68391071/extrait","COVERSYL 10 mg, comprimé pelliculé",["ci",2],["asdec",0]]],
    "perindopril + amlodipine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69266583/extrait","PERINDOPRIL ARGININE/AMLODIPINE HCS 10 mg/10 mg, comprimé",["ci",2],["asdec",0]]],
    "permethrine": [["VIDAL","https://www.vidal.fr/medicaments/substances/permethrine-2712.html","Perméthrine 5 % (50 mg/g) crème",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61712553/extrait","TOPISCAB 5 %, crème",["ok",0],null]],
    "permixon": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60200678/extrait","PERMIXON 160 mg, gélule",["na",0],["na",0]]],
    "peroxyde d hydrogene": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61824381/extrait","EAU OXYGÉNÉE 10 VOLUMES COOPER, solution cutanée",["nd",0],["nd",0]]],
    "peroxyde de benzoyle": [["VIDAL","https://www.vidal.fr/medicaments/substances/peroxyde-de-benzoyle-2713.html","Peroxyde de benzoyle 5 % (50 mg/g) gel",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64401746/extrait","CURASPOT 5 %, gel",["pe",0],["pe",0]]],
    "phenobarbital": [["VIDAL","https://www.vidal.fr/medicaments/substances/phenobarbital-2729.html","Phénobarbital 100 mg comprimé",["pe",0],["asdec",0]]],
    "phenylephrine": [["VIDAL","https://www.vidal.fr/medicaments/substances/phenylephrine-5812.html","Phényléphrine (chlorhydrate) 100 µg/ml solution injectable",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67554633/extrait","NEOSYNEPHRINE 5 % FAURE, collyre en solution",["ci",0],["ci",0]]],
    "phloroglucinol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64970338/extrait","SPASFON LYOC 160 mg, lyophilisat oral",["pe",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62858931/extrait","PHLOROGLUCINOL ARROW 160 mg, comprimé orodispersible",["pe",0],["asdec",0]]],
    "pilocarpine": [["VIDAL","https://www.vidal.fr/medicaments/substances/pilocarpine-6853.html","Pilocarpine chlorhydrate 2 % (20 mg/ml) collyre en solution",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60175972/extrait","PILOCARPINE 2 POUR CENT FAURE, collyre en solution en récipient unidose",["asdec",0],["asdec",0]]],
    "pivmecillinam": [["VIDAL","https://www.vidal.fr/medicaments/substances/pivmecillinam-15597.html","Pivmecillinam chlorhydrate 200 mg comprimé",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60670489/extrait","SELEXID 200 mg, comprimé pelliculé",["ok",0],["ok",0]]],
    "podophyllotoxine": [["VIDAL","https://www.vidal.fr/medicaments/substances/podophyllotoxine-2831.html","Podophyllotoxine 0,5 % (5 mg/ml) solution pour application cutanée",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61111385/extrait","CONDYLINE 0,5 %, solution pour application cutanée",["ci",0],["ci",0]]],
    "polystyrene sulfonate de calcium": [["VIDAL","https://www.vidal.fr/medicaments/substances/polystyrene-sulfonate-de-calcium-762.html","Calcium (polystyrène sulfonate de calcium) 1,8 mmol/1 g (854 mg/g) poudre pour suspension buvable et rectale",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63815331/extrait","RESIKALI, poudre pour suspension orale/rectale",["asdec",1],["asdec",1]]],
    "povidone": [["VIDAL","https://www.vidal.fr/medicaments/substances/povidone-2863.html","Povidone 1,5 % (15 mg/ml) collyre en solution",["pe",0],null]],
    "povidone + alcool polyvinylique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61389541/extrait","REFRESH, collyre unidose",["pe",0],["pe",0]]],
    "povidone iodee": [["VIDAL","https://www.vidal.fr/medicaments/substances/povidone-iodee-2866.html","Povidone iodée 1 % (10 mg/ml) solution pour gargarisme/bain de bouche",["ci",2],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68964585/extrait","BETADINE DERMIQUE 10 POUR CENT, solution pour application locale",["ci",2],["ci",0]]],
    "pravastatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/pravastatine-2901.html","Pravastatine sodique 20 mg comprimé",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61650728/extrait","PRAVASTATINE ACCORD 10 mg, comprimé",["ci",0],["ci",0]]],
    "prazepam": [["VIDAL","https://www.vidal.fr/medicaments/substances/prazepam-2903.html","Prazépam 10 mg comprimé",["pe",0],["pe",0]]],
    "prednisolone": [["VIDAL","https://www.vidal.fr/medicaments/substances/prednisolone-2908.html","Prednisolone (m-sulfobenzoate sel de Na) 20 mg comprimé orodispersible",null,["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63226984/extrait","SOLUPRED 20 mg, comprimé orodispersible",["pe",0],["asdec",1]]],
    "prednisone": [["VIDAL","https://www.vidal.fr/medicaments/substances/prednisone-2913.html","Prednisone 20 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60118715/extrait","CORTANCYL 1 mg, comprimé",["pe",0],["asdec",1]]],
    "pregabaline": [["VIDAL","https://www.vidal.fr/medicaments/substances/pregabaline-22716.html","Prégabaline 75 mg gélule",["pe",0],["asdec",0]]],
    "pristinamycine": [["VIDAL","https://www.vidal.fr/medicaments/substances/pristinamycine-2923.html","Pristinamycine 250 mg comprimé",["pe",0],["ci",0]]],
    "progesterone": [["VIDAL","https://www.vidal.fr/medicaments/substances/progesterone-2929.html","Progestérone 100 mg capsule orale et vaginale",["pe",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60880975/extrait","AMELGEN 400 mg, ovule",null,["asdec",0]]],
    "promestriene": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61564097/extrait","COLPOTROPHINE 1 POUR CENT, crème",null,["ci",0]]],
    "propranolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/propranolol-2940.html","Propranolol chlorhydrate 40 mg comprimé",["pe",0],["asdec",0]]],
    "propylthiouracile": [["VIDAL","https://www.vidal.fr/medicaments/substances/propylthiouracile-5495.html","Propylthiouracile 50 mg comprimé",["pe",0],["pe",0]]],
    "prunier d afrique": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65812177/extrait","TADENAN 50 mg, capsule molle",["na",0],["na",0]]],
    "pyrimethamine": [["VIDAL","https://www.vidal.fr/medicaments/substances/pyrimethamine-2980.html","Pyriméthamine 50 mg comprimé",["ci",2],["pe",0]]],
    "quetiapine": [["VIDAL","https://www.vidal.fr/medicaments/substances/quetiapine-23416.html","Quétiapine (fumarate) 50 mg comprimé à libération prolongée",["pe",0],["pe",0]]],
    "racecadotril": [["VIDAL","https://www.vidal.fr/medicaments/substances/racecadotril-147.html","Racécadotril 100 mg gélule",["pe",0],["pe",0]]],
    "ramipril": [["VIDAL","https://www.vidal.fr/medicaments/substances/ramipril-3014.html","Ramipril 2,5 mg comprimé",["ci",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60161143/extrait","TRIATEC 10 mg, comprimé sécable",["ci",2],["asdec",0]]],
    "ranibizumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/ranibizumab-22876.html","RANIBIZUMAB 10 mg/ml sol inj ser préremplie",["pe",0],["pe",0]]],
    "rasburicase": [["VIDAL","https://www.vidal.fr/medicaments/substances/rasburicase-21877.html","Rasburicase 1,5 mg/ml poudre et solvant pour solution à diluer pour perfusion",["pe",0],["pe",0]]],
    "repaglinide": [["VIDAL","https://www.vidal.fr/medicaments/substances/repaglinide-18716.html","Répaglinide 0,5 mg comprimé",["pe",0],["pe",0]]],
    "replens hydratation vaginale": [["Fabricant","https://www.replens.eu/fr/faq/","REPLENS, hydratation vaginale",["pe",0],["pe",0]]],
    "rifampicine": [["VIDAL","https://www.vidal.fr/medicaments/substances/rifampicine-3060.html","Rifampicine 300 mg gélule",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64085981/extrait","RIFADINE 2 POUR CENT, suspension buvable",["pe",0],["ok",0]]],
    "rilmenidine": [["VIDAL","https://www.vidal.fr/medicaments/substances/rilmenidine-7063.html","Rilménidine (phosphate) 1 mg comprimé",["pe",0],["pe",0]]],
    "risankizumab": [["VIDAL","https://www.vidal.fr/medicaments/substances/risankizumab-26009.html","RISANKIZUMAB 150 mg sol inj ser préremplie",["pe",0],["pe",0]]],
    "risperidone": [["VIDAL","https://www.vidal.fr/medicaments/substances/risperidone-12116.html","Rispéridone 1 mg comprimé",["pe",0],["pe",0]]],
    "rituximab": [["VIDAL","https://www.vidal.fr/medicaments/substances/rituximab-18205.html","RITUXIMAB 100 mg sol diluer p perf",["pe",0],["pe",0]]],
    "rivastigmine": [["VIDAL","https://www.vidal.fr/medicaments/substances/rivastigmine-18201.html","Rivastigmine 9,5 mg/24 h patch transdermique",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63268887/extrait","RIVASTIGMINE ARROW 1,5 mg, gélule",["asdec",1],["asdec",0]]],
    "ropinirole": [["VIDAL","https://www.vidal.fr/medicaments/substances/ropinirole-16959.html","Ropinirole (chlorhydrate) 2 mg comprimé à libération prolongée",["asdec",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69422057/extrait","ADARTREL 0,25 mg, comprimé pelliculé",["asdec",1],["asdec",0]]],
    "roxithromycine": [["VIDAL","https://www.vidal.fr/medicaments/substances/roxithromycine-3083.html","Roxithromycine 150 mg comprimé",["pe",0],["pe",0]]],
    "sacubitril + valsartan": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/entresto-epar-product-information_fr.pdf","ENTRESTO 49 mg/51 mg, comprimé pelliculé",["ci",2],["asdec",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/entresto-epar-product-information_fr.pdf","Entresto 24 mg/26 mg, comprimés pelliculés",["ci",2],["asdec",0]]],
    "salbutamol": [["VIDAL","https://www.vidal.fr/medicaments/substances/salbutamol-3112.html","Salbutamol (sulfate) 100 µg suspension pour inhalation en flacon pressurisé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69077942/extrait","VENTOLINE 0,5 mg/1 ml, solution injectable par voie sous-cutanée en ampoule",["ok",0],null]],
    "salicylate de methyle + huiles essentielles": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62999693/extrait","BAUME AROMA, crème",["ci",2],["asdec",0]]],
    "saxagliptine + metformine": [["RCP","https://www.ema.europa.eu/en/documents/product-information/komboglyze-epar-product-information_en.pdf#page=8","KOMBOGLYZE 2,5 mg/1 000 mg, comprimé",["asdec",0],["asdec",0]]],
    "scopolamine": [["VIDAL","https://www.vidal.fr/medicaments/substances/scopolamine-3966.html","Scopolamine 1 mg/72 h patch transdermique",["pe",0],["pe",0]]],
    "secnidazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/secnidazole-3154.html","Secnidazole 2 g granulés en sachet",["pe",2],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63820798/extrait","SECNOL 2 g, granulés en sachet-dose",["ok",0],["asdec",0]]],
    "sedatif pc": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68829541/extrait","SEDATIF PC, comprimé sublingual",["ok",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61951635/extrait","SEDATIF PC, granules",["ok",0],["ok",0]]],
    "semaglutide": [["VIDAL","https://www.vidal.fr/medicaments/substances/semaglutide-25733.html","SEMAGLUTIDE 1 mg/0,74 ml sol inj stylo prérempli multidose",["ci",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/ozempic-epar-product-information_fr.pdf","OZEMPIC 0,25 mg, solution injectable en stylo prérempli",["asdec",0],["asdec",0]]],
    "septeal": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66795478/extrait","SEPTEAL, solution pour application cutanée",["asdec",0],["asdec",0]]],
    "sertaconazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/sertaconazole-17470.html","Sertaconazole nitrate 300 mg ovule",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66910838/extrait","MONAZOL 2 %, crème",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66726382/extrait","MONAZOL, ovule",["pe",0],["ok",0]]],
    "sertraline": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60155788/extrait","ZOLOFT 25 mg, gélule",["asdec",1],["asdec",1]]],
    "silodosine": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/silodyx-epar-product-information_fr.pdf","SILODYX 4 mg, gélule",["na",0],["na",0]]],
    "simvastatine": [["VIDAL","https://www.vidal.fr/medicaments/substances/simvastatine-3195.html","Simvastatine 20 mg comprimé",["ci",0],["ci",0]]],
    "sitagliptine": [["VIDAL","https://www.vidal.fr/medicaments/substances/sitagliptine-22893.html","Sitagliptine (chlorhydrate) 100 mg comprimé",["pe",0],["pe",0]]],
    "solifenacine": [["VIDAL","https://www.vidal.fr/medicaments/substances/solifenacine-22624.html","Solifénacine succinate 10 mg comprimé",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60608174/extrait","VESICARE 1 mg/ml, suspension buvable",["pe",0],["asdec",0]]],
    "spasmine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66085371/extrait","SPASMINE, comprimé enrobé",["asdec",0],["asdec",0]]],
    "spironolactone": [["VIDAL","https://www.vidal.fr/medicaments/substances/spironolactone-3332.html","Spironolactone 25 mg comprimé",["pe",0],["pe",0]]],
    "sulbutiamine": [["VIDAL","https://www.vidal.fr/medicaments/substances/sulbutiamine-3380.html","Sulbutiamine 200 mg comprimé",["pe",0],["pe",0]]],
    "sulfasalazine": [["VIDAL","https://www.vidal.fr/medicaments/substances/sulfasalazine-3390.html","Sulfasalazine 500 mg comprimé gastrorésistant",["pe",0],["ci",0]]],
    "sumatriptan": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67153334/extrait","IMIGRANE 10 mg/0,1 ml, solution pour pulvérisation nasale",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64676030/extrait","IMIGRANE 50 mg, comprimé pelliculé",["pe",0],null]],
    "tacrolimus": [["VIDAL","https://www.vidal.fr/medicaments/substances/tacrolimus-15314.html","Tacrolimus 1 mg gélule à libération prolongée",["pe",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/advagraf-epar-product-information_fr.pdf","ADVAGRAF 0,5 mg, gélule à libération prolongée",["pe",0],["asdec",0]]],
    "tamsulosine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65869609/extrait","TAMSULOSINE CRISTERS LP 0,4 mg, gélule",["na",0],["na",0]]],
    "teicoplanine": [["VIDAL","https://www.vidal.fr/medicaments/substances/teicoplanine-3439.html","Téicoplanine 200 mg poudre pour solution injectable/pour perfusion ou solution buvable",["pe",0],["pe",0]]],
    "terbinafine": [["VIDAL","https://www.vidal.fr/medicaments/substances/terbinafine-5820.html","Terbinafine (chlorhydrate) 250 mg comprimé",["asdec",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67758027/extrait","LAMISILATE MONODOSE 1 %, solution pour application cutanée",["pe",0],["pe",0]]],
    "teriflunomide": [["VIDAL","https://www.vidal.fr/medicaments/substances/teriflunomide-24077.html","Tériflunomide 14 mg comprimé",["ci",0],["ci",0]]],
    "teriparatide": [["VIDAL","https://www.vidal.fr/medicaments/substances/teriparatide-22585.html","TERIPARATIDE 20 µg/80 µl sol inj stylo prérempli",["ci",0],["ci",0]]],
    "testosterone": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68178899/extrait","ANDROTARDYL 250 mg/1 ml, solution injectable intramusculaire",["asdec",0],["asdec",0]]],
    "tezacaftor + ivacaftor": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/symkevi-epar-product-information_fr.pdf","SYMKEVI 50 mg/75 mg, comprimé pelliculé",["asdec",0],["pe",0]]],
    "theophylline": [["VIDAL","https://www.vidal.fr/medicaments/substances/theophylline-3481.html","Théophylline 200 mg gélule à libération prolongée",["pe",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64447761/extrait","DILATRANE 100 mg, gélule à libération prolongée",["pe",0],["asdec",0]]],
    "thiocolchicoside": [["VIDAL","https://www.vidal.fr/medicaments/substances/thiocolchicoside-3494.html","Thiocolchicoside 4 mg comprimé",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68086109/extrait","Thiocolchicoside",["ci",0],["ci",0]]],
    "timolol": [["VIDAL","https://www.vidal.fr/medicaments/substances/timolol-5738.html","Timolol (maléate) 0,5 % (5 mg/ml) collyre en solution",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63981755/extrait","TIMABAK 0,50 %, collyre en solution",["asdec",1],null]],
    "tinzaparine": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67167017/extrait","INNOHEP 10 000 UI anti-Xa/0,5 ml, solution injectable en seringue préremplie",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62849220/extrait","INNOHEP 2 500 UI anti-Xa/0,25 ml, solution injectable en seringue préremplie",["pe",0],["pe",0]]],
    "tioconazole": [["VIDAL","https://www.vidal.fr/medicaments/substances/tioconazole-3534.html","Tioconazole 1 % (10 mg/g) crème",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69571802/extrait","TROSYD, crème dermatologique",["ok",0],["ok",0]]],
    "tiotropium": [["VIDAL","https://www.vidal.fr/medicaments/substances/tiotropium-22749.html","Tiotropium (bromure) 18 µg poudre pour inhalation en gélule",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62828920/extrait","SPIRIVA RESPIMAT 2,5 microgrammes/dose, solution à inhaler",["asdec",0],["asdec",0]]],
    "tirzepatide": [["VIDAL","https://www.vidal.fr/medicaments/substances/tirzepatide-100454.html","TIRZEPATIDE 10 mg/0,6 ml sol inj stylo prérempli multidose",["ci",0],["pe",0]],["RCP","https://www.ema.europa.eu/fr/documents/product-information/mounjaro-epar-product-information_fr.pdf","MOUNJARO 10 mg/dose KwikPen solution injectable en stylo pré-rempli",["asdec",0],["ok",0]]],
    "tixocortol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65832411/extrait","PIVALONE 1 %, suspension nasale",["pe",1],["pe",1]]],
    "tobramycine": [["VIDAL","https://www.vidal.fr/medicaments/substances/tobramycine-3542.html","Tobramycine 300 mg/5 ml (60 mg/ml) solution pour inhalation par nébuliseur",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67299307/extrait","TOBREX 0,3 %, collyre en solution",["asdec",0],["asdec",0]]],
    "tolcapone": [["VIDAL","https://www.vidal.fr/medicaments/substances/tolcapone-18207.html","Tolcapone 100 mg comprimé",["pe",0],["pe",0]]],
    "topiramate": [["VIDAL","https://www.vidal.fr/medicaments/substances/topiramate-16962.html","Topiramate 100 mg comprimé",["ci",0],["ci",0]]],
    "toxine botulinique de type a": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66330568/extrait","BOTOX 50 UNITÉS ALLERGAN, poudre pour solution injectable",["asdec",1],["asdec",0]]],
    "tramadol": [["VIDAL","https://www.vidal.fr/medicaments/substances/tramadol-15308.html","Tramadol chlorhydrate 150 mg comprimé à libération prolongée 12 H",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62711493/extrait","CONTRAMAL 100 mg/2 ml, solution injectable",["ci",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60477650/extrait","CONTRAMAL 100 mg/ml, solution buvable",["ci",0],null]],
    "tretinoine": [["VIDAL","https://www.vidal.fr/medicaments/substances/tretinoine-3558.html","Isotrétinoïne 10 mg capsule molle",["ci",0],["ci",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67020138/extrait","EFFEDERM 0,05 %, crème",["ci",0],["asdec",0]]],
    "triamterene": [["VIDAL","https://www.vidal.fr/medicaments/substances/triamterene-3565.html","Hydrochlorothiazide 25 mg + triamtérène 50 mg gélule",["pe",0],["ci",0]]],
    "tropatepine": [["VIDAL","https://www.vidal.fr/medicaments/substances/tropatepine-14124.html","Tropatépine chlorhydrate 10 mg comprimé",["pe",0],["pe",0]]],
    "tropicamide": [["VIDAL","https://www.vidal.fr/medicaments/substances/tropicamide-3944.html","Tropicamide 0,5 % (5 mg/ml) collyre en solution",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62915154/extrait","MYDRIATICUM 0,5 POUR CENT, collyre",["pe",0],null]],
    "trospium": [["Notice","https://base-donnees-publique.medicaments.gouv.fr/medicament/67289786/extrait","CERIS 20 mg, comprimé enrobé",["asdec",1],["asdec",0]]],
    "urapidil": [["VIDAL","https://www.vidal.fr/medicaments/substances/urapidil-3614.html","Urapidil 30 mg gélule à libération prolongée",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64008230/extrait","EUPRESSYL 25 mg, solution injectable (I.V.)",["asdec",2],["asdec",0]]],
    "vaccin cholera": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/dukoral-epar-product-information_fr.pdf#page=5","DUKORAL, vaccin du choléra par voie orale",["pe",1],["pe",1]]],
    "vaccin contre la dengue": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/qdenga-epar-product-information_fr.pdf#page=5","QDENGA, vaccin vivant atténué contre la dengue",["ci",0],["ci",0]]],
    "vaccin contre la varicelle": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62521070/extrait","VARILRIX, poudre et solvant pour solution injectable en seringue préremplie. Vaccin varicelleux (vivant)",["ci",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69201849/extrait","VARIVAX, poudre et solvant pour suspension injectable en seringue préremplie. Vaccin varicelleux (vivant)",["ci",0],["asdec",0]]],
    "vaccin contre le zona": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/shingrix-epar-product-information_fr.pdf#page=4","SHINGRIX, vaccin recombinant contre le zona",["asdec",0],null]],
    "vaccin covid 19": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/comirnaty-epar-product-information_fr.pdf","COMIRNATY XFG, vaccin à ARNm",["ok",0],["ok",0]]],
    "vaccin covid 19 comirnaty": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/comirnaty-epar-product-information_fr.pdf","COMIRNATY XFG, vaccin à ARNm",["ok",0],["ok",0]]],
    "vaccin covid 19 spikevax": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/spikevax-epar-product-information_fr.pdf","SPIKEVAX, vaccin à ARNm",["ok",0],["ok",0]]],
    "vaccin diphterie tetanos poliomyelite": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60917345/extrait","REVAXIS, suspension injectable en seringue préremplie. Vaccin diphtérique, tétanique et poliomyélitique (inactivé), adsorbé, à teneur réduite en antigènes",["asdec",0],null]],
    "vaccin dtcap": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62404793/extrait","BOOSTRIXTETRA, suspension injectable en seringue préremplie. Vaccin diphtérique, tétanique, coquelucheux (acellulaire multicomposé) et poliomyélitique (inactivé), (adsorbé, à teneur réduite en antigènes)",["ok",0],null]],
    "vaccin dtcap hib": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69543678/extrait","INFANRIXQUINTA, vaccin pédiatrique",["na",0],["na",0]]],
    "vaccin dtcap hib hb": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/hexyon-epar-product-information_fr.pdf#page=7","HEXYON, vaccin pédiatrique",["na",0],["na",0]]],
    "vaccin encephalite a tiques": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69431992/extrait","ENCEPUR, vaccin contre l’encéphalite à tiques",["pe",1],["pe",1]]],
    "vaccin encephalite japonaise": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/ixiaro-epar-product-information_fr.pdf#page=5","IXIARO, vaccin contre l’encéphalite japonaise",["asdec",0],["asdec",0]]],
    "vaccin fievre jaune": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62102962/extrait","STAMARIL, poudre et solvant pour suspension injectable en seringue préremplie. Vaccin de la fièvre jaune (Vivant)",["asdec",1],["asdec",1]]],
    "vaccin grippe": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63156183/extrait","INFLUVAC, suspension injectable en seringue préremplie. Vaccin grippal inactivé à antigènes de surface",["ok",0],["ok",0]]],
    "vaccin grippe inactive tetravalent": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60716805/extrait","INFLUVAC TETRA, suspension injectable en seringue préremplie. Vaccin grippal inactivé à antigènes de surface",["ok",0],["ok",0]]],
    "vaccin hepatite a": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60386414/extrait","HAVRIX 1440 U/1 mL ADULTES, suspension injectable en seringue préremplie. Vaccin de l'hépatite A (inactivé, adsorbé)",["ok",0],["pe",0]]],
    "vaccin hepatite a et typhoide": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69725264/extrait","TYAVAX, suspension et solution pour suspension injectable en seringue préremplie. Vaccin de l'hépatite A (inactivé, adsorbé) et typhoïdique polyosidique",["pe",0],null]],
    "vaccin hepatite b": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/hbvaxpro-epar-product-information_fr.pdf#page=5","HBVAXPRO, vaccin contre l’hépatite B",["pe",1],["pe",1]]],
    "vaccin hepatites a et b": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/twinrix-adult-epar-product-information_fr.pdf#page=5","TWINRIX ADULTE, vaccin contre les hépatites A et B",["pe",1],["pe",1]]],
    "vaccin leptospirose": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64175998/extrait","SPIROLEPT 200 millions U/ml, suspension injectable en seringue préremplie. Vaccin leptospires inactivé",["asdec",0],["asdec",0]]],
    "vaccin meningocoque acwy": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/menquadfi-epar-product-information_fr.pdf#page=6","MENQUADFI, vaccin méningococcique ACWY",["pe",1],["pe",1]]],
    "vaccin meningocoque c": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69261547/extrait","NEISVAC, suspension injectable",["pe",1],["pe",1]]],
    "vaccin poliomyelite": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/63513354/extrait","IMOVAX POLIO, suspension injectable",["ok",0],["ok",0]]],
    "vaccin rage": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66800338/extrait","RABIPUR, poudre et solvant pour solution injectable en seringue préremplie. Vaccin rabique (inactivé)",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67718545/extrait","VACCIN RABIQUE PASTEUR, poudre et solvant pour suspension injectable. Vaccin rabique, inactivé",["ok",0],null]],
    "vaccin ror": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61896473/extrait","PRIORIX, poudre et solvant pour solution injectable en seringue préremplie. Vaccin rougeoleux, des oreillons et rubéoleux vivant",["ci",0],["pe",1]]],
    "vaccin typhoide": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68790394/extrait","TYPHIM Vi, solution injectable en seringue préremplie. Vaccin typhoïdique polyosidique",null,["ok",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68510344/extrait","VIVOTIF, gélule gastro-résistante",["asdec",1],["asdec",1]]],
    "vaccin vrs": [["Guide","https://www.travail-sante.gouv.fr/IMG/pdf/recommandations_voyageurs_2025_27_juin.pdf#page=131","ABRYSVO, prévention du VRS chez le nourrisson",["ok",2],["na",0]]],
    "valaciclovir": [["VIDAL","https://www.vidal.fr/medicaments/substances/valaciclovir-8161.html","Valaciclovir (chlorhydrate) 500 mg comprimé",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67396382/extrait","ZELITREX 500 mg, comprimé pelliculé",["pe",0],["pe",0]]],
    "valerate d estradiol + dienogest": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67361246/extrait","QLAIRA, comprimé pelliculé",["na",0],["asdec",0]]],
    "valpromide": [["VIDAL","https://www.vidal.fr/medicaments/substances/valpromide-3654.html","Valpromide 300 mg comprimé gastrorésistant",["ci",0],["pe",0]]],
    "valsartan": [["VIDAL","https://www.vidal.fr/medicaments/substances/valsartan-17161.html","Valsartan 160 mg comprimé",["ci",0],["pe",0]]],
    "varenicline": [["VIDAL","https://www.vidal.fr/medicaments/substances/varenicline-22863.html","Varénicline (tartrate) 0,5 mg comprimé",["pe",0],["pe",0]]],
    "varesol": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/60399326/extrait","VARESOL, granules",["ok",0],null]],
    "venlafaxine": [["VIDAL","https://www.vidal.fr/medicaments/substances/venlafaxine-5747.html","Venlafaxine (chlorhydrate) 37,5 mg gélule à libération prolongée",["pe",0],["pe",0]]],
    "veoza 45 mg fezolinetant": [["RCP","https://www.ema.europa.eu/fr/documents/product-information/veoza-epar-product-information_fr.pdf#page=5","VEOZA 45 mg, comprimé pelliculé",["ci",0],["pe",1]]],
    "verapamil": [["VIDAL","https://www.vidal.fr/medicaments/substances/verapamil-6900.html","Vérapamil chlorhydrate 240 mg comprimé à libération prolongée",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/66814925/extrait","ISOPTINE 120 mg, gélule",["pe",0],["ok",0]]],
    "verteporfine": [["VIDAL","https://www.vidal.fr/medicaments/substances/verteporfine-18965.html","Vertéporfine 15 mg poudre pour solution pour perfusion",["pe",0],["pe",0]]],
    "vitamine a": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62869109/extrait","A 313 50 000 U.I., capsule molle",null,["asdec",0]]],
    "vitamine b12 gerda": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61247741/extrait","VITAMINE B12 GERDA 250 microgrammes, comprimé sécable",["ok",0],["ok",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/65647512/extrait","VITAMINE B12 GERDA 1000 µg/4 ml, solution injectable (IM) et buvable",["ok",0],["ok",0]]],
    "vitamine c": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/62708942/extrait","VITAMINE C UPSA 500 mg, comprimé à croquer",["pe",0],["asdec",0]]],
    "vitamine e": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67657448/extrait","TOCO 500 mg, capsule molle",["nd",0],["nd",0]]],
    "vitamines b1 b6": [["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/67202735/extrait","VITAMINE B1 B6 BAYER, comprimé pelliculé",["ci",0],["ci",0]]],
    "vortioxetine": [["VIDAL","https://www.vidal.fr/medicaments/substances/vortioxetine-24205.html","Vortioxétine (bromhydrate) 10 mg comprimé",["pe",0],["pe",0]]],
    "warfarine": [["VIDAL","https://www.vidal.fr/medicaments/substances/warfarine-5865.html","Warfarine sodique 5 mg comprimé",["ci",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/64631925/extrait","COUMADINE 2 mg, comprimé sécable",["ci",1],null]],
    "xylene": [["VIDAL","https://www.vidal.fr/medicaments/substances/xylene-3722.html","Xylène 5 % (50 mg/ml) solution auriculaire en gouttes",["pe",0],["pe",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/69170503/extrait","CERULYSE 5 g/100 g, solution pour instillation auriculaire",["pe",0],["pe",0]]],
    "zolmitriptan": [["VIDAL","https://www.vidal.fr/medicaments/substances/zolmitriptan-18069.html","Zolmitriptan 2,5 mg comprimé orodispersible",["pe",0],null],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/68232350/extrait","ZOMIG 2,5 mg, comprimé pelliculé",null,["asdec",0]]],
    "zopiclone": [["VIDAL","https://www.vidal.fr/medicaments/substances/zopiclone-3744.html","Zopiclone 7,5 mg comprimé",["asdec",0],["asdec",0]],["RCP","https://base-donnees-publique.medicaments.gouv.fr/medicament/61271518/extrait","ZOPICLONE ARROW LAB 3,75 mg, comprimé pelliculé",["asdec",0],["asdec",0]]],
  };

  const etiquettesRcp = {
    ci: "Contre-indiqué",
    asdec: "Déconseillé",
    pe: "Avec précaution",
    apec: "À prendre en compte",
    ok: "Utilisation possible",
    na: "Sans objet",
    nd: "Niveau non précisé dans le RCP",
  };
  function resumeMaternite(valeur, source) {
    if (!valeur) return '<span class="small muted">Niveau à vérifier</span>';
    const [code, reserve] = valeur;
    const label = source === "VIDAL" ? (GA[code] || etiquettesRcp[code]) : etiquettesRcp[code];
    const condition = ["", "selon la situation", "selon le terme", "selon la concentration", "éviter l’application sur les seins"][reserve];
    return `<span class="grav ${code}">${SIGLES_VIDAL[code] ? sigleVidal(code) : ""}${label}</span>${condition ? ` <span class="small">${condition}</span>` : ""}`;
  }
  function repereParPresentation([source, lien, nom, grossesse, lait]) {
    const sourceLabel = { VIDAL: "Consulter le tableau VIDAL", RCP: "Consulter le RCP · § 4.3 et 4.6", Notice: "Consulter la notice", Fabricant: "Consulter les indications du fabricant", Guide: "Consulter les recommandations sanitaires" }[source];
    return `<div class="stack">
      <p class="small"><strong>${esc(nom)}</strong></p>
      <div class="gas">
        <div class="ga"><h3>Grossesse</h3>${resumeMaternite(grossesse, source)}</div>
        <div class="ga"><h3>Allaitement</h3>${resumeMaternite(lait, source)}</div>
      </div>
      <p class="small"><a href="${esc(lien)}" target="_blank" rel="noopener">${sourceLabel}</a></p>
    </div>`;
  }
  function risquesGrossesse(g, id, textes = [], presentations = risquesParPresentation[id]) {
    const v = grossesseVidal[id], periodes = grossesseParTerme[id];
    const rangs = { ok: 0, apec: 1, pe: 2, asdec: 3, ci: 4 };
    const resumeTerme = phases => phases.reduce((max, [code]) => rangs[code] > rangs[max] ? code : max, "ok");
    const paragraphe = texte => texte ? `<p>${fmt(texte)}</p>` : "";
    const bloc = (titre, n, texte, phases = null) => {
      const code = phases ? resumeTerme(phases) : coteGrossesse(n, texte);
      return `<div class="ga"><h3>${titre}</h3>
        ${resumeMaternite(code ? [code, phases ? 2 : 0] : null, "")}
        ${paragraphe(texte)}</div>`;
    };
    const base = `<div class="gas">${bloc("Grossesse", g?.g, g?.gTexte, periodes)}${bloc("Allaitement", g?.a, g?.aTexte)}</div>`;
    const details = v ? `<details class="stack"><summary>Tableau VIDAL par mois</summary>${tableauGrossesseVidal(v)}</details>` : "";
    const references = (presentations || []).map(repereParPresentation).join("");
    const cours = references && (g || textes.length) ? `<details class="stack"><summary>Repères de cours et notes</summary>${g ? base : ""}${textes.length ? dlf(textes, texteRisque) : ""}</details>` : "";
    return `${references || base}
      ${details}
      ${cours || (!references && textes.length ? dlf(textes, texteRisque) : "")}
      <p class="small">${g?.f ? `Fertilité · ${esc(g.f)}<br>` : ""}<a href="https://www.lecrat.fr/" target="_blank" rel="noopener">Consulter le CRAT</a></p>`;
  }
  function listeContreIndications(lignes, individuelles = false) {
    return `<ul>${lignes.map(t => {
      const miseEnForme = texteRisque(t);
      const reserve = /aucune|pas de |sans objet|selon le cours|à vérifier|selon (?:la spécialité|le rcp)|prudence|non recommand|à éviter|^\**voir |^\**vérifier|^\**adapter|^\**orienter/i.test(t);
      return `<li>${individuelles && !reserve && !miseEnForme.startsWith('<span class="sigle-vidal') ? sigleVidal("ci", true) : ""}${miseEnForme}</li>`;
    }).join("")}</ul>`;
  }
  const listeInteractions = (lignes) => `<div class="stack">${lignes.map(([n, avec, quoi]) => `<div class="inter bord-${n}">${grav(n, true)}<p><strong>${esc(avec)}</strong></p><p class="muted">${fmt(quoi)}</p></div>`).join("")}</div>`;
  function risquesMedicament(item, med, fiches) {
    const c = med?.complet;
    const points = fiches.flatMap(data => data.points).filter(([titre]) => /grossesse|allaitement|fertilit[ée]/i.test(titre));
    return `<section class="stack risques-molecule">
      <h3>Grossesse et allaitement</h3>${risquesGrossesse(c?.grossesse, item.drug || item.key, points, risquesParPresentation[item.key])}
      ${c?.ci?.length ? `<h3>Contre-indications</h3>${listeContreIndications(c.ci)}` : ""}
      ${c?.interactions?.length ? `<h3>Interactions</h3>${listeInteractions(c.interactions)}` : ""}
      ${legendeVidal()}</section>`;
  }
  function ficheComplete(id, k) {
    const m = D.DRUGS[id], c = m.complet, g = c.grossesse;
    const secs = [
      ["identite", "Identité", dlf(c.identite)],
      ["mecanisme", "Mécanisme", chaine(c.mecanisme)],
      ["indications", "Indications", ulf(c.indications)],
      ["posologies", "Posologies", dlf(c.posologies) + (c.plafonds.length ? `<h3>Plafonds imposés par une association</h3>${dlf(c.plafonds)}` : "") + `<h3>Mode d'administration</h3>${ulf(c.administration)}`],
      ["ci", "Contre-indications", listeContreIndications(c.ci, true)],
      ["interactions", "Interactions", listeInteractions(c.interactions) + legendeVidal()],
      ["grossesse", "Grossesse et allaitement", risquesGrossesse(g, id)],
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
    const o = D.ORDOS.find(x=>planning.ordosDuJour().includes(x.id))||choisir("ordo",D.ORDOS), c = choisir("cas", casComptoir());
    return { items: [
      { a: "ordo-open", id: o.id, icone: "ordonnances", titre: `Ordonnance : ${o.titre}`, sous: `Niveau ${o.niveau} · ${o.resume}`, fait: planning.ordosDuJour().length?dernier("ordo",o.id)?.day===day():faitAujourdhui("ordo") },
      { a: "cas-open", id: c.id, icone: "cas", titre: `Cas : ${c.titre}`, sous: `Niveau ${c.niveau} · ${c.type}`, fait: faitAujourdhui("cas") }
    ] };
  }

  // La séance est figée au lancement. Les cartes libres ne rouvrent pas le quota du jour.
  function questionActive(id){
    if(store.maitrise[id] || store.susp[id])return false;
    return id.startsWith("pec:") ? pecRecallCatalog().cards.has(id.slice(4)) : cartesActives().some(c=>c.id===id);
  }
  const axesPetit=["contraception-urgence","ophtalmo/otologie","ophtalmo/oeil","sport"];
  function axeCarte(c){
    if(c.id.startsWith("ophtalmo/"))return c.id.includes("/otologie-")?axesPetit[1]:axesPetit[2];
    return c.id.split("/")[0];
  }
  const horsSelection=c=>/animaux-marins|qlaira|trinordiol|oursin|meduse|hors-examen/.test(c.id);
  function rangFiche(c,d){
    const axe=axeCarte(c),i=axesPetit.indexOf(axe);
    const rotation=(i-d%4+4)%4;
    return i<0?8:rotation*2+(/oubli-de-pilule|otite-externe|otite-moyenne|triage-au-comptoir|entorse/.test(c.id)?0:1);
  }
  function fileSeanceDuJour(){
    const d=day(), plan=store.dailyPlan;
    if(plan?.day===d && Array.isArray(plan.file))return plan.file.filter(questionActive);
    const avis=new Map(store.reviews.map(x=>[x.id,x.g]));
    const reprises=new Set(ENTRAINEMENT.reprises(store,DV()).map(x=>x.notion));
    const file=[],themes=new Set(),axes=new Set();
    let douleur=false;
    const entries=[];
    for(const c of cartesActives()){
      const s=store.cards[c.id];
      if(s&&(s.last===d||s.due>d))continue;
      entries.push({id:c.id,kind:c.miniOrdo?"ordo":"carte",topic:c.notion||c.id,
        due:s?.due,hard:avis.get(c.id)<=2||reprises.has(c.notion),pain:estDouleur(c.id)});
    }
    const now=Date.now(),prevues=planning.coursDuJour();
    for(const c of pecRecallCatalog().cards.values()){
      const id="pec:"+c.id,s=store.pecRecall?.[c.id];
      if(horsSelection(c)||store.maitrise[id]||store.susp[id]||s?.due>now)continue;
      entries.push({id,kind:"fiche",topic:c.path.join("|"),axe:axeCarte(c),
        due:s?Math.floor(s.due/PEC_DAY):undefined,hard:s?.grade<=1,rank:rangFiche(c,d),
        prevue:prevues.includes(c.id.split("/")[0]),precise:c.path[1]==="Question de révision"});
    }
    // À échéance comparable, varier les chapitres et faire avancer les notions des ED.
    const rank=x=>x.due===undefined?40+(x.rank||0):Math.max(-90,x.due-d)-(x.hard?12:0);
    entries.sort((a,b)=>rank(a)-rank(b)||Number(b.hard)-Number(a.hard));
    function pick(condition,relax=false){
      const x=entries.find(x=>condition(x)&&!file.includes(x.id)&&(!x.pain||!douleur)
        &&(relax||(!themes.has(x.topic)&&(!x.axe||!axes.has(x.axe)))));
      if(!x)return false;
      file.push(x.id);themes.add(x.topic);if(x.axe)axes.add(x.axe);douleur||=!!x.pain;
      return true;
    }
    // Un rappel oublié ou très en retard passe avant les nouvelles cartes.
    for(let i=0;i<4;i++)if(!pick(x=>x.due!==undefined&&(x.hard||x.due<=d-3)))break;
    for(const kind of ["ordo","carte","programme","carte","fiche","ordo","fiche","carte"]){
      if(file.length>=8)break;
      if(kind==="programme"){
        pick(x=>x.prevue&&x.precise)||pick(x=>x.prevue)||pick(x=>x.kind==="fiche"&&x.rank===8&&x.precise&&d%2===0)||pick(x=>x.kind==="fiche");
      }else pick(x=>x.kind===kind);
    }
    while(file.length<8&&(pick(()=>true)||pick(()=>true,true))){}
    return file;
  }
  function lancerJour(){
    const file=fileSeanceDuJour();
    if(!file.length)return render();
    let r=store.dailyPlan;
    if(r?.day!==day()||!Array.isArray(r.file))r={day:day(),fait:0,round:[],initial:file.length};
    store.dailyPlan={...r,file};
    S.rev={...store.dailyPlan,daily:true,journee:true,montre:false,reponse:""};
    const b=brouillon("rev:jour");
    if(b?.x.day===day()&&b.x.file[0]===file[0])Object.assign(S.rev,{reponse:b.x.reponse,montre:b.x.montre});
    save();render(true);
  }
  function noterRetour(id,oubli){
    const r=S.rev;
    if(!oubli||(r.round||[]).includes(id))return;
    if(r.file.length){
      r.round=[...(r.round||[]),id];
      r.file.splice(Math.min(3,r.file.length),0,id);
    }
  }
  function libelleRetour(r,id){
    return r.file.length>1&&!r.round?.includes(id)?"dans la séance":"demain";
  }
  function entrainementCourt(type,fiche=""){
    let liste=[];
    if(type==="mini"){
      liste=cartesActives().filter(c=>c.miniOrdo).map(c=>c.id);
    }else{
      liste=[...pecRecallCatalog().cards.values()].filter(c=>!horsSelection(c)&&(!fiche||c.id.startsWith(fiche+"/"))&&questionActive("pec:"+c.id)).map(c=>"pec:"+c.id);
    }
    const priorite=id=>{
      const pec=id.startsWith("pec:"), c=pec?pecRecallCatalog().cards.get(id.slice(4)):null;
      const s=pec?store.pecRecall?.[id.slice(4)]:store.cards[id];
      if(!s)return 1+(c?rangFiche(c,day())/20:0);
      return (pec?s.due<=Date.now():s.due<=day())?0:2;
    };
    liste.sort((a,b)=>priorite(a)-priorite(b));
    const file=liste.slice(0,type==="mini"?3:5);
    const b=brouillon("rev:"+(fiche||"Mini-ordonnances"));
    if(b)return A.reprendre({key:b.key});
    if(!file.length)return;
    S.rev={file,libelle:type==="mini"?"Mini-ordonnances":"Apprentissage",fiche,daily:true,montre:false,fait:0,reponse:""};
    render(true);
  }
  function raccourcis(){
    return '<div class="express">'+(cartesActives().some(c=>c.miniOrdo)?'<button data-a="mini">Mini-ordos</button>':'')+
      '<button data-a="mystere">Patient mystère</button></div>';
  }
  function apprendre(f){
    const n=[...pecRecallCatalog().cards.values()].filter(c=>c.id.startsWith(f.id+"/")&&!horsSelection(c)&&questionActive("pec:"+c.id)).length;
    return n?'<button class="chip" data-a="apprendre" data-id="'+esc(f.id)+'">Apprendre · '+Math.min(5,n)+' question'+(n>1?'s':'')+'</button>':"";
  }

  function homeReflex() {
    const r = pool[S.refl], fiche = r && FI[r.fiche];
    return fiche ? `<article class="rflx home-reflex" aria-live="polite"><h1>Réflexe au comptoir</h1>
      <h2 class="rtit">${esc(fiche.nom)}</h2><p>${fmt(r.t)}</p>
      ${fiche.statut ? `<div class="small">Fiche · ${statut(fiche.statut)}</div>` : ""}
      <div class="wrap"><button class="chip" data-a="cls-open" data-id="${r.fiche}">Voir la fiche</button>
      <button class="chip" data-a="refl-autre">Un autre réflexe</button></div></article>` : "";
  }
  function vAccueil() {
    dateAccueil=day();
    const { items } = programme();
    const reprises = reprisesCiblees();
    const count = fileSeanceDuJour().length;
    const enCours=store.dailyPlan?.day===day()&&(store.dailyPlan?.fait>0||!!brouillon("rev:jour"));
    const libelle=count?(enCours?"Reprendre":"Lancer la séance"):"Séance terminée";
    const jour = day();
    const prochaine = examensTries().find(e => Math.floor(Date.parse(e.date) / 86400000) >= jour);
    const jse = joursSansExport();
    const rappelExport = jse >= 7 ? `<button class="bandeau tap" data-a="sv-exporter" style="text-align:left;width:100%">${dernierExport() ? "Dernière sauvegarde exportée il y a " + jse + " jours." : "Aucune sauvegarde exportée pour l'instant."} Touchez ici pour l'exporter dans Fichiers ou iCloud.</button>` : "";
    return `<div class="basmalah" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
    <section class="hero"><div class="grow"><h2>Séance du jour</h2>
      <p>${count?count+" question"+(count>1?"s":"")+(enCours?" restante"+(count>1?"s":""):" à travailler"):"Séance terminée pour aujourd’hui"}</p>
      ${count?'<button class="btn" data-a="seance-du-jour">'+libelle+'</button>':""}
      ${raccourcis()}</div></section>
    <div class="pl-slot">${planning.home()}</div>
    ${reprendreLocal()}${homeReflex()}
    <button class="card tap" data-a="tab" data-t="examens"><span class="tile">${ic("examens")}</span><span class="grow stack"><b>S’entraîner pour une épreuve</b><span class="small">Annales et ED du PH5 · oral de 6e année</span></span>${ic("chevron")}</button>
    ${prochaine ? `${planExamen(prochaine,jour)}<button class="card tap" data-a="exam-calendrier">
      <span class="grow stack"><b>${esc(prochaine.title)}</b><span class="small">${dateExamen(prochaine)}</span></span>${ic("chevron")}</button>` : ""}
    <button class="card tap" data-a="tab" data-t="progres"><span class="grow stack"><b>À revoir</b><span class="small">${reprises.length ? `${reprises.length} notion${reprises.length > 1 ? "s" : ""} à retravailler` : "Tes exercices à reprendre et ta sauvegarde"}</span></span>${ic("chevron")}</button>
    ${rappelExport}
    <section class="stack"><h3>Au programme</h3>
      ${items.map((x) => `<button class="card tap ${x.fait ? "done" : ""}" data-a="${x.a}" data-id="${x.id || ""}"><span class="tile">${ic(x.fait ? "check" : x.icone)}</span><span class="grow"><span class="titre" style="font-weight:600;display:block">${esc(x.titre)}</span><span class="small">${esc(x.fait ? "Fait aujourd'hui" : x.sous)}</span></span>${ic("chevron").replace("<svg", '<svg width="18" height="18" style="color:var(--ink-3)"')}</button>`).join("")}
    </section>
    <p class="bandeau">Outil de formation. Il ne remplace ni le RCP ni la validation pharmaceutique.</p>`;
  }
  /* ---------- Ordonnances ---------- */
  const dossiersCliniques = {
    c43: { cours: "hbp", origine: "Boulin · ED 3 · HBP", ...(ED_LOCAUX.actif ? {ordonnance:"o58", titre:"HBP · Ordonnance et entretien au comptoir"} : {}) },
    c44: { cours: "bipolaire", origine: "Boulin · ED 2 · Troubles bipolaires", ordonnance: ED_LOCAUX.actif ? "o59" : null },
    c45: { cours: "anemies", origine: "Boulin · ED 1 de dispensation · 09/09/2026", ordonnance: "o19", titre: "Anémie · Interpréter le bilan martial" },
    c46: { cours: "mucoviscidose", origine: "Cransac · ED de mucoviscidose · cas 1 · 14/09/2026", ordonnance: "o42" },
    "petit-orthese": { cours: "attelles", origine: "Entraînement · Petit · Attelles et orthèses" },
    "petit-commentaire": { cours: "commentaire", origine: "Entraînement · Petit · Commentaire d’ordonnance", ecrit: true }
  };
  const prioriteCas=id=>["c2","c3","c8","c9","c12","c13","petit-lentilles","petit-sport-retour","petit-ed1-1","petit-ed1-6","petit-ed1-10","petit-ed1-32","petit-ed1-33","petit-ed1-39"].includes(id);
  const casComptoir = () => D.CAS.filter(c => !dossiersCliniques[c.id]);
  const chapitreCas = c => c.chapitre || Object.keys(D.CAS_COURS).find(k => D.CAS_COURS[k].includes(c.id));
  const titreCas = c => dossiersCliniques[c.id]?.titre || c.titre;
  function origineCas(c) {
    if (dossiersCliniques[c.id]) return dossiersCliniques[c.id].origine;
    if (anciensCasPEC.has(c.id)) return "Archives · Entraînement de l’année précédente";
    if (c.numeroED) return D.SRC[c.sources[0]].label + " · Cas " + c.numeroED + " adapté";
    if (c.id.startsWith("chalumeau-")) return "Entraînement · Chalumeau · Ménopause et SGUM";
    const cours = FICHES_COURS.find(f => f.id === chapitreCas(c));
    const chapitre = cours?.title || "Contraception d’urgence";
    return c.id.startsWith("petit-") ? "Entraînement · Petit · " + chapitre
      : "Entraînement Officina · " + chapitre + " · Énoncé original non identifié";
  }

  function origineOrdonnance(o) {
    const seance = ENTRAINEMENT.parOrdo.get(o.id);
    if (seance) return seance.label + (o.id==="o17" ? " · Annale 2024–2025" : "");
    if (!o.problemes.length) return "Entraînement Officina · situation fictive";
    const numero = Number(o.id.slice(1));
    if (o.id === "o19") return dossiersCliniques.c45.origine;
    if (o.id === "o42") return dossiersCliniques.c46.origine;
    if (o.id === "o17") return "Annale 2024–2025 · ED TDAH, Cransac, 05/11/2026";
    if (numero <= 2) return "Entraînement Officina · Énoncé original non identifié";
    if (numero === 3) return D.SRC.coursAge.label;
    if (numero <= 8) return D.SRC.coursPed.label;
    if (numero <= 12) return "Entraînement Officina · Adapté des cours" + (numero === 12 ? " · Correction revue avec l’ED d’infections ostéoarticulaires" : "");
    const documents = {
      o13:"edBoulin1", o14:"edBoulin2", o15:"edFagnoni", o16:"edFagnoni", o18:"edOsteo",
      o44:"edIoa", o48:"edAge", o49:"edAge", o50:"edOsteo", o51:"support7c",
      o52:"supportEd126", o53:"supportEd126", o54:"supportEd226", o55:"supportPsyScan"
    };
    if (documents[o.id]) return D.SRC[documents[o.id]].label;
    if (numero >= 29 && numero <= 35) return D.SRC.edFreppel.label;
    for (const groupes of Object.values(ENTRAINEMENT.groupes)) {
      const groupe = groupes.find(([, ids]) => ids.includes(o.id));
      if (groupe) return groupe[0];
    }
    const source = numero <= 39 ? "edAvc" : numero <= 41 ? "edGoutte" : numero === 43 ? "edMuco"
      : numero >= 45 && numero <= 47 ? "edGyneco" : null;
    return "Fusion cas cliniques · " + (source ? D.SRC[source].label : o.resume.split(",")[0]);
  }

  function listeClinique() {
    const groupes = [false, true].map(ecrit => {
      const lignes = D.CAS.filter(c => dossiersCliniques[c.id] && Boolean(dossiersCliniques[c.id].ecrit) === ecrit);
      return `<section class="stack"><h2>${ecrit ? "Commentaire d’ordonnance" : "Dispensation sur ordonnance"}</h2>
      ${lignes.map(c => {
        const dossier = dossiersCliniques[c.id];
        const essais = store.attempts.filter(x => x.kind === "cas" && x.id === c.id && x.max > 0).slice(-2).reverse()
          .map(x => ({jour:x.day, note:20*x.score/x.max}));
        return `<button class="card tap" data-a="${dossier.ordonnance ? "ordo-open" : "cas-open"}" data-id="${dossier.ordonnance || c.id}">
          <span class="grow stack"><strong>${esc(titreCas(c))}</strong><span class="small">${esc(dossier.origine)}</span>
          ${dossier.ordonnance ? `<span class="small">Dossier patient · Ordonnance ${dossier.ordonnance.slice(1)}</span>` : ""}</span>${resultatsRecents(essais)}</button>`;
      }).join("")}</section>`;
    });
    return `<header><h1>Cas cliniques</h1></header>${basculeOrdo()}${groupes.join("")}`;
  }
  function complementPatient(o) {
    const c = D.CAS.find(c => dossiersCliniques[c.id]?.ordonnance === o.id);
    if (!c) return "";
    if (o.id==="o58" || o.id==="o59") return S.ordo?.aveugle ? "" :
      `<button class="btn ghost block" data-a="cas-open" data-id="${c.id}" data-retour="dossier">Travailler aussi l’entretien au comptoir</button>`;
    const bilan = o.id === "o19" ? `<h3>Bilan biologique</h3>
      <p>Hb de 10,5 à 10,6 g/dL · VGM de 102,7 à 95,6 fL</p>
      <p>Ferritine 91 µg/L · Saturation de la transferrine 15 % · Fer sérique 10,3 µmol/L</p>
      <p>Créatinine 70 µmol/L · Vitamine B12 353 pg/mL · Folates 19,6 ng/mL</p>`
      : "<p>La patiente souhaite organiser les traitements du petit-déjeuner et les inhalations.</p>";
    return `<section class="card stack">${bilan}<button class="btn ghost block" data-a="cas-open" data-id="${c.id}" data-retour="dossier">${o.id === "o19" ? "Interpréter le bilan" : "Travailler le plan de prise"}</button></section>`;
  }
  function vOrdoListe() {
    if (S.ordoVue === "clinique") return listeClinique();
    const nivs = [...new Set(D.ORDOS.map((o) => o.niveau))].sort();
    const doms0 = [...new Set(D.ORDOS.flatMap((o) => o.domaines))];
    if (S.ordoVue === "doses") return vDoses();
    if (EXO[S.ordoVue] && S.ordoVue !== "doses") return vCrListe();
    return `<header><h1>Ordonnances</h1><p class="muted">Analysez, signalez, puis comparez avec la correction.</p></header>${basculeOrdo()}
    ${ED_LOCAUX.actif ? "" : `<section class="card stack">
      <label for="ed-local"><strong>Importer les ED PH5</strong></label>
      <p class="small">Choisis Officina_ED_PH5.json pour ajouter les 13 ordonnances sur cet appareil. Ta progression est conservée.</p>
      <input type="file" id="ed-local" accept=".json,application/json" style="width:100%;min-width:0">
      <p class="small" role="status" id="ed-etat"></p></section>`}
    <button class="btn primary block" data-a="tirage-ordo">Tirage examen · sans indice</button>
    <div class="wrap"><button class="chip" data-a="filtre" data-n="0" aria-pressed="${!S.filtre.niveau}">Tous les niveaux</button>${nivs.map((n) => `<button class="chip" data-a="filtre" data-n="${n}" aria-pressed="${S.filtre.niveau === n}">Niveau ${n}</button>`).join("")}</div>
    <div class="wrap"><button class="chip" data-a="dom" data-n="" aria-pressed="${!S.filtre.dom}">Tous les domaines</button>${doms0.map((t) => `<button class="chip" data-a="dom" data-n="${t}" aria-pressed="${S.filtre.dom === t}">${esc(D.DOMAINES[t].label)}</button>`).join("")}</div>
    <select data-i="ordo-ed" aria-label="Choisir un ED" style="width:100%;min-width:0;max-width:100%">
      <option value="">Toutes les ordonnances</option>
      ${["Dispensation","Commentaire"].map(ue=>{
        const groupe=ENTRAINEMENT.seances.filter(s=>s.ue===ue);
        return `<optgroup label="${ue} · ${groupe.length} ED">${groupe.map(s=>`<option value="${s.ids[0]}" ${S.filtre.ed===s.ids[0]?"selected":""}>${esc(s.prof+" · ED "+s.num+" · "+s.theme)}</option>`).join("")}</optgroup>`;
      }).join("")}
    </select>
    <input type="search" data-i="ordo-q" aria-label="Rechercher une ordonnance" placeholder="ED, enseignant, médicament, thème…" value="${esc(S.filtre.ordoQ || "")}">
    <div id="ordo-results" class="stack">${resultatsOrdos()}</div>`;
  }
  function resultatsOrdos() {
    const requete = normaliserRecherche(S.filtre.ordoQ || "").replace(/\bed\s*(?:n\s*)?0*(\d+)\b/g,"ed$1");
    const mots = motsRecherche(requete);
    const selection = ENTRAINEMENT.parOrdo.get(S.filtre.ed);
    const liste = D.ORDOS.filter(o => {
      if ((S.filtre.niveau && o.niveau !== S.filtre.niveau) || (S.filtre.dom && !o.domaines.includes(S.filtre.dom))) return false;
      const seance = ENTRAINEMENT.parOrdo.get(o.id);
      if (selection && selection!==seance) return false;
      const texte = normaliserRecherche([o.id,o.titre,o.resume,origineOrdonnance(o),seance?"ed"+seance.num:"",
        seance?.prof==="Cransac"?"Cranzac":"", seance?.prof==="Méloux"?"Melou":"",
        ...o.domaines.map(d=>D.DOMAINES[d].label), ...o.lignes.map(l=>l.libelle)].join(" "));
      return mots.every(m=>/^ed\d+$/.test(m) ? "ed"+seance?.num===m : texte.includes(m));
    });
    return `<p class="small">${liste.length} ordonnance${liste.length > 1 ? "s" : ""}</p>
    <section class="stack">${liste.length ? "" : `<p class="muted">Aucune ordonnance trouvée. Modifie la recherche ou les filtres.</p>`}${liste.map((o) => { const a = dernier("ordo", o.id); return `<button class="card tap" data-a="ordo-open" data-id="${o.id}"><span class="tile">${ic("ordonnances")}</span><span class="grow stack" style="gap:4px"><span style="font-weight:600">${esc(o.titre)}</span><span class="small">${esc(origineOrdonnance(o))}</span><span class="small">${esc(o.resume)}</span><span class="wrap">${niv(o.niveau)}${doms(o.domaines)}${a ? `<span class="chip">Dernier essai ${Math.round(a.score / a.max * 100)} %</span>` : ""}</span></span></button>`; }).join("")}</section>
    `;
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
  // [DCI, spécialité (ou exemple), classe, réflexe général, type facultatif].
  const IDENTITES_LIGNES_CORRIGE = [
    ["Clarithromycine", "ex. Zeclar", "Macrolides", "Vérifier CYP3A4, interactions et risque de QT."],
    ["Paracétamol", "ex. Doliprane", "Antalgique et antipyrétique", "Additionner toutes les prises et spécialités sur 24 h, selon le poids."],
    ["Simvastatine", "ex. Zocor", "Statines", "Repérer les inhibiteurs puissants du CYP3A4, dont la clarithromycine."],
    ["Apixaban", "ex. Eliquis", "Anticoagulants oraux directs (AOD)", "Vérifier indication, clairance, critères de dose et saignements."],
    ["Bisoprolol", "ex. Cardensiel", "Bêtabloquants", "Contrôler pouls, tension et cumul de bradycardisants."],
    ["Ramipril", "ex. Triatec", "Inhibiteurs de l'enzyme de conversion (IEC)", "Contrôler tension, créatinine, potassium et associations."],
    ["Furosémide", "ex. Lasilix", "Diurétiques de l'anse", "Contrôler poids, hydratation, tension et ionogramme."],
    ["Spironolactone", "ex. Aldactone", "Antagonistes des récepteurs minéralocorticoïdes", "Kaliémie et rein, surtout avec IEC/ARA II ou sels de potassium."],
    ["Chlorure de potassium", "ex. Kaleorid LP", "Sels de potassium", "Vérifier kaliémie et autres médicaments hyperkaliémiants."],
    ["Ibuprofène", "ex. Advil", "Anti-inflammatoires non stéroïdiens (AINS)", "Vérifier rein, grossesse, risque digestif et anticoagulants."],
    ["Oméprazole", "ex. Mopral", "Inhibiteurs de la pompe à protons (IPP)", "Vérifier indication, durée et association au clopidogrel."],
    ["Metformine + sitagliptine", "ex. Janumet", "Biguanide + inhibiteur de la DPP-4", "Décomposer le comprimé et vérifier la fonction rénale."],
    ["Hydrochlorothiazide", "ex. Esidrex", "Diurétiques thiazidiques et apparentés", "Vérifier tension, Na/K, créatinine et calcémie si supplémentation."],
    ["Périndopril + amlodipine", "ex. Coveram", "IEC + inhibiteur calcique dihydropyridine", "Identifier les deux DCI et les doublons potentiels."],
    ["Métoprolol", "ex. Lopressor", "Bêtabloquants", "Vérifier pouls, formulation et inhibiteurs du CYP2D6."],
    ["Fluoxétine", "ex. Prozac", "Inhibiteurs sélectifs de la recapture de la sérotonine (ISRS)", "Rechercher saignement sous anticoagulant et interactions CYP2D6."],
    ["Daridorexant", "ex. Quviviq", "Antagonistes des récepteurs de l’orexine", "Vérifier inhibiteurs du CYP3A4, somnolence et co-sédatifs."],
    ["Solifénacine", "ex. Vesicare", "Antimuscariniques urinaires", "Rechercher rétention, constipation, angle fermé et cumul anticholinergique."],
    ["Tixocortol", "ex. Pivalone", "Corticoïdes par voie nasale", "Vérifier voie nasale, indication et technique de pulvérisation."],
    ["Hélicidine", "Hélicidine", "Antitussif non opioïde", "Vérifier âge, type de toux et durée de traitement."],
    ["Amoxicilline", "ex. Clamoxyl", "Pénicillines", "En pédiatrie, convertir correctement mg/kg, mL et nombre de prises."],
    ["Racécadotril", "ex. Tiorfan", "Inhibiteurs de l'enképhalinase", "Vérifier poids, sachet et réhydratation."],
    ["Roxithromycine", "ex. Rulid", "Macrolides", "Vérifier poids/dose, traitement associé et risque de QT."],
    ["Oxomémazine", "ex. Toplexil", "Antihistaminiques H1", "Repérer sédation, âge et association à un fluidifiant."],
    ["Acétylcystéine", "ex. Mucomyst", "Mucolytiques et mucomodificateurs", "Vérifier indication respiratoire, âge et association à un antitussif."],
    ["Allium cepa", "", "Produits homéopathiques", "Relire dilution et modalités, puis vérifier les signes d’orientation."],
    ["Cefpodoxime", "ex. Orelox enfants", "Céphalosporines", "Vérifier poids, dose par prise, concentration et durée."],
    ["Chlorure de sodium à 0,9 %", "", "Solutions salines de lavage et chlorure de sodium", "Montrer le lavage nasal et vérifier le type d’unidose."],
    ["Alendronate", "ex. Fosamax", "Bisphosphonates", "Vérifier jour de prise, eau plate, posture et calcium à distance."],
    ["Calcium + cholécalciférol", "ex. Cacit Vitamine D3", "Sels de calcium, seuls ou associés à la vitamine D", "Compter les apports et éloigner bisphosphonate ou lévothyroxine."],
    ["Lévothyroxine", "ex. Lévothyrox", "Hormones thyroïdiennes", "Vérifier µg, formulation et écart avec fer/calcium."],
    ["Acide acétylsalicylique", "ex. Kardégic", "Salicylé (antiagrégant plaquettaire ou antalgique selon l’indication)", "Identifier indication et dose, puis rechercher cumul hémorragique."],
    ["Clopidogrel", "ex. Plavix", "Antiagrégants anti-P2Y12", "Éviter l’oubli du CYP2C19 → vérifier oméprazole ou ésoméprazole."],
    ["Atorvastatine", "ex. Tahor", "Statines", "Vérifier cible lipidique et interactions CYP3A4."],
    ["Nicotine", "ex. Nicotinell", "Substituts nicotiniques", "Repérer manque ou surdosage et vérifier le geste du patch."],
    ["Chlorhexidine", "ex. Paroex", "Antiseptiques locaux", "Vérifier la formulation buccale, la durée et les consignes de rinçage."],
    ["Acide folique", "ex. Spéciafoldine", "Vitamines B9 et B12", "Distinguer prévention, carence et supplémentation avec méthotrexate."],
    ["Rifampicine", "ex. Rifadine", "Rifamycines", "Repérer induction CYP/P-gp et interactions, notamment anticoagulants."],
    ["Lévofloxacine", "ex. Tavanic", "Fluoroquinolones", "Vérifier clairance, QT, cations et risque tendineux."],
    ["Prednisolone", "ex. Solupred", "Glucocorticoïdes", "Contrôler indication, durée et cumul avec AINS ou fluoroquinolone."],
    ["Sulfaméthoxazole + triméthoprime", "ex. Bactrim Forte", "Antibiotiques antifolates (sulfamide + triméthoprime)", "Vérifier rein, kaliémie et présence de méthotrexate."],
    ["Valaciclovir", "ex. Zelitrex", "Antiviraux anti-herpès (analogues nucléosidiques)", "Revoir indication, délai, schéma et adaptation rénale."],
    ["Éplérénone", "ex. Inspra", "Antagonistes des récepteurs minéralocorticoïdes", "Contrôler rein, kaliémie et interactions CYP3A4."],
    ["Acide acétylsalicylique", "Aspégic", "Salicylé (antiagrégant plaquettaire ou antalgique selon l’indication)", "Identifier indication et dose, puis rechercher cumul hémorragique."],
    ["Ézétimibe + atorvastatine", "liptruzet", "Inhibiteur de l’absorption du cholestérol + statine", "Recalculer chacun des deux principes actifs et le nombre de prises."],
    ["Amitriptyline", "Laroxyl", "Antidépresseurs tricycliques (imipraminiques)", "Vérifier sédation, hypotension, QT et cumul anticholinergique."],
    ["Tinzaparine", "ex. Innohep", "Héparines", "Distinguer dose curative et préventive, vérifier poids et saignement."],
    ["Amiodarone", "ex. Cordarone", "Antiarythmiques de classe III", "Rechercher bradycardisants, QT et suivi thyroïdien."],
    ["Tramadol", "ex. Topalgic", "Opioïdes faibles (palier 2)", "Recalculer le total, vérifier ordonnance sécurisée et co-sédatifs."],
    ["Filgrastim", "Nivestim", "Facteurs de croissance granulocytaires (G-CSF)", "Vérifier unité, calendrier de la chimiothérapie et surveillance prescrite."],
    ["Irbésartan", "ex. Aprovel", "Antagonistes des récepteurs de l'angiotensine II (sartans)", "Vérifier tension, créatinine et kaliémie."],
    ["Ésoméprazole", "ex. Inexium", "Inhibiteurs de la pompe à protons (IPP)", "Revoir indication durable et interaction avec le clopidogrel."],
    ["Bicarbonate de sodium", "", "Alcalinisant", "Vérifier voie, formulation et apport sodé."],
    ["Alpha-tocophérol", "Toco", "Vitamines, minéraux et produits d’appoint", "Vérifier indication, durée et cumul des suppléments."],
    ["Acide acétylsalicylique", "Kardégic", "Salicylé (antiagrégant plaquettaire ou antalgique selon l’indication)", "Identifier indication et dose, puis rechercher cumul hémorragique."],
    ["Cyanocobalamine", "Vitamine B12 Gerda", "Vitamines B9 et B12", "Vérifier µg, forme injectable ou orale et cause de la carence."],
    ["Insuline lispro", "Humalog", "Insuline rapide", "Insuline rapide → vérifier unités, repas et matériel d’autosurveillance."],
    ["Insuline glargine", "Lantus", "Insuline basale", "Insuline basale → vérifier concentration du stylo, unités et suivi."],
    ["Loratadine", "ex. Clarityne", "Antihistaminiques H1", "Vérifier indication, durée et autres antihistaminiques."],
    ["Pancréatine", "Créon", "Enzymes pancréatiques de substitution", "Compter les unités de lipase par repas, avec la bonne présentation."],
    ["Metformine", "ex. Glucophage", "Biguanides", "Reconstituer la dose totale et vérifier la fonction rénale."],
    ["Sitagliptine", "ex. Januvia", "Inhibiteurs de la DPP-4 (gliptines)", "Vérifier le dosage selon la clairance et le cumul d’antidiabétiques."],
    ["Répaglinide", "ex. Novonorm", "Glinide hypoglycémiant", "Prendre en compte les repas sautés et le risque d’hypoglycémie."],
    ["Pravastatine", "ex. Elisor", "Statines", "Confirmer dosage et cible, rechercher douleurs musculaires."],
    ["Nébivolol", "ex. Nébilox", "Bêtabloquants", "Contrôler pouls, tension et signes d’hypoglycémie moins visibles."],
    ["Périndopril", "ex. Coversyl", "Inhibiteurs de l'enzyme de conversion (IEC)", "Vérifier tension, rein, kaliémie et absence de sacubitril/valsartan."],
    ["Fumarate ferreux", "ex. Fumafer", "Fer oral", "Recalculer le fer élémentaire et espacer les interactions d’absorption."],
    ["Dapagliflozine", "ex. Forxiga", "Inhibiteurs du SGLT2 (gliflozines)", "Vérifier indication, fonction rénale et plan en cas de maladie aiguë."],
    ["Sacubitril + valsartan", "ex. Entresto", "Inhibiteurs de la néprilysine associés à un sartan (ARNI)", "Rechercher tout IEC et vérifier le délai avant le relais."],
    ["Fidaxomicine", "Dificlir", "Antibiotiques contre Clostridioides difficile — fidaxomicine", "Confirmer les prises et la durée du schéma anti-C. difficile."],
    ["Méthylphénidate", "Ritaline LP", "Psychostimulants (TDAH)", "Vérifier formulation LP, horaire, surveillance et règles de prescription."],
    ["Mélatonine", "Slenyto", "Mélatonine et régulation du rythme veille-sommeil", "Identifier la formulation LP ou magistrale et vérifier le rythme de prise."],
    ["Oxymétazoline", "aturgyl", "Vasoconstricteurs décongestionnants nasaux", "Vérifier âge, durée, terrain vasculaire et autres vasoconstricteurs."],
    ["Cefpodoxime", "Orelox", "Céphalosporines", "Vérifier poids, dose par prise, concentration et durée."],
    ["Diflucortolone", "Nérisone", "Dermocorticoïdes", "Vérifier la zone, la quantité appliquée et la durée."],
    ["Alendronate + cholécalciférol", "Fosavance", "Bisphosphonate + vitamine D", "Vérifier jour de prise, eau plate, posture et calcium à distance."],
    ["Macrogol", "Forlax", "Laxatifs osmotiques", "Vérifier forme, hydratation et signes d’occlusion."],
    ["Dexchlorphéniramine", "Polaramine", "Antihistaminiques H1", "Repérer sédation et charge anticholinergique."],
    ["", "", "Émollient", "Vérifier zone et mode d’application.", "produit"],
    ["Nébivolol", "Témérit", "Bêtabloquants", "Contrôler pouls, tension et signes d’hypoglycémie moins visibles."],
    ["Amlodipine", "ex. Amlor", "Inhibiteurs calciques dihydropyridines", "Contrôler tension et œdèmes, repérer un doublon en association fixe."],
    ["Répaglinide", "Novonorm", "Glinide hypoglycémiant", "Prendre en compte les repas sautés et le risque d’hypoglycémie."],
    ["Alprazolam", "Xanax", "Benzodiazépines et apparentés", "Rechercher autres sédatifs, chutes et durée de la prise."],
    ["Tramadol", "Topalgic", "Opioïdes faibles (palier 2)", "Recalculer le total, vérifier ordonnance sécurisée et co-sédatifs."],
    ["Dompéridone", "Motilium", "Antiémétiques antidopaminergiques", "Contrôler âge, poids, durée et risque de QT."],
    ["Paracétamol", "Doliprane", "Antalgique et antipyrétique", "Additionner toutes les prises et spécialités sur 24 h, selon le poids."],
    ["Prednisolone", "Solupred", "Glucocorticoïdes", "Contrôler indication, durée et cumul avec AINS ou fluoroquinolone."],
    ["Ofloxacine", "Oflocet", "Fluoroquinolones", "Distinguer voie auriculaire et orale, vérifier le schéma indiqué."],
    ["Moclobémide", "moclamine", "Inhibiteurs de la monoamine oxydase (IMAO)", "IMAO-A → rechercher triptans et autres médicaments sérotoninergiques."],
    ["Médrogestone", "colprone", "Progestérone et progestatifs en gynécologie", "Vérifier méningiome, durée d’exposition et conditions de délivrance."],
    ["Zolmitriptan", "ex. Zomigoro", "Triptans", "Contrôler terrain vasculaire, répétition et présence d’un IMAO-A."],
    ["Gliclazide", "Diamicron", "Sulfamide hypoglycémiant", "Repérer hypoglycémie, forme à libération modifiée et consigne d’arrêt."],
    ["Sémaglutide", "Ozempic", "Agonistes du récepteur du GLP-1", "Vérifier indication, stylo, jour de prise et traitement hypoglycémiant associé."],
    ["Fluvastatine", "ex. Lescol", "Statines", "Vérifier formulation, cible et suivi de la tolérance musculaire."],
    ["Acide acétylsalicylique", "Résitune", "Salicylé (antiagrégant plaquettaire ou antalgique selon l’indication)", "Identifier indication et dose, puis rechercher cumul hémorragique."],
    ["Tramadol", "Contramal", "Opioïdes faibles (palier 2)", "Recalculer le total, vérifier ordonnance sécurisée et co-sédatifs."],
    ["Lévodopa + bensérazide", "Modopar", "Précurseur dopaminergique + inhibiteur de la dopa-décarboxylase", "Vérifier forme, horaires et antagonistes dopaminergiques."],
    ["Tolcapone", "tasmar", "Inhibiteurs de la COMT", "Inhibiteur de la COMT → confirmer le suivi hépatique."],
    ["Olanzapine", "Zyprexa", "Antipsychotiques de 2e génération (atypiques)", "Revoir Parkinson, sédation et risque métabolique."],
    ["Cefpodoxime", "Orelox enfants", "Céphalosporines", "Vérifier poids, dose par prise, concentration et durée."],
    ["Apomorphine", "Apokinon", "Agonistes dopaminergiques", "Contrôler stylo, dose, hypotension et protocoles de secours."],
    ["Ropinirole", "Requip LP", "Agonistes dopaminergiques", "Vérifier forme LP, somnolence et troubles du contrôle des impulsions."],
    ["Lévodopa + carbidopa", "Sinemet", "Précurseur dopaminergique + inhibiteur de la dopa-décarboxylase", "Vérifier les deux dosages, la forme LP et le plan de prise."],
    ["Lévodopa + carbidopa", "Sinemet LP", "Précurseur dopaminergique + inhibiteur de la dopa-décarboxylase", "Vérifier les deux dosages, la forme LP et le plan de prise."],
    ["Amantadine", "", "Antiparkinsoniens — amantadine", "Vérifier fonction rénale, confusion et risque de chute."],
    ["Mélatonine", "Préparation magistrale", "Mélatonine et régulation du rythme veille-sommeil", "Identifier la formulation LP ou magistrale et vérifier le rythme de prise."],
    ["Paroxétine", "ex. Deroxat", "Inhibiteurs sélectifs de la recapture de la sérotonine (ISRS)", "Rechercher charge anticholinergique et interactions CYP2D6."],
    ["Macrogol", "ex. Forlax", "Laxatifs osmotiques", "Vérifier forme, hydratation et signes d’occlusion."],
    ["", "Alvityl magnésium vitamine B6", "Complément alimentaire", "Vérifier les compléments associés et l’indication de la prise.", "produit"],
    ["", "Ristabil antifatigue", "Complément alimentaire", "Vérifier durée, cumul des compléments et origine de la fatigue.", "produit"],
    ["Lévothyroxine", "Lévothyrox", "Hormones thyroïdiennes", "Vérifier µg, formulation et écart avec fer/calcium."],
    ["Carbimazole", "Néo-Mercazole", "Antithyroïdiens de synthèse", "Fièvre ou angine → avis urgent et NFS. Vérifier grossesse ou projet."],
    ["Propranolol", "ex. Avlocardyl", "Bêtabloquants", "Bêtabloquant non sélectif → vérifier pouls et terrain bronchique."],
    ["Solifénacine", "Vesicare", "Antimuscariniques urinaires", "Rechercher rétention, constipation, angle fermé et cumul anticholinergique."],
    ["Tériflunomide", "Aubagio", "Inhibiteurs de la DHODH", "Vérifier contraception, suivi hépatique et conditions de prescription."],
    ["Propranolol", "Propranolol Teva", "Bêtabloquants", "Bêtabloquant non sélectif → vérifier pouls et terrain bronchique."],
    ["Éthinylestradiol + lévonorgestrel", "Trinordiol", "Estroprogestatifs (contraception)", "Vérifier le produit exact, les oublis, le risque vasculaire et les inducteurs."],
    ["Mésalazine", "Pentasa", "Aminosalicylés (5-ASA)", "Contrôler voie, forme et suivi rénal."],
    ["Prednisone", "Cortancyl", "Glucocorticoïdes", "Vérifier prise, durée, plan de décroissance et prévention selon terrain."],
    ["Cholécalciférol", "Uvédose", "Vitamine D", "Contrôler les UI par ampoule et l’intervalle entre prises."],
    ["Propranolol", "Propranolol Biogaran", "Bêtabloquants", "Bêtabloquant non sélectif → vérifier pouls et terrain bronchique."],
    ["Éthinylestradiol + lévonorgestrel", "Minidril", "Estroprogestatifs (contraception)", "Vérifier le produit exact, les oublis, le risque vasculaire et les inducteurs."],
    ["Insuline glargine", "Abasaglar KwikPen", "Insuline basale", "Insuline basale → vérifier concentration du stylo, unités et suivi."],
    ["Insuline asparte", "NovoRapid FlexPen", "Insuline rapide", "Insuline rapide → vérification du stylo, des unités et du lien au repas."],
    ["", "NovoFine", "Dispositif médical", "Vérifier compatibilité avec le stylo et quantité.", "materiel"],
    ["", "FreeStyle Libre 2", "Dispositif médical", "Vérifier lecteur/application et matériel de contrôle de secours.", "materiel"],
    ["", "", "Dispositif médical", "Vérifier le lecteur compatible et le stock de secours.", "materiel"],
    ["", "", "Dispositif médical", "Vérifier la compatibilité avec l’autopiqueur.", "materiel"],
    ["Lacosamide", "Vimpat", "Antiépileptiques bloqueurs des canaux sodiques", "Revoir dose, rein, vertiges et troubles de conduction."],
    ["Clobazam", "Urbanyl", "Benzodiazépines et apparentés", "Vérifier cumul sédatif, rythme et durée autorisée."],
    ["Lamotrigine", "Lamictal", "Antiépileptiques bloqueurs des canaux sodiques", "Vérifier titration, interruptions, valproate et estroprogestatifs."],
    ["Carbonate de lithium", "Téralithe LP", "Sels de lithium", "Vérifier formulation, heure de prélèvement, rein et interactions."],
    ["Venlafaxine", "Effexor LP", "Inhibiteurs de la recapture de la sérotonine et de la noradrénaline (IRSNA)", "Vérifier forme LP, terrain bipolaire et stratégie de relais."],
    ["Zolmitriptan", "Zomig", "Triptans", "Contrôler terrain vasculaire, répétition et présence d’un IMAO-A."],
    ["Capécitabine", "Capécitabine Biogaran", "Fluoropyrimidines", "Contrôler DPD, dose par prise, cycle et nombre de comprimés."],
    ["Capécitabine", "Capécitabine Accord", "Fluoropyrimidines", "Contrôler DPD, dose par prise, cycle et nombre de comprimés."],
    ["Fludrocortisone", "ex. Fludrocortisone Acetlab", "Minéralocorticoïdes", "Relier la dose à l’indication, à la tension et à la kaliémie."],
    ["Flécaïnide", "ex. Flécaïne LP", "Antiarythmiques de classe Ic", "Contrôler formulation LP, fonction rénale et ECG."],
    ["Lansoprazole", "ex. Lanzor", "Inhibiteurs de la pompe à protons (IPP)", "Vérifier indication, durée et forme prescrite."],
    ["Warfarine", "ex. Coumadine", "Antivitamines K (AVK)", "Contrôler cible et dernier INR, prises réelles et interactions."],
    ["Alfuzosine", "ex. Xatral LP", "Alpha-1 bloquants urologiques", "Rechercher hypotension et chutes, surtout avec les antihypertenseurs."],
    ["Oxazépam", "Séresta", "Benzodiazépines et apparentés", "Rechercher sédatifs associés et durée du traitement."],
    ["Pantoprazole", "ex. Eupantol", "Inhibiteurs de la pompe à protons (IPP)", "Vérifier forme orale ou injectable et indication."],
    ["Lidocaïne + prilocaïne", "ex. Emla", "Anesthésiques locaux de type amide", "Vérifier site, quantité, surface et temps de pose."],
    ["Allopurinol", "ex. Zyloric", "Inhibiteurs de la xanthine oxydase", "Contrôler clairance, uricémie, titration et risque cutané."],
    ["Sulfaméthoxazole + triméthoprime", "Bactrim Forte", "Antibiotiques antifolates (sulfamide + triméthoprime)", "Vérifier rein, kaliémie et présence de méthotrexate."],
    ["Thiamine + pyridoxine", "", "Vitamines, minéraux et produits d’appoint", "Revoir l’indication et le cumul de suppléments."],
    ["Néfopam", "ex. Acupan", "Antalgiques centraux non opioïdes", "Identifier la voie prescrite, surtout si ampoule injectable."],
    ["Colchicine", "ex. Colchicine Opocalcium", "Anti-inflammatoire de la crise de goutte", "Vérifier le rein et les interactions (clarithromycine → CYP3A4, pristinamycine)."],
    ["Bisoprolol", "Bisoce", "Bêtabloquants", "Contrôler pouls, tension et cumul de bradycardisants."],
    ["Tramadol", "Orozamudol", "Opioïdes faibles (palier 2)", "Recalculer le total, vérifier ordonnance sécurisée et co-sédatifs."],
    ["Énoxaparine", "Lovenox", "Héparines", "Vérifier UI anti-Xa, poids, fonction rénale et indication."],
    ["Cholécalciférol", "Zymad", "Vitamine D", "Contrôler les UI par ampoule et l’intervalle entre prises."],
    ["Extrait de Serenoa repens", "Permixon", "Phytothérapie des symptômes urinaires de l’HBP", "Vérifier symptômes gênants et signes imposant une orientation."],
    ["Néfopam", "Acupan", "Antalgiques centraux non opioïdes", "Identifier la voie prescrite, surtout si ampoule injectable."],
    ["Colistiméthate sodique", "colobreathe", "Polymyxines", "Gélule Colobreathe à inhaler avec le dispositif, contrôler la technique."],
    ["Magnésium (pidolate)", "Mag 2", "Vitamines, minéraux et produits d’appoint", "Vérifier forme, dose élémentaire, rein et tolérance digestive."],
    ["Sulfate ferreux + acide folique", "Tardyferon B9", "Fer oral", "Vérifier dose de fer élémentaire, indication et prises à distance."],
    ["Ivacaftor", "Kalydeco", "Modulateur CFTR (potentiateur)", "Vérifier schéma CFTR, aliments gras et interactions CYP3A4."],
    ["Dornase alfa", "Pulmozyme", "Enzyme mucolytique (ADNase)", "Vérifier nébuliseur, rangement et séquence des inhalations."],
    ["Calcium", "ex. Calcidose", "Sels de calcium, seuls ou associés à la vitamine D", "Vérifier apport total et horaires séparés des médicaments concernés."],
    ["Propionate de fluticasone + salmétérol", "Seretide Diskus", "Corticoïde inhalé + agoniste bêta-2 longue durée (LABA)", "Décomposer CSI + LABA, vérifier technique et rinçage buccal."],
    ["Lansoprazole", "Ogastoro", "Inhibiteurs de la pompe à protons (IPP)", "Vérifier indication, durée et forme prescrite."],
    ["Salbutamol", "Ventoline", "Bêta-2 agonistes de courte durée d'action", "Distinguer traitement de secours et traitement de fond, vérifier la technique."],
    ["Rétinol", "A 313", "Vitamines, minéraux et produits d’appoint", "Contrôler la quantité totale et le risque en cas de grossesse."],
    ["Chlorure de sodium", "", "Sel de sodium", "Identifier indication, voie et apport sodé."],
    ["Halopéridol", "Haldol", "Antipsychotiques de 1re génération (neuroleptiques classiques)", "Vérifier QT, sédation et associations de neuroleptiques."],
    ["Zopiclone", "Imovane", "Hypnotique apparenté aux benzodiazépines", "Rechercher âge, chutes, co-sédatifs et plan de réduction si prescrit."],
    ["Lamotrigine", "ex. Lamictal", "Antiépileptiques bloqueurs des canaux sodiques", "Vérifier titration, interruptions, valproate et estroprogestatifs."],
    ["Calcifédiol", "dedrogyl", "Vitamine D", "Vérifier concentration des gouttes et cumul avec d’autres vitamines D."],
    ["Cyamémazine", "Tercian", "Antipsychotiques de 1re génération (neuroleptiques classiques)", "Évaluer QT, sédation et doublon antipsychotique."],
    ["Polystyrène sulfonate de calcium", "Resikali", "Résines échangeuses de potassium", "Confirmer dose et plan de surveillance de la kaliémie."],
    ["Olanzapine", "ex. Zyprexa", "Antipsychotiques de 2e génération (atypiques)", "Revoir Parkinson, sédation et risque métabolique."],
    ["Élexacaftor + tézacaftor + ivacaftor", "Kaftrio", "Modulateurs CFTR (correcteurs + potentiateur)", "Vérifier schéma CFTR, aliments gras et interactions CYP3A4."],
    ["Sulfate de morphine", "Skenan LP", "Opioïdes forts (palier 3)", "Distinguer LP et immédiate, fond/interdose et prévention de constipation."],
    ["Sertaconazole", "Monazol", "Antifongiques azolés", "Distinguer ovule vaginal et crème externe selon la prescription."],
    ["Phloroglucinol + triméthylphloroglucinol (si comprimé enrobé)", "Spasfon", "Antispasmodiques musculotropes", "Vérifier formulation, âge et fréquence réellement prescrite."],
    ["Métoclopramide", "Primpéran", "Antiémétiques antidopaminergiques", "Vérifier indication, durée et risque neurologique."],
    ["Alginate de sodium + bicarbonate de sodium", "Gaviscon", "Antiacides et alginates", "Vérifier présentation, sodium et écart avec les autres prises."],
    ["Hydroxychloroquine", "Plaquenil", "Antipaludéens de synthèse (usage immunomodulateur)", "Recalculer en mg/kg et vérifier le suivi ophtalmologique."],
    ["Imiquimod", "aldara", "Traitements locaux des condylomes", "Vérifier site, fréquence et temps de pose de la crème."],
    ["", "Gynophilus", "Produit vaginal", "Vérifier formulation et usage vaginal.", "produit"],
    ["Lactulose", "ex. Duphalac", "Laxatifs osmotiques", "Évaluer fréquence des selles et réévaluer si signe de fécalome."],
    ["Escitalopram", "ex. Seroplex", "Inhibiteurs sélectifs de la recapture de la sérotonine (ISRS)", "Vérifier dose, facteurs de QT et autres sérotoninergiques."],
    ["Baclofène", "ex. Liorésal", "Antispastiques d’action centrale", "Vérifier rein et cumul des dépresseurs respiratoires."],
    ["Prégabaline", "ex. Lyrica", "Gabapentinoïdes", "Vérifier fonction rénale, somnolence et opioïdes associés."],
    ["Fentanyl", "Durogesic", "Opioïdes forts (palier 3)", "Distinguer patch de fond et forme transmuqueuse, microgrammes et indication."],
    ["Fentanyl", "ex. Abstral", "Opioïdes forts (palier 3)", "Distinguer patch de fond et forme transmuqueuse, microgrammes et indication."],
    ["Tinzaparine", "Innohep", "Héparines", "Distinguer dose curative et préventive, vérifier poids et saignement."],
    ["Mirtazapine", "Norset", "Antidépresseurs antagonistes alpha-2", "Rechercher cumul sédatif, indication et tolérance."],
    ["Valpromide", "Dépamide", "Valproate et dérivés", "Vérifier indication, sécurité liée à la procréation et suivi."],
    ["Zopiclone", "ex. Imovane", "Hypnotique apparenté aux benzodiazépines", "Rechercher âge, chutes, co-sédatifs et plan de réduction si prescrit."],
    ["Rispéridone", "Risperdal", "Antipsychotiques de 2e génération (atypiques)", "Vérifier dose, QT et inhibition CYP2D6 par la paroxétine."],
    ["Paroxétine", "Deroxat", "Inhibiteurs sélectifs de la recapture de la sérotonine (ISRS)", "Rechercher charge anticholinergique et interactions CYP2D6."],
    ["Miansérine", "ex. Athymil", "Antidépresseurs antagonistes alpha-2", "Faire préciser l’indication et la surveillance hématologique prévue."],
    ["Prazépam", "ex. Lysanxia", "Benzodiazépines et apparentés", "Longue demi-vie → vérifier cumul sédatif et chutes."],
    ["Gabapentine", "ex. Neurontin", "Gabapentinoïdes", "Adapter au rein selon RCP, rechercher opioïdes et somnolence."],
    ["Oxycodone", "ex. OxyContin LP", "Opioïdes forts (palier 3)", "Distinguer LP et immédiate, recalculer les prises et surveiller la vigilance."],
    ["Oxygène", "", "Oxygène médicinal", "Vérifier débit, durée, matériel et consigne de sécurité."],
    ["Tiotropium", "Spiriva Respimat", "Anticholinergiques inhalés", "Vérifier dispositif et technique, repérer la charge anticholinergique."],
    ["Ramipril", "Triatec", "Inhibiteurs de l'enzyme de conversion (IEC)", "Contrôler tension, créatinine, potassium et associations."],
    ["Indacatérol", "Onbrez Breezhaler", "Bêta-2 agonistes de longue durée d'action (LABA)", "LABA de fond → rechercher un autre LABA et vérifier le plan de secours."],
    ["Oxycodone", "Oxynorm", "Opioïdes forts (palier 3)", "Distinguer LP et immédiate, recalculer les prises et surveiller la vigilance."],
    ["Propionate de fluticasone + salmétérol", "Seretide", "Corticoïde inhalé + agoniste bêta-2 longue durée (LABA)", "Décomposer CSI + LABA, vérifier technique et rinçage buccal."],
    ["Pantoprazole", "Inipomp", "Inhibiteurs de la pompe à protons (IPP)", "Vérifier forme orale ou injectable et indication."],
    ["Vortioxétine", "Brintellix", "Antidépresseur multimodal", "Rechercher tramadol et autres sérotoninergiques."],
    ["Naloxégol", "moventig", "Antagonistes périphériques des récepteurs µ-opioïdes", "Vérifier indication, obstruction digestive et interactions CYP3A4."],
    ["Hydroxyzine", "ex. Atarax", "Antihistaminiques H1", "Rechercher cumul sédatif, insuffisance respiratoire et facteurs de QT."],
    ["Calcium", "Calcidose", "Sels de calcium, seuls ou associés à la vitamine D", "Vérifier apport total et horaires séparés des médicaments concernés."],
    ["Paracétamol", "Dafalgan", "Antalgique et antipyrétique", "Additionner toutes les prises et spécialités sur 24 h, selon le poids."],
    ["Tériparatide", "Movymia", "Analogues de la parathormone", "Contrôler dose du stylo, technique d’injection et durée prévue."],
    ["Insuline glargine", "Lantus SoloStar", "Insuline basale", "Insuline basale → vérifier concentration du stylo, unités et suivi."],
    ["Gliclazide", "ex. Diamicron LM", "Sulfamide hypoglycémiant", "Repérer hypoglycémie, forme à libération modifiée et consigne d’arrêt."],
    ["Rilménidine", "ex. Hyperium", "Antihypertenseurs centraux", "Vérifier tension, vertiges et cumul des hypotenseurs."],
    ["Liraglutide", "Victoza", "Agonistes du récepteur du GLP-1", "Vérifier indication, stylo, titration et traitement associé."],
    ["", "", "Dispositif médical", "Vérifier compatibilité, taille et quantité nécessaire.", "materiel"],
    ["", "", "Dispositif médical", "Vérifier compatibilité et nombre de contrôles.", "materiel"],
    ["Chondroïtine sulfate sodique", "ex. Chondrosulf", "Traitements symptomatiques d’action lente de l’arthrose", "Vérifier l’objectif symptomatique, la durée et la tolérance."],
    ["Dutastéride", "ex. Avodart", "Inhibiteurs de la 5-alpha réductase", "Vérifier délai d’action, tolérance et interprétation du PSA."],
    ["Diclofénac", "ex. Voltarène Emulgel", "Anti-inflammatoires non stéroïdiens (AINS)", "AINS local → vérifier zone, peau, grossesse et autres AINS."],
    ["Phloroglucinol", "Spasfon Lyoc", "Antispasmodiques musculotropes", "Vérifier formulation, âge et fréquence réellement prescrite."],
    ["Paracétamol + codéine", "ex. Dafalgan Codéine", "Antalgique non opioïde + opioïde faible", "Cumuler paracétamol sur 24 h, repérer codéine et cumul sédatif."],
    ["Paracétamol + caféine", "ex. Claradol Caféine", "Antalgique non opioïde + caféine", "Additionner le paracétamol des autres produits et vérifier la caféine."],
    ["Acétylsalicylate de lysine + métoclopramide", "ex. Migpriv", "Salicylé + antiémétique antidopaminergique", "Compter l’aspirine et le métoclopramide dans les autres lignes."],
    ["Sumatriptan", "ex. Imigrane", "Triptans", "Vérifier voie nasale, terrain vasculaire et autre triptan."],
    ["Élétriptan", "ex. Relpax", "Triptans", "Vérifier autre triptan, terrain vasculaire et inhibiteurs puissants du CYP3A4."],
    ["Sertraline", "ex. Zoloft", "Inhibiteurs sélectifs de la recapture de la sérotonine (ISRS)", "Rechercher un autre sérotoninergique et confirmer le plan de relais."],
    ["Duloxétine", "ex. Cymbalta", "Inhibiteurs de la recapture de la sérotonine et de la noradrénaline (IRSNA)", "Vérifier duplication sérotoninergique et stratégie de relais."],
    ["Lormétazépam", "ex. Noctamide", "Benzodiazépines et apparentés", "Rechercher doublon de benzodiazépines, sédation et chutes."],
    ["", "", "Médicament à identifier", "Identifier la molécule auprès du prescripteur avant de juger la dose.", "inconnu"],
    ["Bromazépam", "Lexomil", "Benzodiazépines et apparentés", "Vérifier fractionnement, cumul sédatif et durée."],
  ];
  const IDENTITES_PAR_ORDONNANCE = {
    "o1": {"l1": 0, "l2": 1, "l3": 2},
    "o2": {"l1": 3, "l2": 4, "l3": 5, "l4": 6, "l5": 7, "l6": 8, "l7": 1, "l8": 9, "l9": 10},
    "o3": {"l1": 11, "l2": 12, "l3": 13, "l4": 3, "l5": 14, "l6": 15, "l7": 1, "l8": 16, "l9": 17},
    "o4": {"l1": 18, "l2": 19, "l3": 1, "l4": 20, "l5": 21},
    "o5": {"l1": 22, "l2": 1, "l3": 23, "l4": 24, "l5": 18},
    "o6": {"l1": 25, "l2": 18, "l3": 20},
    "o7": {"l1": 1, "l2": 26},
    "o8": {"l1": 1, "l2": 27, "l3": 20},
    "o9": {"l1": 28, "l2": 29, "l3": 30, "l4": 12, "l5": 10, "l6": 1},
    "o10": {"l1": 31, "l2": 32, "l3": 33, "l4": 5, "l5": 34, "l6": 10, "l7": 9},
    "o11": {"l1": 20, "l2": 9, "l3": 1, "l4": 35, "l5": 36},
    "o12": {"l1": 37, "l2": 38, "l3": 3, "l4": 39, "l5": 1},
    "o13": {"l1": 40, "l2": 36, "l3": 41, "l4": 42, "l5": 4, "l6": 43, "l7": 44, "l8": 45, "l9": 46, "l10": 47, "l11": 48, "l12": 49},
    "o14": {"l1": 50, "l2": 51, "l3": 52, "l4": 53, "l5": 54, "l6": 55, "l7": 56, "l8": 57, "l9": 58, "l10": 59},
    "o15": {"l1": 4, "l2": 6, "l3": 60, "l4": 61, "l5": 62, "l6": 63, "l7": 38},
    "o16": {"l1": 64, "l2": 65, "l3": 29, "l4": 66, "l5": 67, "l6": 60, "l7": 68, "l8": 69},
    "o17": {"l1": 70, "l2": 70, "l3": 71, "l4": 72, "l5": 73},
    "o18": {"l1": 1, "l2": 54, "l3": 74, "l4": 75, "l5": 76, "l6": 63, "l7": 77, "l8": 78},
    "o19": {"l1": 79, "l2": 80, "l3": 7, "l4": 81, "l5": 45, "l6": 82, "l7": 3},
    "o20": {"l1": 83, "l2": 84, "l3": 85, "l4": 86, "l5": 20, "l6": 87},
    "o21": {"l1": 88, "l2": 89, "l3": 90, "l4": 9},
    "o22": {"l1": 91, "l2": 92, "l3": 93, "l4": 94, "l5": 6, "l6": 7},
    "o23": {"l1": 1, "l2": 9, "l3": 95},
    "o24": {"l1": 96, "l2": 96, "l3": 97, "l4": 98},
    "o25": {"l1": 99, "l2": 85},
    "o26": {"l1": 100, "l2": 101, "l3": 102, "l4": 103, "l5": 104, "l6": 105, "l7": 106, "l8": 107},
    "o27": {"l1": 108, "l2": 109, "l3": 106, "l4": 82},
    "o28": {"l1": 110, "l2": 111, "l3": 112},
    "o29": {"l1": 113, "l2": 114, "l3": 115, "l4": 116},
    "o30": {"l1": 117, "l2": 118, "l3": 119},
    "o31": {"l1": 111, "l2": 120, "l3": 110, "l4": 121},
    "o32": {"l1": 122, "l2": 123, "l3": 124, "l4": 125, "l5": 126, "l6": 127},
    "o33": {"l1": 128, "l2": 129, "l3": 130, "l4": 121},
    "o34": {"l1": 131, "l2": 132, "l3": 121},
    "o35": {"l1": 133, "l2": 115},
    "o36": {"l1": 134, "l2": 135},
    "o37": {"l1": 33, "l2": 31, "l3": 136, "l4": 137, "l5": 29, "l6": 107, "l7": 1},
    "o38": {"l1": 1, "l2": 138, "l3": 60, "l4": 139, "l5": 5, "l6": 80, "l7": 107, "l8": 140},
    "o39": {"l1": 5, "l2": 2, "l3": 32},
    "o40": {"l1": 6, "l2": 141, "l3": 41, "l4": 5, "l5": 142, "l6": 143, "l7": 36, "l8": 144, "l9": 145, "l10": 43, "l11": 146, "l12": 147, "l13": 148, "l14": 118, "l15": 149, "l16": 150, "l17": 151, "l18": 152},
    "o41": {"l1": 153, "l2": 144, "l3": 65, "l4": 1, "l5": 154, "l6": 151, "l7": 148, "l8": 142},
    "o42": {"l1": 85, "l2": 155, "l3": 156, "l4": 157, "l5": 158, "l6": 59, "l7": 59, "l8": 159, "l9": 160, "l10": 161, "l11": 119, "l12": 162, "l13": 163, "l14": 164, "l15": 165},
    "o43": {"l1": 166, "l2": 167, "l3": 142, "l4": 168, "l5": 169, "l6": 53, "l7": 170, "l8": 171, "l9": 172, "l10": 159, "l11": 173, "l12": 158},
    "o44": {"l1": 174, "l2": 38, "l3": 37},
    "o45": {"l1": 175, "l2": 175, "l3": 176, "l4": 85, "l5": 177, "l6": 178},
    "o46": {"l1": 151, "l2": 118, "l3": 179, "l4": 180, "l5": 5, "l6": 181},
    "o47": {"l1": 182, "l2": 183, "l3": 184, "l4": 142, "l5": 185, "l6": 17, "l7": 186, "l8": 85, "l9": 187, "l10": 188},
    "o48": {"l1": 189, "l2": 190, "l3": 191, "l4": 192, "l5": 193},
    "o49": {"l1": 194, "l2": 106, "l3": 195},
    "o50": {"l1": 196, "l2": 197, "l3": 197, "l4": 152, "l5": 95, "l6": 198, "l7": 144, "l8": 199, "l9": 200, "l10": 201, "l11": 202, "l12": 203, "l13": 204, "l14": 205, "l15": 206, "l16": 207, "l17": 208, "l18": 209, "l19": 210},
    "o51": {"l1": 80, "l2": 211, "l3": 60, "l4": 5, "l5": 212, "l6": 213, "l7": 12, "l8": 214, "l9": 215, "l10": 216, "l11": 1, "l12": 217, "l13": 218, "l14": 219},
    "o52": {"l1": 11, "l2": 12, "l3": 13, "l4": 3, "l5": 14, "l6": 15, "l7": 1, "l8": 16, "l9": 17},
    "o53": {"l1": 220, "l2": 1},
    "o54": {"l1": 50, "l2": 221, "l3": 222, "l4": 223, "l5": 224, "l6": 225},
    "o55": {"l1": 226, "l2": 227, "l3": 228, "l4": 229, "l5": 230},
  };
  // Réflexes ciblés par identifiant de problème du corrigé.
  const REFLEXES_PAR_ORDONNANCE = {
    "o1": {"p1": "Clarithromycine (Zeclar) + simvastatine (Zocor) → CI, CYP3A4 et risque musculaire."},
    "o2": {"p1": "Apixaban + ibuprofène → repérer le risque de saignement.", "p2": "AINS + IEC + diurétique → penser insuffisance rénale aiguë.", "p3": "Potassium + ramipril + spironolactone → vérifier la kaliémie avant délivrance.", "p4": "Apixaban → vérifier l’indication et les critères de dose.", "p5": "Paracétamol → calculer le maximum réellement possible sur 24 h.", "p6": "Spironolactone + ramipril → contrôler kaliémie et fonction rénale."},
    "o3": {"p1": "Fluoxétine inhibe le CYP2D6 → métoprolol et pouls à 40, prévenir le médecin.", "p2": "Apixaban + fluoxétine → repérer le cumul du risque hémorragique.", "p3": "Thiazidique → vérifier ionogramme, créatinine et tension.", "p4": "Paracétamol → compter les prises possibles sur 24 h."},
    "o4": {"p1": "Recalculer l’amoxicilline au poids et clarifier la mention « si fièvre »."},
    "o5": {"p1": "Recalculer la roxithromycine pour 34 kg et vérifier la présentation.", "p2": "Antitussif et fluidifiant → clarifier le type de toux et la cohérence du conseil."},
    "o6": {"p1": "Amoxicilline → recalculer la dose quotidienne pour 15 kg."},
    "o7": {"p1": "Cefpodoxime → vérifier durée, indication et dose au poids."},
    "o8": {"p1": "Amoxicilline → convertir mg, mL et prises, puis vérifier durée et libellé."},
    "o9": {"p1": "Calcium et alendronate → organiser des prises séparées.", "p2": "Calcium et lévothyroxine → prévoir un écart selon les RCP.", "p3": "Thiazidique + calcium → contrôler le risque d’hypercalcémie.", "p4": "IPP prolongé → réévaluer l’indication sur ce terrain fracturaire."},
    "o10": {"p1": "Oméprazole → CYP2C19, diminution de l’activation du clopidogrel.", "p2": "Ibuprofène sous double antiagrégation → faire clarifier le risque de saignement."},
    "o11": {"p1": "Ibuprofène à 27 SA → contre-indication AINS dès 24 SA."},
    "o12": {"p1": "Rifampicine inductrice CYP3A4/P-gp → baisse d’exposition à l’apixaban.", "p2": "Rifampicine → vérifier la baisse d’exposition à la prednisolone.", "p3": "Lévofloxacine et corticoïde → repérer le risque tendineux, majoré par l’âge."},
    "o13": {"p1": "Éplérénone + amiodarone → contrôler dose et kaliémie, vérifier le CYP3A4.", "p2": "Liptruzet → vérifier le nombre de prises et le total d’atorvastatine.", "p3": "Aspirine avec HBPM curative → justifier l’association et le suivi hémorragique.", "p4": "Tramadol → vérifier la prescription sécurisée.", "p5": "Amitriptyline + amiodarone/bisoprolol → revoir QT et bradycardie."},
    "o14": {"p1": "B12 → faire préciser dose, voie et calendrier.", "p2": "Insuline → vérifier l’accès au matériel et le plan d’autosurveillance.", "p3": "Aspirine → retrouver l’indication avant d’interpréter l’absence de statine.", "p4": "Irbésartan → clarifier le fractionnement et contrôler la tension.", "p5": "IPP et antihistaminique prolongés → réévaluer leur indication."},
    "o15": {"p1": "Répaglinide → rechercher les hypoglycémies, parfois masquées par le bêtabloquant.", "p2": "Lévofloxacine → surveiller la glycémie sous antidiabétiques."},
    "o16": {"p1": "Périndopril + Entresto → CI et délai de 36 h entre IEC et sacubitril/valsartan.", "p2": "Fidaxomicine → vérifier fréquence, durée et type de schéma prescrit."},
    "o17": {"p1": "Oxymétazoline → vérifier âge et cumul vasoconstricteur avec le méthylphénidate.", "p2": "Cefpodoxime → recalculer les mg/j à partir du poids et des prises.", "p3": "Méthylphénidate LP → vérifier ordonnance sécurisée et mentions obligatoires."},
    "o18": {"p1": "Polaramine → H1 sédatif et anticholinergique, à revoir devant des chutes.", "p2": "Calcium absent → vérifier les apports et le motif d’arrêt.", "p3": "Pravastatine → confirmer le motif de passage de 40 à 10 mg."},
    "o19": {"p1": "Nébivolol → peut masquer des signes d’hypoglycémie sous répaglinide.", "p2": "Amitriptyline à 75 mg/j → revoir la tolérance et le risque de chute."},
    "o20": {"p1": "Amoxicilline → recalculer mg/kg/j, nombre de prises et durée.", "p2": "Dompéridone → vérifier âge, poids et risque de QT.", "p3": "Prednisolone → faire préciser l’indication dans cette otite."},
    "o21": {"p1": "Zolmitriptan + moclobémide → vérifier l’interaction avec l’IMAO-A.", "p2": "Médrogestone → vérifier suivi du méningiome et attestation selon durée."},
    "o22": {"p1": "Gliclazide + sémaglutide et HbA1c basse → revoir le risque d’hypoglycémie."},
    "o23": {"p1": "Tramadol buvable → vérifier ordonnance sécurisée et gouttes par prise.", "p2": "Ibuprofène → vérifier terrain, hydratation, fréquence et durée pédiatriques."},
    "o24": {"p1": "Olanzapine → antagonisme dopaminergique chez un patient sous lévodopa.", "p2": "Tolcapone → retrouver le bilan hépatique et le suivi prescrit."},
    "o25": {"p1": "Cefpodoxime → contrôler le poids, les mg par prise et la durée."},
    "o26": {"p1": "Agonistes dopaminergiques → somnolence, hypotension et troubles des impulsions."},
    "o27": {"p1": "Paroxétine → charge anticholinergique et tolérance chez la personne âgée.", "p2": "Alprazolam + zopiclone → cumul sédatif et chutes."},
    "o28": {"p1": "Carbimazole en début de grossesse → avis spécialisé rapide et vérification du traitement."},
    "o29": {"p1": "Tériflunomide → vérifier contraception efficace et conditions de délivrance.", "p2": "Propranolol → bêtabloquant non sélectif, vérifier le terrain respiratoire.", "p3": "Estroprogestatif → contrôler le risque vasculaire et les médicaments inducteurs."},
    "o30": {"p1": "Prednisone prolongée → relire schéma, réduction prévue et surveillance.", "p2": "Mésalazine → vérifier le bilan rénal de suivi."},
    "o31": {"p1": "Carbimazole → fièvre ou angine → avis médical urgent et NFS.", "p2": "Carbimazole → vérifier la contraception et le suivi d’un projet de grossesse.", "p3": "Lévothyroxine → confirmer avec le prescripteur quand la commencer."},
    "o32": {"p1": "Insuline → vérifier plan d’hypoglycémie et accès au glucagon si prescrit.", "p2": "Insuline → interpréter les unités à partir de la glycémie et du plan individuel.", "p3": "Stylo → vérifier concentration, geste d’injection et conservation."},
    "o33": {"p1": "Estroprogestatif → baisse de l’exposition à la lamotrigine, réévaluation lors d’un changement.", "p2": "Pilule → clarifier interruption, rapports à risque et reprise.", "p3": "Clobazam → vérifier indication, durée et conditions de prescription."},
    "o34": {"p1": "Lithium → vérifier formulation, heure du prélèvement, rein et lithémie.", "p2": "Venlafaxine et lithium → vérifier stratégie bipolaire et signes de virage.", "p3": "Lithium → vérifier l’information et le plan si projet de grossesse."},
    "o35": {"p1": "Triptan → vérifier terrain vasculaire, répétition et autres traitements de crise.", "p2": "Propranolol → traitement de fond, vérifier pouls et terrain respiratoire."},
    "o36": {"p1": "Capécitabine → vérifier dépistage DPD et validation du schéma avant délivrance.", "p2": "Capécitabine → recalculer les dates de cycle et la quantité par dosage."},
    "o37": {"p1": "Fibrillation atriale → documenter le risque embolique et la stratégie d’anticoagulation.", "p2": "Flécaïnide → vérifier le rein, l’ECG et le terrain cardiaque.", "p3": "Fludrocortisone → retrouver indication, tension et kaliémie."},
    "o38": {"p1": "INR 1,6 → vérifier cible, prises et circonstances avant adaptation médicale.", "p2": "Alfuzosine et antihypertenseurs → vérifier hypotension et chutes.", "p3": "Lansoprazole → réévaluer l’indication du traitement prolongé.", "p4": "Metformine → vérifier rein et consignes liées à l’imagerie."},
    "o39": {"p1": "Statine → vérifier l’objectif lipidique et la stratégie après la récidive.", "p2": "Reconstituer les prises réelles et le tabagisme depuis la sortie.", "p3": "Relever automesures, tolérance et objectif tensionnel."},
    "o40": {"p1": "Colchicine et allopurinol → obtenir la clairance avant de valider le schéma.", "p2": "Aspirine + HBPM → clarifier indication et niveau de risque hémorragique.", "p3": "Antalgiques « si douleur » → faire préciser les doses et vérifier le cadre du tramadol.", "p4": "Ramipril → recalculer la dose et simplifier la présentation si le prescripteur valide."},
    "o41": {"p1": "Sonde → contrôler chaque forme et sa compatibilité avant écrasement ou ouverture.", "p2": "HBPM curative après hémorragie → vérifier la reprise et le suivi avec l’équipe.", "p3": "Néfopam → ampoule injectable prescrite à boire, faire clarifier la voie hors AMM."},
    "o42": {"p1": "Reconstituer l’ordre des inhalations autour de la kinésithérapie.", "p2": "Ivacaftor → aliments gras et interactions CYP3A4 à vérifier avec le centre.", "p3": "Fer et calcium → prévoir des prises séparées, vérifier aussi IPP et pancréatine."},
    "o43": {"p1": "Résine échangeuse de potassium → obtenir la posologie manquante.", "p2": "Antipsychotiques associés → vérifier indication, QT et cumul sédatif.", "p3": "Pantoprazole injectable → clarifier l’indication et la voie réellement prévue.", "p4": "Kaftrio/Kalydeco et insuffisance rénale sévère → valider avec le centre."},
    "o44": {"p1": "Rifampicine → peut diminuer l’exposition à la morphine, surveiller l’antalgie.", "p2": "Morphine LP → vérifier prévention de la constipation et stratégie d’interdoses.", "p3": "Lévofloxacine → repérer douleur tendineuse et contraintes de rééducation."},
    "o45": {"p1": "Sertaconazole → identifier ovule vaginal et crème externe prescrite.", "p2": "Métoclopramide → vérifier indication, durée et risque neurologique.", "p3": "Paracétamol/Spasfon → recalculer le cumul et clarifier le besoin réel."},
    "o46": {"p1": "Hydroxychloroquine → recalculer les mg/kg et vérifier le suivi ophtalmologique.", "p2": "Ramipril → vérifier contraception et projet de grossesse.", "p3": "Prednisone à forte dose → évaluer la prévention osseuse selon durée et terrain.", "p4": "Imiquimod → vérifier site, plan d’application et consignes du RCP."},
    "o47": {"p1": "Fentanyl sublingual → vérifier indication, tolérance opioïde, prises et titration.", "p2": "Solifénacine → vérifier rythme, rétention et constipation sévère.", "p3": "Fécalome sous opioïdes → faire réévaluer la stratégie.", "p4": "Escitalopram → vérifier dose, terrain et QT.", "p5": "Opioïdes + prégabaline/baclofène → repérer dépression respiratoire et sédation."},
    "o48": {"p1": "Paroxétine → revoir la charge anticholinergique chez la personne âgée.", "p2": "Paroxétine → inhibe CYP2D6, vérifier la tolérance de la rispéridone.", "p3": "Zopiclone → vérifier l’âge, la dose et les chutes."},
    "o49": {"p1": "Prazépam → longue demi-vie, risque d’accumulation et de chute.", "p2": "Paroxétine → vérifier l’indication et la tolérance anticholinergique.", "p3": "Miansérine → vérifier indication et surveillance hématologique prévue."},
    "o50": {"p1": "Tramadol + oxycodone/vortioxétine → cumul opioïde et risque sérotoninergique.", "p2": "Hydroxyzine sous opioïdes → cumul sédatif sur terrain respiratoire.", "p3": "Indacatérol + salmétérol → doublon de LABA, vérifier le plan de secours.", "p4": "Allopurinol → revoir uricémie, fonction rénale, observance et titration."},
    "o51": {"p1": "Gliclazide arrêté → ne pas le reprendre au renouvellement.", "p2": "Metformine → recalculer le total quotidien et vérifier la fonction rénale.", "p3": "Insuline glargine → relier les unités aux glycémies et au plan de titration."},
    "o52": {"p1": "Apixaban + fluoxétine → rappeler le risque de saignement et le suivi.", "p2": "Paracétamol → la fréquence autorise 4 g/j, vérifier poids et cumul."},
    "o53": {"p1": "Phloroglucinol 160 mg → vérifier l’âge et la présentation.", "p2": "Paracétamol 1 g/unité → obtenir le poids et contrôler le cumul."},
    "o54": {"p1": "Deux triptans → faire préciser le plan et éviter la prise conjointe.", "p2": "Paracétamol dans deux associations → calculer le cumul sur 24 h."},
    "o55": {"p1": "Sertraline + duloxétine → clarifier association ou relais et surveiller les signes sérotoninergiques.", "p2": "Lormétazépam + bromazépam → cumul sédatif, vérifier le plan de prise."},
  };
  function reperesCorrectionOrdonnance(o, flags = []) {
    const identites = IDENTITES_PAR_ORDONNANCE[o.id];
    const reflexes = REFLEXES_PAR_ORDONNANCE[o.id] || {};
    const groupes = [...new Set(o.lignes.map((l) => l.origine))];
    let numero = 0;
    return `<section class="stack correction-lignes">
      <h2>Ordonnance ligne par ligne</h2>
      <div class="ordonnance">${groupes.map((origine) => `<p class="origine">${esc(origine)}</p>
        ${o.lignes.filter((l) => l.origine === origine).map((l) => {
          numero++;
          const signalements = flags.filter((f) => f.ligne === l.id);
          const contexte = o.problemes.filter((p) => reflexes[p.id] && p.lignes.includes(l.id));
          const probleme = contexte.find((p) => p.priorite === 1 && p.cle.includes(l.id))
            || contexte.find((p) => p.cle.includes(l.id))
            || contexte[0];
          const [dci, marque, classe, reflexe, type] = IDENTITES_LIGNES_CORRIGE[identites?.[l.id]] || [];
          const vigilance = probleme && SIGLES_VIDAL[probleme.niveau] ? sigleVidal(probleme.niveau, true) : "";
          const identite = dci ? `${esc(dci)} (${esc(marque || "spécialité non précisée")}) · ${esc(classe)}`
            : type === "inconnu" ? "DCI, spécialité et classe à confirmer"
            : [marque, classe].filter(Boolean).map(esc).join(" · ");
          const prise = l.poso || (type === "materiel" ? "" : "Dose non précisée");
          return `<div class="ligne correction-ligne">
            <span class="num" aria-hidden="true">${numero}</span>
            <div class="grow">
              <p class="nom">${esc(l.libelle)}</p>
              ${identite ? `<p class="small correction-identite">${identite}</p>` : ""}
              ${prise || l.duree ? `<p class="small"><strong>Prescrit</strong> ${esc([prise, l.duree].filter(Boolean).join(" · "))}</p>` : ""}
              ${l.repere ? `<p class="small correction-reflexe"><strong>Réflexe</strong> ${esc(l.repere)}</p>` : ""}
              ${reflexe ? `<p class="small correction-reflexe">${vigilance}<strong>Réflexe</strong> ${esc(probleme ? reflexes[probleme.id] : reflexe)}</p>` : ""}
              ${aideLigne(o,l)}${signalements.length ? `<div class="wrap correction-signalements">${signalements.map(flagChip).join("")}</div>` : ""}
            </div>
          </div>`;
        }).join("")}`).join("")}</div>
    </section>`;
  }
  function vOrdoAnalyse() {
    const o = ordoCourante(), n = S.ordo.flags.length;
    return `<div><button class="back" data-a="ordo-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} Ordonnances</button>${S.ordo.aveugle?"<h1>Ordonnance mystère</h1></div>":`<h1>${esc(o.titre)}</h1><div class="wrap" style="margin-top:8px">${niv(o.niveau)}${doms(o.domaines)}</div></div>
    <p class="small">${esc(origineOrdonnance(o))}</p>
    `}${patientCard(o.patient)}${complementPatient(o)}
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
      <div class="zone stack" style="gap:8px"><h3>1 · Problème</h3><h2>${esc(p.titre)}</h2><div class="wrap">${[...new Set([p.niveau, ...p.sfpc.map(code => D.SFPC.inter.find(([k]) => k === code)?.[2]).filter(Boolean)])].map(n => grav(n, true)).join("")}<span class="chip">${p.priorite === 1 ? "Appel avant délivrance" : "Délivrer et surveiller"}</span></div>
        <div class="criteres"><span class="crit ${c.trouve ? "oui" : ""}">${c.trouve ? "Trouvé" : "Non trouvé"}</span><span class="crit ${c.niveau ? "oui" : ""}">Problème ${c.niveau ? "bien classé" : "à reclasser"}</span><span class="crit ${c.interv ? "oui" : ""}">Intervention ${c.interv ? "juste" : "à revoir"}</span><span class="crit ${c.priorite ? "oui" : ""}">Priorité ${c.priorite ? "juste" : "à revoir"}</span></div>
        <dl class="pts"><div><dt>4 · Problème</dt><dd>${p.sfpc.map((x) => `<mark>${esc(sfpcLabel(x))}</mark>`).join(" ou ")}</dd></div><div><dt>5 · Intervention</dt><dd>${p.interv.map((x) => esc(lib(D.SFPC.interventions, x))).join(" ou ")}</dd></div></dl></div>
      ${p.devenir ? `<div class="zone stack" style="gap:6px"><h3>6 · Devenir de l'intervention</h3><p>${esc(p.devenir.scenario)}</p><div class="wrap">${D.SFPC.devenirs.map(([k, t]) => { const ch = (S.ordo.dev || {})[p.id]; return `<button class="chip ${ch && k === p.devenir.code ? "bon" : ""}" data-a="dev" data-p="${p.id}" data-n="${k}" aria-pressed="${ch === k}">${k} · ${esc(t)}</button>`; }).join("")}</div>${(S.ordo.dev || {})[p.id] ? `<p class="small">${(S.ordo.dev || {})[p.id] === p.devenir.code ? "Bien coté." : "À recoter : " + esc(lib(D.SFPC.devenirs, p.devenir.code)) + "."}</p>` : ""}</div>` : ""}
      <div class="zone"><h3>2 · Mécanisme</h3>${chaine(p.mecanisme)}</div>
      <div class="zone"><h3>3 · Conduite à tenir</h3><p>${texteRisque(p.conduite)}</p></div>
      ${c.notes.length ? `<div class="zone stack" style="gap:6px"><h3>Votre analyse</h3>${c.notes.map((n) => `<p class="note-moi">${esc(n)}</p>`).join("")}</div>` : ""}
      ${c.trouve && !S.ordo.saved ? `<div class="zone stack" style="gap:8px"><h3>Comparez et évaluez-vous</h3>${autoEval(p.id, "mecanisme", "Mon mécanisme était")}${autoEval(p.id, "conduite", "Ma conduite à tenir était")}</div>` : ""}
      <p class="small">${statut(p.statut)} ${texteRisque(p.note)}<br>${sources(p.sources)}</p>
    </article>`;
  }
  function vOrdoCorrection() {
    const o = ordoCourante(), cor = S.ordo.cor, sc = C.scoreOrdo(cor, S.ordo.auto);
    const tr = cor.problemes.filter((c) => c.trouve).length, p1 = cor.problemes.filter((c) => c.p.priorite === 1), p2 = cor.problemes.filter((c) => c.p.priorite === 2);
    const medIds = [...new Set(o.lignes.map((l) => l.drug).filter(Boolean))];
    return `<div><button class="back" data-a="ordo-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} Ordonnances</button><h1>Correction</h1><p class="muted">${esc(o.titre)}</p><p class="small">${esc(origineOrdonnance(o))}</p></div>
    <section class="jauges"><div class="jauge"><span class="small">Problèmes trouvés</span><b>${cor.problemes.length ? tr+"/"+cor.problemes.length : "Aucun attendu"}</b></div><div class="jauge"><span class="small">Score ${S.ordo.saved ? "" : "provisoire"}</span><b>${Math.round(sc.score / sc.max * 100)} %</b></div></section>
    ${reperesCorrectionOrdonnance(o, S.ordo.flags)}${o.sources ? sources(o.sources):""}
    ${p1.length ? `<section class="stack"><h2>Ce qui bloque la délivrance</h2>${p1.map((c) => blocProbleme(o, c)).join("")}</section>` : ""}
    ${p2.length ? `<section class="stack"><h2>Ce qui se surveille ou se corrige</h2>${p2.map((c) => blocProbleme(o, c)).join("")}</section>` : ""}
    ${p1.length || p2.length ? legendeVidal() : ""}
    ${(o.rappels || []).map(rappelCours).join("")}
    ${cor.nonAttendus.length ? `<section class="card stack"><h2>Signalements non attendus</h2>${cor.nonAttendus.map((f) => `<div class="row">${flagChip(f)}<span class="grow">${esc(o.lignes.find((l) => l.id === f.ligne).libelle)}</span></div>`).join("")}<p class="muted">Ils ne figurent pas dans cette correction. Si vous pensez avoir raison, vérifiez sur le RCP : la correction n'est pas exhaustive.</p></section>` : ""}
    ${o.sansProbleme.length ? `<section class="card stack"><h2>${o.lignes[0]?.repere ? "Points complémentaires" : "Lignes sans problème"}</h2>${o.sansProbleme.map((t) => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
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
    const liste = ids ? casComptoir().filter(c => ids.includes(c.id))
      : casComptoir().filter(c => !S.filtre.theme || c.domaines.includes(S.filtre.theme));
    const termes = motsRecherche(S.filtre.rechercheCas || "");
    const resultats = termes.length ? liste.filter(cas => {
      const index = normaliserRecherche([cas.titre, cas.resume, cas.demande, origineCas(cas), cas.type, ...cas.domaines.map(id => D.DOMAINES[id].label)].join(" "));
      return termes.every(terme => index.includes(terme));
    }) : liste;
    const cartes = resultats.map(cas => {
      const essais = store.attempts.filter(x => x.kind === "cas" && x.id === cas.id && x.max > 0).slice(-2).reverse()
        .map(x => ({ jour: x.day, note: 20 * x.score / x.max }));
      return `<button class="card tap" data-a="cas-open" data-id="${cas.id}"><span class="tile">${ic("cas")}</span>
        <span class="grow stack"><b>${esc(cas.titre)}</b>
        <span class="small">Niveau ${cas.niveau} · ${esc(origineCas(cas))}</span></span>${essais.length ? resultatsRecents(essais) : ""}</button>`;
    }).join("");
    return `<p class="small" role="status">${resultats.length ? resultats.length + " cas disponibles." : "Aucun cas ne correspond."}</p>${cartes}`;
  }
  function vCasListe() {
    const cas = casComptoir();
    const disponibles = new Set(cas.map(c => c.id));
    const themes = [...new Set(cas.flatMap(c => c.domaines))]
      .sort((a,b) => D.DOMAINES[a].label.localeCompare(D.DOMAINES[b].label, "fr"));
    const cours = S.filtre.cours;
    const choixCours = FICHES_COURS.filter(f => D.CAS_COURS[f.id]?.some(id => disponibles.has(id)));
    return `<header><h1>Cas de comptoir</h1></header><button class="btn primary block" data-a="mystere">Patient mystère</button>
    <input id="cas-recherche" type="search" data-i="cas-recherche" aria-label="Rechercher un cas"
      value="${esc(S.filtre.rechercheCas || "")}" placeholder="Rechercher un cas, un symptôme…">
    <select id="cas-cours" data-i="cas-cours" aria-label="Filtrer par cours ou thème">
      <option value="">Tous les cas</option>
      <optgroup label="Cours">
        <option value="petit" ${cours === "petit" ? "selected" : ""}>Cours de M. Petit</option>
        ${choixCours.map(f => `<option value="${f.id}" ${cours === f.id ? "selected" : ""}>${esc(f.title)}</option>`).join("")}
      </optgroup>
      <optgroup label="Thèmes">
        ${themes.map(t => `<option value="theme:${t}" ${S.filtre.theme === t ? "selected" : ""}>${esc(D.DOMAINES[t].label)}</option>`).join("")}
      </optgroup>
    </select>
    ${cours && cours !== "petit" ? `<button class="btn ghost" data-a="cas-apprendre" data-id="${cours}">Apprendre ce cours</button>` : ""}
    <section class="stack" id="cas-resultats">${listeCasFiltres()}</section>
    <details class="card" id="archives-pec">
      <summary>Archives du comptoir</summary>
      <div class="stack" style="margin-top:12px">
        <p class="muted">${anciensCasPEC.size} cas de l’année précédente · ${store.anciensCasActifs ? "actifs" : "en veille"}</p>
        <p class="small">Les cas actifs apparaissent dans la liste et les suggestions de révision. Ton historique est conservé.</p>
        <button class="btn block" data-a="archives-pec">${store.anciensCasActifs ? "Mettre en veille" : "Réactiver les anciens cas"}</button>
      </div>
    </details>`;
  }
  const casCourant = () => D.CAS.find((c) => c.id === S.cas.id);
  function scoreEntretien(c,k){
    const option=k.option==="autre"&&k.equivalence==="oui"?c.options.find(o=>o.correct).id:k.option;
    return C.scoreCas(c,k.posees,k.hypAuto,option);
  }
  function vCas() {
    const c = casCourant(), k = S.cas, e = k.etape;
    const clinique = dossiersCliniques[c.id];
    const retour = k.retourDossier ? "Dossier patient" : clinique ? "Cas cliniques" : "Cas";
    const cours = chapitreCas(c);
    const tete = `<div><button class="back" data-a="cas-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} ${retour}</button>${k.mystere && e<5?"":`<p class="small">${esc(origineCas(c))}</p>`}<div class="row"><h1 class="grow">${k.mystere && e<5?"Patient mystère":esc(titreCas(c))}</h1><span class="small">Étape ${e} sur 5</span></div><div class="etapes" style="margin-top:10px">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= e ? "fait" : ""}"></i>`).join("")}</div></div>`;
    const demande = `<section class="card stack"><p class="citation">« ${esc(c.demande)} »</p><p class="muted">${esc(c.patient)}</p></section>`;
    const err = k.err ? `<p class="erreur" role="alert">${esc(k.err)}</p>` : "";
    const obtenu = () => `<section class="stack"><h3>Ce que vous avez appris</h3>${c.questions.filter((q) => k.posees.includes(q.id)).map((q) => `<div class="question posee"><span style="font-weight:600">${esc(q.q)}</span><span class="rep">${esc(q.r)}</span></div>`).join("")}</section>`;
    if (e === 1) return `${tete}${demande}<p class="muted">Le patient est devant vous. À vous de mener l'entretien avant de décider.</p><button class="btn primary block" data-a="cas-next">Interroger le patient</button>`;
    if (e === 2) return `${tete}${demande}<section class="stack"><h3>Vos questions</h3><p class="muted">Touchez une question pour la poser. Toutes ne sont pas utiles.</p>${c.questions.map((q) => { const p = k.posees.includes(q.id); return `<button class="question ${p ? "posee" : ""}" data-a="cas-q" data-q="${q.id}" aria-pressed="${p}"><span style="font-weight:600">${esc(q.q)}</span>${p ? `<span class="rep">${esc(q.r)}</span>` : ""}</button>`; }).join("")}</section>${err}<button class="btn primary block" data-a="cas-next">J'ai fini mes questions</button>`;
    const interroger='<button class="back" data-a="cas-suite">Compléter l’entretien</button>';
    if (e === 3) return `${tete}${interroger}${obtenu()}<section class="stack champ"><label for="hyp">Votre hypothèse et son mécanisme</label><textarea id="hyp" data-i="cas-hyp" placeholder="${clinique ? "Problème identifié et justification" : "Ton hypothèse et les éléments qui la soutiennent"}">${esc(k.hyp)}</textarea></section>${err}<button class="btn primary block" data-a="cas-next">Continuer</button>`;
    if (e === 4) return `${tete}${interroger}${demande}<p class="bandeau">${clinique ? "Choisis la conduite à tenir en fonction du dossier patient." : "Avant de valider, formule ton conseil à voix haute. Si tu délivres, précise le produit, la dose, la fréquence et la durée. Si tu orientes, indique où et dans quel délai."}</p><label class="stack" for="proposition">Ta proposition et sa justification<textarea id="proposition" rows="3" data-i="proposition" placeholder="Conduite, arguments, précautions, suivi…">${esc(k.proposition)}</textarea></label>
    <section class="stack"><h3>Votre décision</h3>${c.options.map((o) => `<button class="option" data-a="cas-opt" data-o="${o.id}" aria-pressed="${k.option === o.id}">${esc(o.texte)}</button>`).join("")}
    <button class="option" data-a="cas-opt" data-o="autre" aria-pressed="${k.option==="autre"}">Autre conduite justifiée</button></section>${err}<button class="btn primary block" data-a="cas-next">Valider ma décision</button>`;
    const libre=k.option==="autre",attendu=c.options.find(o=>o.correct);
    const sc=scoreEntretien(c,k),choix=c.options.find(o=>o.id===k.option);
    const comparer=libre?`<section class="card stack"><h2>Ta conduite à comparer</h2>
      <p class="copie-texte">${esc(k.proposition)}</p><p><b>Réponse de référence</b> · ${esc(attendu.texte)}</p>
      <p>${texteRisque(attendu.pourquoi)}</p><p>Vérifie l’orientation et le délai, les précautions, le traitement éventuel et le suivi. En cas de doute, garde ce cas à revoir.</p>
      ${k.saved?"":`<div class="wrap">${[["oui","Équivalente et justifiée"],["non","À revoir"]].map(([v,t])=>`<button class="chip" data-a="cas-equivalence" data-v="${v}" aria-pressed="${k.equivalence===v}">${t}</button>`).join("")}</div>`}
      <p class="small">Autoévaluation · Le texte libre ne fait l’objet d’aucune validation clinique automatique.</p></section>`:"";
    const oubli = c.questions.filter((q) => q.attendue && !k.posees.includes(q.id)), inut = c.questions.filter((q) => !q.attendue && k.posees.includes(q.id));
    return `${tete}
    ${comparer}
    ${!libre&&sc.elimine ? `<p class="elim" role="status"><strong>Cas non validé.</strong> La décision est éliminatoire : une mauvaise prise en charge ou une orientation manquée annule le reste, même si tout le reste est juste.</p>` : ""}
    <article class="corr" style="border-radius:14px;border-left:5px solid ${sc.decisionOk ? "var(--ok)" : "var(--g-ci)"}"><div class="zone stack" style="gap:6px"><h3>1 · Votre décision</h3><h2>${libre?(k.equivalence==="oui"?"Équivalente selon ton évaluation":k.equivalence?"À revoir":"À comparer"):sc.decisionOk ? "Bonne décision" : "Décision éliminatoire"}</h2><p class="note-moi">${esc(choix?.texte||"Réponse libre")}${!libre&&k.proposition?" · "+esc(k.proposition):""}</p></div>
      <div class="zone stack" style="gap:8px"><h3>Les options proposées</h3>${c.options.map((o) => `<p><strong>${o.correct ? "Oui" : "Non"} · ${esc(o.texte)}.</strong> ${texteRisque(o.pourquoi)}</p>`).join("")}</div></article>
    <article class="corr" style="border-radius:14px"><div class="zone stack" style="gap:6px"><h3>2 · Raisonnement</h3><h2>${esc(c.hypothese.attendu)}</h2>${chaine(c.hypothese.mecanisme)}</div>
      <div class="zone stack" style="gap:6px"><h3>Votre hypothèse</h3><p class="note-moi">${esc(k.hyp)}</p>${k.saved ? "" : `<div class="auto">${[["juste", "Juste"], ["incomplet", "Incomplète"], ["absent", "Fausse"]].map(([v, t]) => `<button data-a="cas-auto" data-v="${v}" aria-pressed="${k.hypAuto === v}">${t}</button>`).join("")}</div>`}</div></article>
    <article class="corr" style="border-radius:14px"><div class="zone stack" style="gap:8px"><h3>3 · Vos questions</h3><h2>${sc.questionsOk} question${sc.questionsOk > 1 ? "s" : ""} utile${sc.questionsOk > 1 ? "s" : ""} sur ${sc.questionsAttendues}</h2>
      ${oubli.length ? `<div class="stack" style="gap:6px"><span class="small">Oubliées</span>${oubli.map((q) => `<p><strong>${esc(q.q)}</strong> ${texteRisque(q.pourquoi)}.</p>`).join("")}</div>` : `<p>Aucune question utile oubliée.</p>`}
      ${inut.length ? `<div class="stack" style="gap:6px"><span class="small">Posées sans utilité ici</span>${inut.map((q) => `<p>${esc(q.q)}</p>`).join("")}</div>` : ""}</div></article>
    <p class="small">${statut(c.statut)} ${esc(c.note)}<br>${sources(c.sources)}</p>
    <section class="card stack" style="border-color:var(--ink)"><h2>À retenir</h2><ul style="margin:0;padding-left:18px" class="stack">${c.synthese.map((s) => `<li>${texteRisque(s)}</li>`).join("")}</ul></section>
    ${pratiqueCas(c)}
    ${rappels(c.drugs)}
    ${liensMedsSujet(c.id)}
    <section class="stack">${err}${k.saved ? `<p class="bandeau">Résultat enregistré : ${Math.round(sc.score / sc.max * 100)} %.</p><button class="btn block" data-a="cas-close">Retour · ${retour}</button>` : `<button class="btn primary block" data-a="cas-save">Enregistrer mon résultat</button>`}</section>
    ${FICHES_COURS.some(f => f.id === cours) ? `<button class="btn ghost block" data-a="cas-apprendre" data-id="${cours}" data-cible="${c.id}">Revoir la fiche · ${esc(FICHES_COURS.find(f=>f.id===cours).title)}</button>` : ""}`;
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
  const specs = (a, rendre = fmt) => (a || []).map(([d, t]) => `<div class="spec"><span class="dci">${esc(d)}</span><span>${rendre(t)}</span></div>`).join("");
  const sousTitre = (t) => `<h3 class="stit">${esc(t)}</h3>`;
  const tabMols = (f) => `<table class="mtab">${f.mols.map((x) => x.length === 1 ? `<tr class="mg"><th colspan="2">${esc(x[0])}</th></tr>` : `<tr${S.hl && norm(x[0]).includes(norm(S.hl)) ? ' class="hl"' : ""}><td><b>${esc(x[0])}</b>${x[2] ? ' <span class="pro">prodrogue</span>' : ""}</td><td>${esc(x[1])}</td></tr>`).join("")}</table>`;
  const tabPoso = (f) => {
    const vs = Array.from(new Set([].concat(...f.poso.map((r) => r[3].split(/[ ,;]+/))).filter((v) => D.VOIES[v])));
    return `<div class="tablew"><table class="ptab"><thead><tr><th>Molécule</th><th>Dose</th><th>Rythme</th><th>Voie</th></tr></thead><tbody>${f.poso.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${fmt(r[1])}</td><td>${fmt(r[2])}</td><td class="voie">${esc(r[3])}</td></tr>`).join("")}</tbody></table></div>${vs.length ? `<p class="small">${vs.map((v) => v + " : " + D.VOIES[v]).join(" · ")}</p>` : ""}`;
  };
  const reflexeBox = (txts, tete) => `<article class="rflx"><div class="rtete"><span class="rlab">${ic("flamme").replace("<svg", '<svg width="18" height="18"')} Réflexe au comptoir</span>${tete || ""}</div>${txts.map((t) => `<p>${fmt(t)}</p>`).join("")}</article>`;
  function vigilance(id) {
    const v = VIGILANCES[id];
    if (!v) return "";
    return `<section class="card stack vigilance"><h2>Que répondre au comptoir ?</h2>
      ${v.situations.map(([q, action, conseil]) => `<details class="stack"><summary>${esc(q)}</summary>
        <p>${fmt(action)}</p><p>${fmt(conseil)}</p></details>`).join("")}
      <div class="wrap small">${v.sources.map(([label, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join("")}</div></section>`;
  }
  function ficheClasse(f) {
    const g = f.gr, ul = (a) => (a && a.length ? ulf(a) : "");
    const secs = [
      ["mecanisme", "Mécanisme", chaine(f.meca) + (f.mecaNote ? `<p class="muted">${fmt(f.mecaNote)}</p>` : "")],
      ["indications", "Indications", ul(f.ind) + specs(f.indS)],
      ["posologies", "Posologies et administration", tabPoso(f) + sousTitre("Administration") + ul(f.adm) + specs(f.admS)],
      ["ci", "Contre-indications", listeContreIndications(f.ci || []) + specs(f.ciS, texteRisque)],
      ["interactions", "Interactions", (f.inter.length ? listeInteractions(f.inter) : `<p class="small">Pas d'interaction notable retenue pour la classe.</p>`) + (f.interS.length ? sousTitre("Propres à une molécule") + specs(f.interS, texteRisque) : "") + legendeVidal()],
      ["grossesse", "Grossesse et allaitement", risquesGrossesse({ g: g[0], gTexte: g[1], a: g[2], aTexte: g[3] }, f.id)],
      ["ei", "Effets indésirables", sousTitre("De la classe") + ul(f.ei) + (f.eiG.length ? sousTitre("Graves") + `<div class="graves">${ulf(f.eiG)}</div>` : "") + (f.eiS.length ? sousTitre("Propres à une molécule") + specs(f.eiS) : "")],
      ["surveillance", "Surveillance", ul(f.surv) + specs(f.survS)],
      ["cinetique", "Cinétique", (ul(f.cin) + specs(f.cinS)) || `<p class="small">Rien de particulier à retenir.</p>`]
    ];
    if (f.asso.length) secs.push(["asso", "Associations fixes", ulf(f.asso)]);
    return `<section class="fsec mols0" id="f-molecules"><h2>Molécules de la classe</h2>${tabMols(f)}${f.mols.some((x) => x[2]) ? "" : `<p class="small">Aucune prodrogue dans cette classe.</p>`}</section>
    <div class="wrap sommaire">${secs.map(([s, t]) => `<button class="chip" data-a="saut" data-s="${s}">${t}</button>`).join("")}</div>
    ${reflexeBox(f.refl)}
    ${vigilance(f.id)}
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
        ${cas.map(({p, subject}) => `<article class="stack"><h3><mark>${esc(p.titre)}</mark></h3><div>${grav(p.niveau, true)}</div>${p.mecanisme?.length ? ulf(p.mecanisme) : ""}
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
        return lignes.length ? `<section class="fsec"><h2>${titre}</h2>${specs(lignes, texteRisque)}</section>` : "";
      }).join("")}`;
  }
  function detailsMolecules(f, selected = false) {
    const membres = (membresParClasse.get(f.id) || []).filter(item => (item.name === S.hl) === selected);
    if (!membres.length) return "";
    return `<section class="fsec stack"><h2>${selected ? "Médicament recherché" : "Points propres aux molécules"}</h2>
      ${membres.map(item => {
        const med = D.DRUGS[item.drug], notice = noticesExercices[item.key], summary = FICHES_INDIVIDUELLES[item.key];
        const presentations = presentationsMedicament(item, false);
        const fiches = [summary, notice].filter(Boolean);
        return `<details class="card stack" ${S.hl === item.name ? "open" : ""}><summary>${esc(item.name)}</summary>
          <div class="stack">${med ? fiche(item.drug) : ""}
          ${item.product ? encartProduits([item.product]) : ""}
          ${renvoisNeuropsyPh3(item)}
          ${risquesMedicament(item, med, fiches)}
          ${fiches.map(data => `<section class="stack">${data.brand ? `<h3>${esc(data.brand)}</h3>` : ""}
            ${dlf(data.points.filter(([titre]) => !/grossesse|allaitement|fertilit[ée]/i.test(titre)), texteRisque)}${data.url ? `<p><a href="${esc(data.url)}" target="_blank" rel="noopener">RCP ou notice</a></p>` : ""}</section>`).join("")}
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
        else if (terms.some(matches) || [FICHES_INDIVIDUELLES[item.key], noticesExercices[item.key]].some(fiche=>fiche?.points?.some(([t,v])=>/^indication/i.test(t)&&matches(v)))) hits.add(item.name);
      }
      return hits.size || primary.length || matches([f.nom,f.sous,f.ind,f.indS,...(f.drugs||[]).map(id=>D.DRUGS[id]?.complet?.indications)].flat(3).filter(Boolean).join(" "))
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
  const entrainement = (ids) => D.ORDOS.filter((o) => o.lignes.some((l) => ids.includes(l.drug))).map((o) => `<button class="chip" data-a="ordo-open" data-id="${o.id}">Ordonnance : ${esc(o.titre)}</button>`).concat(D.CAS.filter((c) => c.drugs.some((d) => ids.includes(d))).map((c) => `<button class="chip" data-a="cas-open" data-id="${c.id}">Cas : ${esc(titreCas(c))}</button>`));
  function vMeds() {
    if (S.cls) {
      const f = FI[S.cls], ou = entrainement(f.drugs), nc = toutesCartes().filter((x) => f.drugs.includes(x.drug)).length;
      const spe = (D.SPE.find((x) => x[0] === f.spe) || [0, ""])[1];
      return `<div>${retour("cls-close", "Médicaments")}<h1>${esc(f.nom)}</h1><p class="muted">${esc(spe)}${f.sous ? " · " + esc(f.sous) : ""}</p></div>
      ${nc ? `<button class="btn block" data-a="cartes-cls" data-id="${f.id}">${ic("cartes").replace("<svg", '<svg width="18" height="18" style="vertical-align:-3px"')} Cartes liées (${nc})</button>` : ""}
      
      ${S.hl ? detailsMolecules(f, true) : ""}
      ${comparateur(f)}${f.nouvelle ? ficheClasseAjoutee(f) : ficheClasse(f)}
      ${rappelsCorrections(f)}${detailsMolecules(f)}${ou.length ? `<section class="stack"><h3>Pour s'entraîner</h3><div class="wrap">${ou.join("")}</div></section>` : ""}`;
    }
    return `<header><h1>Médicaments</h1></header>
    <input type="search" id="recherche" data-i="med-q" placeholder="Classe, molécule, marque ou indication…" value="${esc(S.q)}" aria-label="Rechercher une classe, une molécule ou un nom commercial">
    <div class="stack" id="liste-meds">${medsListe()}</div>`;
  }

  /* ---------- Révisions ---------- */
  const fmtJ = (n) => (n <= 0 ? "ce jour" : n === 1 ? "1 jour" : n < 30 ? n + " jours" : Math.round(n / 30) + " mois");
  function vRev() {
    const r = S.rev;
    const retour = r.fiche ? "Fiche" : r.douleur ? "Cartes" : r.seul ? "À revoir" : "Accueil";
    const ecrire = `<label class="stack" for="rev-reponse">Ta réponse (facultatif)<textarea id="rev-reponse" data-i="rev-reponse" rows="3" placeholder="Écris les mots-clés ou réponds à voix haute.">${esc(r.reponse)}</textarea></label>`;
    const maReponse = r.reponse?.trim() ? `<p class="copie-texte"><b>Ta réponse</b><br>${esc(r.reponse)}</p>` : "";
    const barre=r.file.length?`<div class="rev-bar" aria-hidden="true"><i style="width:${100*r.fait/(r.fait+r.file.length)}%"></i></div>`:"";
    const tete = `<div><button class="back" data-a="rev-close">${ic("retour").replace("<svg", '<svg width="18" height="18"')} ${retour}</button><h1>${r.libelle ? esc(r.libelle) : r.daily && r.seul ? "Mes erreurs" : r.daily ? "Séance du jour" : r.douleur ? (themesDouleur[r.douleur]?.[0] || "Pièges de dispensation") : "Révisions"}</h1>${barre}</div>`;
    if (!r.file.length) return `${tete}<section class="card stack"><h2>${r.fait ? "Séance terminée" : "Rien à réviser aujourd'hui"}</h2><p class="muted">${r.fait ? `${r.fait} réponse${r.fait > 1 ? "s" : ""} enregistrée${r.fait > 1 ? "s" : ""}. Les cartes reviendront au bon moment.` : "Les prochaines cartes arriveront à leur date."}</p></section><button class="btn block" data-a="rev-close">Retour · ${retour}</button>`;
    const current = r.file[0];
    if (r.daily && current.startsWith("pec:")) {
      const card = pecRecallCatalog().cards.get(current.slice(4));
      const intervals = r.round?.includes(current)?[PEC_DAY,PEC_DAY,PEC_DAY,PEC_DAY]:pecIntervals(store.pecRecall?.[card.id]);
      const chemin=[...new Set(card.path)].filter(t=>t!==card.title&&t!=="Restituer avant de relire");
      const question=card.title.endsWith("?")||!card.path.includes(card.title)?card.title:card.title+" · Que dois-tu retenir pour le comptoir ?";
      return `${tete}<p class="muted">${r.fait + 1} / ${r.fait + r.file.length} · ${esc(chemin.join(" › "))}</p>
        <section class="flash"><p class="q">${esc(question)}</p>${r.montre ? `<div class="r pec-content">${maReponse}${pecRecallAnswer(card)}</div>` : ""}</section>
        ${r.montre ? `<div class="notes4">${PEC_GRADES.map((label, grade) => `<button data-a="seance-pec-note" data-g="${grade}">${label}<span>${grade===0?libelleRetour(r,current):pecTimeLabel(intervals[grade])}</span></button>`).join("")}</div><button class="btn ghost block" data-a="maitrise">Je maîtrise</button>` :
          ecrire + '<button class="btn primary block" data-a="rev-montrer">Voir la réponse</button>'}`;
    }
    const c = toutesCartes().find((x) => x.id === current);
    if (!c) { r.file.shift(); return vRev(); }
    const pv = r.round?.includes(current)?[1,1,1,1]:C.FSRS.preview(store.cards[c.id], day()).map((n,i)=>espacement(c.id,i+1,n));
    return `${tete}<p class="muted">${r.daily ? `${r.fait + 1} / ${r.fait + r.file.length}` : `Encore ${r.file.length} carte${r.file.length > 1 ? "s" : ""}`} · ${c.miniOrdo ? "Mini-ordonnance" : esc(D.NOTIONS[c.notion] || "Mes cartes")}</p>
    <section class="flash"><p class="q">${esc(c.recto)}</p>${r.montre ? `<div class="r">${maReponse}${verso(c)}${c.sources?.length ? `<p class="small">${sources(c.sources)}</p>` : ""}${exempleOrdo(c)}</div>` : ""}</section>
    ${r.montre ? `<div class="notes4">${[["À revoir", 1], ["Difficile", 2], ["Correct", 3], ["Facile", 4]].map(([t, g]) => `<button data-a="rev-note" data-g="${g}">${t}<span>${g===1 ? libelleRetour(r,current) : fmtJ(pv[g-1])}</span></button>`).join("")}</div><button class="btn ghost block" data-a="maitrise">Je maîtrise</button><p class="small">À revoir si un point essentiel manque. Difficile si tu as hésité ou oublié un détail. Correct si tu as retrouvé les points clés. Facile si tu les as retrouvés sans hésiter. <button class="lien" data-a="carte-edit" data-id="${c.id}">Modifier cette carte</button></p>` : ecrire + '<button class="btn primary block" data-a="rev-montrer">Voir la réponse</button>'}`;
  }

  /* ---------- Cartes : parcourir, trier, modifier, ajouter ---------- */
  const etatCarte = (c) => {
    const k = store.cards[c.id];
    if (store.maitrise[c.id]) return { code:"ok", txt:"Maîtrisée", ord:1e9, d:0 };
    if (store.susp[c.id]) return { code: "susp", txt: "Suspendue", ord: 1e9, d: 0 };
    if (!k || !k.reps) return { code: "nouv", txt: "Nouvelle", ord: 1e8, d: 0 };
    const j = k.due - day();
    return { code: j <= 0 ? "due" : "appr", txt: j <= 0 ? "À réviser" : "Dans " + fmtJ(j), ord: j, d: k.d };
  };
  const ETATS = [["toutes", "Toutes"], ["due", "À réviser"], ["nouv", "Nouvelles"], ["appr", "Apprises"], ["ok", "Maîtrisées"], ["susp", "Suspendues"], ["perso", "Mes cartes"]];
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
  const themesDouleur = {
    ibu:["Ibuprofène",["aa6","aa7","aa8","aa11","aa13"]],
    opium:["Lamaline et Izalgi",["doselam","doseiza","aa2"]],
    tra:["Tramadol et Ixprim",["aa3","aa14","dosetra","doseix"]],
    cod:["Codéine et réglementation",["aa4","aa5","aa12"]],
    nef:["Néfopam",["aa9","aa10"]],
    ora:["Oramorph",["doseora"]]
  };
  const cartesDouleur = theme => cartesActives().filter(c => /^douleur-(ed|aa)-/.test(c.id) && (!theme || themesDouleur[theme][1].includes(c.notion))).map(c => c.id);
  function blocDouleur(){
    const ids=cartesDouleur();
    if (!ids.length) return "";
    return `<section class="card stack"><div class="stack" style="gap:4px"><h2>Douleur · Pièges de dispensation</h2><p class="small">ED de Cadot · Cumuls, contre-indications et erreurs de prise</p></div>
    <div class="wrap">${Object.entries(themesDouleur).map(([k,[nom]])=>{const n=cartesDouleur(k).length;return n?`<button class="chip" data-a="rev-douleur" data-theme="${k}">${nom} · ${n}</button>`:""}).join("")}</div>
    <button class="btn primary block" data-a="rev-douleur">Réviser les ${ids.length} cartes</button></section>`;
  }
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
      <div class="wrap"><button class="btn" data-a="maitrise" data-id="${c.id}">${store.maitrise[c.id]?"Remettre en révision":"Je maîtrise"}</button><button class="btn" data-a="carte-edit" data-id="${c.id}">Modifier</button><button class="btn" data-a="carte-susp" data-id="${c.id}">${store.susp[c.id] ? "Réactiver" : "Suspendre"}</button>${c.modifiee ? `<button class="btn ghost" data-a="carte-reset" data-id="${c.id}">Rétablir l'original</button>` : ""}${c.perso ? `<button class="btn ghost" data-a="carte-del">Supprimer</button>` : ""}</div>
      ${f.suppr ? `<p class="erreur" role="alert">Cette carte et son historique seront supprimés.</p><div class="row"><button class="btn primary" data-a="carte-del-ok" data-id="${c.id}">Supprimer</button><button class="btn ghost" data-a="carte-del-non">Annuler</button></div>` : ""}`;
    }
    const tris = [["echeance", "Échéance"], ["notion", "Notion"], ["medicament", "Médicament"], ["difficulte", "Difficulté"]];
    return `<header class="row"><div class="grow"><h1>Cartes</h1><p class="muted">Parcourir, modifier, ajouter.</p></div><button class="btn primary" data-a="carte-new">Nouvelle</button></header>
    ${blocDouleur()}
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
      const cas = casComptoir().filter(c => c.notion === notion && c.statut === "verifie");
      const alternative = ordos.find(o => o.id !== sujetRate && !dernier("ordo", o.id)) ||
        ordos.find(o => o.id !== sujetRate);
      const autreCas = cas.find(c => c.id !== casRate?.id && c.id !== copie?.sujet);
      const carte = carteRatee || cartesActives().find(c => c.notion === notion);
      const exercice = alternative ? [ "ordo-open", alternative.id, "Appliquer dans une ordonnance" ]
        : autreCas ? [ "cas-open", autreCas.id, "Appliquer dans un cas" ]
        : ordoRatee ? [ "ordo-open", ordoRatee.id, "Reprendre l’ordonnance" ]
        : casRate ? [ "cas-open", casRate.id, dossiersCliniques[casRate.id] ? "Reprendre le dossier clinique" : "Reprendre le cas" ]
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
    return `<header><button class="back" data-a="tab" data-t="accueil">‹ Accueil</button><h1>À revoir</h1></header>${carnet()}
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
  const VUES = [["ordos", "Analyse d'ordonnance"], ["clinique", "Cas cliniques"], ["courriers", EXO.courriers.nom], ["qroc", EXO.qroc.nom], ["depresc", EXO.depresc.nom], ["doses", EXO.doses.nom]];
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
    planning.completed(copie.sujet);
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
      <button class="card tap" data-plan="today"><span class="tile">${ic("examens")}</span><b class="grow">Mon planning</b>${ic("chevron")}</button>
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
          ${ENTRAINEMENT.groupes[mode].map(([groupe, ids],index) => {
            const visibles = mode === "ed" && S.epreuve.fiche ? ids.filter(id => examensDuCours(S.epreuve.fiche).includes(id)) : ids;
            return visibles.length ? `<section class="card stack"><h2>${esc(groupe)}</h2>${!active && visibles.length>1 ? `<button class="chip" data-a="blanc" data-i="${index}">Sujet au hasard</button>`:""}${visibles.map(entree).join("")}</section>` : "";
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
      : sujet.lignes ? reperesCorrectionOrdonnance(sujet) + problemes.map(p =>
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
  const planning = creerPlanning({
    app, state:()=>store, esc, ic, fiches:FICHES_COURS, ordos:D.ORDOS,
    savePlan:()=>{save();return stockageOk}, onPlan:()=>S.tab==="planning"&&!S.rev,
    open:target=>{
      if(target.startsWith("f/")){
        S.pecMode="cours";S.tab="fiches";S.rev=null;
        A["fiche-ouvrir"]({id:target.slice(2)});
      }else if(target.startsWith("o/")){
        const id=target.slice(2);
        A["ordo-open"]({id});
      }else if(["planning","examens","cas","ordonnances","cartes"].includes(target))A.tab({t:target});
    }
  });
  function vue() {
    if(S.tab==="planning" && !S.rev)return planning.view();
    if (S.rev) return vRev();
    if (S.tab === "ordonnances" && S.clinique && S.cas) return vCas();
    if (S.tab === "ordonnances" && S.cr) return vCourrier();
    if (S.tab === "ordonnances") return S.ordo ? (S.ordo.phase === "analyse" ? vOrdoAnalyse() : vOrdoCorrection()) : vOrdoListe();
    if (S.tab === "cas") return S.cas && !S.clinique ? vCas() : vCasListe();
    if (S.tab === "medicaments") return vMeds();
    if (S.tab === "fiches") return vFichesCours();
    if (S.tab === "cartes") return vCartes();
    if (S.tab === "progres") return vProgres();
    if (S.tab === "examens") return vExamens();
    return vAccueil();
  }
  function espacement(id,g,intervalle) {
    if(g<=2)return 1;
    const precedent=store.cards[id];
    if(g>=3 && precedent && store.reviews.findLast(r=>r.id===id)?.g>=3)
      intervalle=Math.max(intervalle,Math.ceil((precedent.due-precedent.last)*1.5));
    return Math.max(1,intervalle);
  }
  function tirerExercice(liste,kind) {
    const autres=liste.filter(x=>x.id!==store.dernierTirage?.[kind]);
    const pool=autres.length?autres:liste;
    const inedits=pool.filter(x=>!dernier(kind,x.id));
    const difficiles=pool.filter(x=>{const a=dernier(kind,x.id);return a && (a.score<a.max||a.horsGrille?.length);});
    let candidats=difficiles.length && (!inedits.length||Math.random()<0.4)?difficiles:inedits.length?inedits:pool;
    if(kind==="cas"){
      const cibles=candidats.filter(c=>prioriteCas(c.id));
      if(cibles.length&&Math.random()<0.7)candidats=cibles;
    }
    const id=candidats[Math.floor(Math.random()*candidats.length)].id;
    store.dernierTirage={...store.dernierTirage,[kind]:id}; save();
    return id;
  }
  const refs = ids => sources((Array.isArray(ids)?ids:[]).filter(k=>D.SRC[k]));
  function aideLigne(o,l) {
    const m=D.DRUGS[l.drug];
    if(!m) {
      const items=[...medsExercices.bySubject.get(o.id)||[]].filter(i=>i.uses.get(o.id)?.lines.some(a=>a.id===l.id));
      return items.map(i=>{
        const fiche=FICHES_INDIVIDUELLES[i.key]||noticesExercices[i.key];
        const f=FI[classeParMedicament.get(i.key)];
        const points=fiche?.points || [["Indications de la classe",f?.ind],["Vigilance de classe",f?.refl]].filter(([,v])=>v?.length).map(([k,v])=>[k,[v].flat().join(" · ")]);
        return `<details><summary>Repères · ${esc(i.name)}</summary>${points.length?dlf(points,texteRisque):""}
          ${fiche?.url?`<a href="${esc(fiche.url)}" target="_blank" rel="noopener">RCP ou notice</a>`:""}${lien("med-exercice",i.key,"Voir la fiche")}</details>`;
      }).join("");
    }
    const points=[["Indications possibles",m.complet?.indications],["Posologies de référence",m.poso],["Vigilance",m.alertes],["Conseil",m.conseils]].filter(([,v])=>v?.length);
    return points.length?`<details><summary>Repères · ${esc(m.dci)}</summary><p class="small">À confronter au terrain et à l’indication du patient.</p>${points.map(([k,v])=>`<strong>${k}</strong>${ulf([v].flat())}`).join("")}<p class="small">${esc(m.note||"")} ${refs(m.sources)}</p></details>`:"";
  }
  const lien = (a,id,t) => `<button class="chip" data-a="${a}" data-id="${esc(id)}">${esc(t)}</button>`;
  function questionDuCours(f) {
    const r=REPERES_COURS[f.id];
    const annales={"diabete-fagnoni":["o22"],anxiete:["o27"],"iatrogenie-onco":["o36"],"ph3-antiparkinsoniens":["o24","o26"],"ph3-antidepresseurs":["o21","o27"],"ph3-antipsychotiques":["o24"]};
    const sujets=ENTRAINEMENT.groupes.annales.flatMap(([label,ids])=>ids.filter(id=>f.id==="commentaire"||r?.[4].includes(id)||annales[f.id]?.includes(id)).map(id=>lien("annale",id,label+" · "+id)));
    return (r?`<section class="card stack"><p class="small">${esc(r[0])}</p><details><summary>${esc(r[1])}</summary><p>${fmt(r[2])}</p></details>
      <div class="wrap">${r[3].filter(id=>FI[id]).map(id=>lien("cls-open",id,FI[id].nom)).join("")}
      ${r[4].map(id=>lien("ordo-open",id,sujetPour(id).titre)).join("")}</div></section>`:"")+
      (sujets.length?`<details class="card"><summary>Déjà tombé en annales</summary><div class="wrap">${sujets.join("")}</div></details>`:"");
  }
  function comparateur(f) {
    const liens=FICHES_COURS.filter(x=>REPERES_COURS[x.id]?.[3].includes(f.id)).map(x=>lien("cours-lie",x.id,x.title)).join("");
    const autres=Object.values(FI).filter(x=>x.id!==f.id).sort((a,b)=>Number(b.spe===f.spe)-Number(a.spe===f.spe)||a.nom.localeCompare(b.nom,"fr"));
    const g=autres.find(x=>x.id===S.comparaison);
    const champs=[["Indications","ind"],["Mécanisme","meca"],["Contre-indications","ci"],["Interactions","inter"],["Surveillance","surv"],["Points à retenir","refl"]];
    const cellule=(x,k)=>{
      const principal=[x[k]||[]].flat(2).filter(t=>typeof t==="string").map(fmt).join("<br>");
      if(principal)return principal;
      const motif={ind:/^indication/i,ci:/^contre-indication/i,inter:/interaction/i,surv:/surveillance/i,refl:/^conseil/i}[k];
      return (membresParClasse.get(x.id)||[]).flatMap(i=>(FICHES_INDIVIDUELLES[i.key]||noticesExercices[i.key])?.points?.filter(([t])=>motif?.test(t)).map(([,v])=>`<b>${esc(i.name)}</b> · ${fmt(v)}`)||[]).join("<br>")||"Non renseigné";
    };
    return `<div class="wrap">${liens}</div><details class="card" ${g?"open":""}><summary>Comparer deux classes</summary>
      <select style="width:100%" data-i="comparer" aria-label="Seconde classe"><option value="">Choisir une classe</option>${autres.map(x=>`<option value="${x.id}" ${x===g?"selected":""}>${esc(x.nom)}</option>`).join("")}</select>
      ${g?`<table style="width:100%;table-layout:fixed;overflow-wrap:anywhere;text-align:left"><thead><tr>${[f,g].map(x=>`<th>${esc(x.nom)}</th>`).join("")}</tr></thead><tbody>
      ${champs.map(([titre,k])=>`<tr><th colspan="2">${titre}</th></tr><tr>${[f,g].map(x=>`<td style="vertical-align:top">${cellule(x,k)}</td>`).join("")}</tr>`).join("")}
      <tr>${[f,g].map(x=>`<td class="small">${esc(x.note||"")} ${refs(x.sources)}</td>`).join("")}</tr></tbody></table>`:""}</details>`;
  }
  function planExamen(e,j) {
    const n=Math.floor(Date.parse(e.date)/86400000)-j;
    const fiche=FICHES_COURS.find(x=>x.id===e.fiche);
    const erreurs=erreursCartes();
    const cible=fiche && examensDuCours(fiche.id).length;
    const t=n===0?"Jour J · Relire les points clés":n<=2?"Reprendre les erreurs et les conseils au patient":n<=7?"Faire un sujet chronométré puis corriger ses oublis":"Réviser le cours puis appliquer sur un cas";
    return `<details class="card"><summary>${n?"J−"+n+" · ":""}${t}</summary><div class="wrap">
      ${fiche?lien("cours-lie",fiche.id,fiche.title):""}
      ${erreurs.length?lien("erreurs","","Mes cartes difficiles"):""}
      ${cible?lien("cours-examens",fiche.id,"Sujets du cours"):""}
      ${e.format && e.format!=="autre"?lien("simulation",e.format,"Entraînement · "+EXAM_FORMATS.get(e.format)):lien("simulation","annales","Choisir une annale")}
      ${n>0&&n<=7?lien("blanc-examen",e.id,"Tirer un sujet blanc"):""}</div></details>`;
  }
  function erreursCartes(){
    const dernierAvis=new Map(store.reviews.map(r=>[r.id,r]));
    const items=cartesActives().filter(c=>dernierAvis.get(c.id)?.g<=2).map(c=>({id:c.id,t:c.recto,jour:dernierAvis.get(c.id).day,du:store.cards[c.id]?.due,html:()=>verso(c)+" "+refs(c.sources)}));
    const pec=pecRecallCatalog().cards;
    for(const [id,r] of Object.entries(store.pecRecall||{})){
      const c=pec.get(id);
      if(c&&r?.grade<2&&!store.maitrise["pec:"+id]) items.push({id:"pec:"+id,t:c.title,jour:Math.floor(r.updated/86400000),du:Math.floor(r.due/86400000),html:()=>pecRecallAnswer(c)});
    }
    return items.sort((a,b)=>b.jour-a.jour);
  }
  function carnet(){
    const cartes=erreursCartes();
    const lignes=[];
    function ajout(t,j,html,bouton,du){
      const date=d=>Number.isFinite(d)?dateEssai.format(d*86400000):"";
      lignes.push({j,bloc:`<details class="card"><summary>${esc(t)}</summary><p class="small">${date(j)}${Number.isFinite(du)?" · Révision conseillée "+date(du):""}</p>${html}<div class="wrap">${bouton}</div></details>`});
    }
    for(const c of cartes) ajout(c.t,c.jour,c.html(),lien("erreur-carte",c.id,"Réessayer"),c.du);
    const probleme=p=>`<h3>${fmt(p.titre)}</h3><p>${fmt(p.conduite)}</p>${ulf(p.mecanisme||[])}<p class="small">${statut(p.statut)} ${esc(p.note)} ${refs(p.sources)}</p>`;
    for(const a of new Map(store.attempts.map(x=>[x.kind+":"+x.id,x])).values()){
      if((a.score>=a.max&&!a.horsGrille?.length)||!essaiDisponible(store,a)) continue;
      const ex=Object.entries(EXO).find(([,e])=>e.kind===a.kind);
      const x=ex?ex[1].liste().find(x=>x.id===a.id):a.kind==="dose"?D.DOSES.find(x=>x.id===a.id):sujetPour(a.id);
      if(!x) continue;
      let html="";
      if(a.kind==="cas"){
        const bon=x.options.find(o=>o.correct),choix=x.options.find(o=>o.id===a.choix);
        const oublis=x.questions.filter(q=>a.oublis?.includes(q.id));
        html=(a.proposition?"<p>Ta proposition · "+esc(a.proposition)+"</p>":"")+(oublis.length?"<b>Questions oubliées</b>"+ulf(oublis.map(q=>q.q)):"")+
          (choix&&!choix.correct?`<p>${fmt(choix.texte)} — ${fmt(choix.pourquoi)}</p>`:"")+`<p>${fmt(x.hypothese.attendu)}</p><p>${fmt(bon.texte)} · ${fmt(bon.pourquoi)}</p><p class="small">${statut(x.statut)} ${esc(x.note)} ${refs(x.sources)}</p>`;
      } else if(a.kind==="ordo"){
        html=x.problemes.map((p,i)=>{const d=a.details?.[i];return d?.score===d?.max && d?"":probleme(p);}).join("");
        if(a.horsGrille?.length) html+=`<p>Hors corrigé · ${a.horsGrille.map(id=>esc(x.lignes.find(l=>l.id===id)?.libelle||"")).join(", ")}</p>`;
        if(!x.problemes.length) html+=ulf(x.sansProbleme)+refs(x.sources);
      } else html=ulf([x.etapes||x.modele||[]].flat())+refs(x.sources||x.src);
      ajout(x.titre,a.day,html,lien("refaire",a.kind+"|"+a.id,"Refaire l’exercice"),a.day+1);
    }
    for(const [id,c] of Object.entries(simulations().copies)){
      const x=sujetPour(c.sujet),points=Object.entries(c.relecture||{}).filter(([,v])=>v.manque);
      if(!x||!points.length) continue;
      ajout(x.titre,c.jour??Math.floor(c.fin/86400000),points.map(([k,v])=>{const p=x.problemes?.find(p=>p.id===k);return p?probleme(p):esc(D.NOTIONS[v.notion]||"Décision à revoir");}).join(""),lien("epreuve-copie",id,"Relire ma copie"));
    }
    const masquees=Object.keys(store.maitrise).filter(id=>id.startsWith("pec:")&&store.maitrise[id]);
    return `<details class="card"><summary>Carnet d’erreurs (${lignes.length})</summary><div class="stack">
    ${cartes.length?lien("erreurs","","Réviser mes erreurs · "+cartes.length+" cartes"):""}
    ${lignes.sort((a,b)=>b.j-a.j).map(x=>x.bloc).join("")||"Aucune erreur en attente."}
    ${masquees.map(id=>lien("maitrise",id,"Réactiver · "+(pecRecallCatalog().cards.get(id.slice(4))?.title||"Carte PEC"))).join("")}</div></details>`;
  }
  const cleBrouillon="officina.exercice.v1";
  function identifiant(k,x){
    return k==="rev"?"rev:"+(x.journee?"jour":x.seul?"erreurs":x.douleur?"douleur":x.fiche||x.libelle||"libre")
      :[k,x.t||"",x.id].join(":");
  }
  function lireBrouillons(){
    try{
      const data=JSON.parse(localStorage.getItem(cleBrouillon));
      return (Array.isArray(data)?data:data?.k?[data]:[]).filter(b=>b?.x&&b.k);
    }catch{return []}
  }
  function ecrireBrouillons(list){
    try{
      if(!list.length)localStorage.removeItem(cleBrouillon);
      else localStorage.setItem(cleBrouillon,JSON.stringify(list));
    }catch{stockageOk=false}
  }
  function oublier(key){
    ecrireBrouillons(key?lireBrouillons().filter(b=>identifiant(b.k,b.x)!==key):[]);
  }
  function memoriser(){
    const k=S.rev?"rev":S.tab==="cas"&&!S.clinique?"cas":S.tab==="ordonnances"?S.clinique?"cas":S.cr?"cr":S.ordo?"ordo":S.ordoVue==="doses"?"dose":"":"";
    const x=S[k];
    if(!x)return;
    const key=identifiant(k,x);
    if(x.saved||x.fait===true||x.file?.length===0)return oublier(key);
    if(k==="rev"&&x.journee&&x.day!==day())return;
    const others=lireBrouillons().filter(b=>identifiant(b.k,b.x)!==key&&!(b.x.journee&&b.x.day!==day()));
    ecrireBrouillons([{k,x:{...x,cor:undefined}},...others]);
  }
  function brouillons(){
    const valid=[];
    for(const {k,x} of lireBrouillons()){
      if(k==="rev"&&Array.isArray(x.file)){
        if(x.journee&&(x.day!==day()||!store.dailyPlan?.file?.length))continue;
        const old=x.file[0];
        x.file=x.file.filter(id=>typeof id==="string"&&questionActive(id));
        if(old!==x.file[0]){x.reponse="";x.montre=false}
        if(!x.file.length)continue;
      }else if(!(k==="cas"&&D.CAS.some(c=>c.id===x.id)||k==="ordo"&&D.ORDOS.some(o=>o.id===x.id)||k==="dose"&&D.DOSES.some(d=>d.id===x.id)||k==="cr"&&EXO[x.t]?.liste().some(c=>c.id===x.id)))continue;
      valid.push({k,x,key:identifiant(k,x)});
    }
    return valid;
  }
  function brouillon(key){return brouillons().find(b=>!key||key===b.key)}
  function reprendreLocal(){
    const list=brouillons().filter(b=>!b.x.journee);
    const ligne=({k,x,key})=>{
      const label=({rev:x.libelle||"Cartes",cas:"Cas",ordo:"Ordonnance",dose:"Calcul",cr:"Rédaction"})[k];
      const nom=x.aveugle||x.mystere?"Sujet mystère":k==="ordo"?D.ORDOS.find(o=>o.id===x.id)?.titre:k==="cas"?D.CAS.find(c=>c.id===x.id)?.titre:FICHES_COURS.find(c=>c.id===x.fiche)?.title;
      return '<div class="row"><button class="btn grow draft" data-a="reprendre" data-key="'+esc(key)+'">Reprendre · '+esc(label)+(nom?'<small>'+esc(nom)+'</small>':'')+'</button><button class="chip" data-a="oublier" data-key="'+esc(key)+'">Abandonner</button></div>';
    };
    return !list.length?"":ligne(list[0])+(list.length>1?'<details class="stack"><summary>Autres brouillons ('+(list.length-1)+')</summary>'+list.slice(1).map(ligne).join("")+'</details>':"");
  }

  function render(haut) {
    memoriser();
    const home = S.tab === "accueil" && !S.rev;
    if (home && !homeVisible) autreReflexe();
    homeVisible = home;
    app.innerHTML = `<main id="contenu" tabindex="-1">${vue()}</main><nav class="tabs" aria-label="Sections">${TABS.map((t) => `<button data-a="tab" data-t="${t}" ${(S.tab === t || S.tab==="planning" && t==="examens") && !S.rev ? 'aria-current="page"' : ""}>${ic(t)}${TAB_LABEL[t]}</button>`).join("")}</nav>`;
    if (haut) window.scrollTo(0, 0);
  }
  // Un cycle local indépendant des notes et de la sauvegarde de progression.
  const pool = [...new Map(Object.values(FI).flatMap(f =>
    (f.refl || []).filter(Boolean).map(t => [norm(t.trim()), {fiche:f.id, t}]))).values()];
  const cycleKey = "officina.reflexes.v1";
  let cycle = {};
  function autreReflexe() {
    if (!pool.length) return;
    try { cycle = JSON.parse(localStorage.getItem(cycleKey)) || cycle; } catch {}
    if (cycle.size !== pool.length || !Array.isArray(cycle.left) || !cycle.left.length ||
        !cycle.left.every(i => Number.isInteger(i) && pool[i])) {
      cycle = {size:pool.length, last:cycle.last, left:pool.map((_, i) => i)};
    }
    const last = pool[cycle.last];
    let choices = cycle.left.filter(i => pool[i].fiche !== last?.fiche);
    if (!choices.length) choices = cycle.left;
    S.refl = cycle.last = choices[Math.floor(Math.random() * choices.length)];
    cycle.left.splice(cycle.left.indexOf(S.refl), 1);
    try { localStorage.setItem(cycleKey, JSON.stringify(cycle)); } catch {}
  }
  let homeVisible = false;
  function refreshHome() {
    if (!homeVisible) return;
    autreReflexe();
    const card = app.querySelector(".home-reflex");
    if (card) card.outerHTML = homeReflex();
  }
  let dateAccueil=day();
  function actualiserJour(){
    if(day()===dateAccueil)return;
    dateAccueil=day();
    if(homeVisible)render();
  }
  window.addEventListener("focus",actualiserJour);
  document.addEventListener?.("visibilitychange",actualiserJour);
  setInterval(actualiserJour,30000);
  let suspended = false;
  window.addEventListener("pagehide", () => { suspended = true; });
  window.addEventListener("pageshow", e => {
    if (e.persisted && suspended && !document.hidden) { suspended = false; refreshHome(); }
  });
  document.addEventListener?.("visibilitychange", () => {
    if (document.hidden) suspended = true;
    else if (suspended) { suspended = false; refreshHome(); }
  });
  const aller = (tab) => { if (tab !== "ordonnances" && S.clinique) { S.clinique = false; S.cas = null; } S.tab = tab; S.rev = null; try { if (location.hash !== "#" + tab) location.hash = tab; } catch (e) { /* cadre sans accès à l'adresse */ } };
  const draftVide = () => ({ cat: null, sfpc: null, inter: null, partenaires: [], priorite: null, note: "" });

  function finirCarteRevision() {
    S.rev.montre = false;
    S.rev.reponse = "";
    S.rev.fait++;
    if(S.rev.journee && S.rev.day===day()){
      const {day:date,file,fait,initial,round}=S.rev;
      store.dailyPlan={day:date,file:file.slice(),fait,initial,round};
    }
    marquerJour(); save(); render(true);
  }

  /* ---------- Actions ---------- */
  const A = {
    "reprendre":(d={})=>{
      const b=brouillon(d.key); if(!b)return;
      const {k,x}=b;
      S.cas=S.ordo=S.cr=S.dose=null;
      S.clinique=k==="cas"&&!!dossiersCliniques[x.id];
      aller(k==="rev"?S.tab:k==="cas"&&!S.clinique?"cas":"ordonnances");
      S.ordoVue=S.clinique?"clinique":k==="cr"?x.t:k==="dose"?"doses":"ordos";
      S[k]=x;
      if(k==="ordo"&&x.phase==="correction") x.cor=C.corrigerOrdo(ordoCourante(),x.flags);
      render(true);
    },
    "oublier":d=>{
      const b=brouillon(d.key);
      if(!b||!confirm("Supprimer ce brouillon ?"))return;
      oublier(b.key);
      if(S[b.k]&&identifiant(b.k,S[b.k])===b.key)S[b.k]=null;
      if(!S.cas)S.clinique=false;
      render();
    },
    "maitrise":d=>{
      const id=d.id||S.rev?.file[0]; if(!id)return;
      if(store.maitrise[id]) delete store.maitrise[id];
      else {store.maitrise[id]=true; delete store.susp[id];}
      if(!d.id){S.rev.file.shift();finirCarteRevision();}else{save();render();}
    },
    "mystere":()=>A["cas-open"]({id:tirerExercice(casComptoir(),"cas"),mystere:true}),
    "tirage-ordo":()=>A["ordo-open"]({id:tirerExercice(Math.random()<0.2?CAS_SANS_ANOMALIE:DATA.ORDOS,"ordo"),aveugle:true}),
    "cours-lie":d=>{aller("fiches");A["fiche-ouvrir"](d);},
    "simulation":d=>{aller("examens");A["exam-pratiquer"]({v:d.id==="autre"?"annales":d.id});},
    "annale":d=>{aller("examens");A["epreuve-mode"]({mode:"annales"});A["epreuve-choix"](d);},
    "blanc-examen":d=>{
      const e=exams().find(x=>x.id===d.id);if(!e)return;
      if(e.format==="cas")return A.mystere();
      if(e.format==="ordos")return A["tirage-ordo"]();
      if(["doses","courriers","qroc"].includes(e.format)){
        const pool=e.format==="doses"?D.DOSES:EXO[e.format].liste();
        return A.refaire({id:(e.format==="doses"?"dose":EXO[e.format].kind)+"|"+pool[Math.floor(Math.random()*pool.length)].id});
      }
      aller("examens");
      const ids=examensDuCours(e.fiche);
      const mode=e.format==="oral"?"oral":e.format==="ed"||ids.length&&e.format!=="annales"?"ed":"annales";
      A["epreuve-mode"]({mode});
      if(mode==="oral")return A["epreuve-tirage"]();
      const pool=mode==="ed"&&ids.length?ids:ENTRAINEMENT.groupes[mode].flatMap(([,ids])=>ids);
      const difficulte=pool.filter(id=>Object.values(simulations().copies[cleCopie(mode,id)]?.relecture||{}).some(p=>p.manque));
      const nouveaux=pool.filter(id=>!simulations().copies[cleCopie(mode,id)]);
      const choix=difficulte.length?difficulte:nouveaux.length?nouveaux:pool;
      A["epreuve-choix"]({id:choix[Math.floor(Math.random()*choix.length)]});
    },
    "blanc":d=>{
      const {mode,fiche}=S.epreuve;
      const ids=ENTRAINEMENT.groupes[mode][d.i][1].filter(id=>mode!=="ed"||!fiche||examensDuCours(fiche).includes(id));
      const priorite=ids.filter(id=>{const c=simulations().copies[cleCopie(mode,id)];return !c||Object.values(c.relecture||{}).some(p=>p.manque);});
      const pool=priorite.length?priorite:ids;
      A["epreuve-choix"]({id:pool[Math.floor(Math.random()*pool.length)]});
    },
    "erreurs":()=>{S.rev={file:erreursCartes().map(c=>c.id),daily:true,seul:true,montre:false,fait:0};render(true);},
    "erreur-carte":d=>{S.rev={file:[d.id],daily:true,seul:true,montre:false,fait:0};render(true);},
    "refaire":d=>{
      const [kind,id]=d.id.split("|");
      S.ordo=S.cr=S.dose=S.cas=null; S.clinique=false; S.ordoVue="ordos";
      const t=Object.keys(EXO).find(t=>EXO[t].kind===kind);
      A[t?"cr-open":kind+"-open"]({id,t});
    },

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
      if (d.t === "accueil") homeVisible = false;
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
      if (pratiquesPEC[d.cible]) {
        const cible=document.getElementById("pec-cas-"+d.cible);
        if(cible){ cible.open=true; requestAnimationFrame(()=>cible.scrollIntoView({block:"start"})); }
      }
    },
    "retour-correction":()=>{ S.tab="cas"; S.ficheCours=null; history.replaceState(null,"","#cas"); render(true); },
    filtre: (d) => { S.filtre.niveau = +d.n; render(); },
    dom: (d) => { S.filtre.dom = d.n || null; render(); },
    "ordo-vue": (d) => { S.ordoVue = d.v; S.dose = null; render(true); },
    "cr-open": (d) => { const t = d.t || "courriers";
      const b=brouillon("cr:"+t+":"+d.id);if(b)return A.reprendre({key:b.key});
      S.ordo=S.dose=null;aller("ordonnances"); S.ordoVue = t; S.cr = { t, id: d.id, phase: "redaction", txt: "", coche: {}, err: "", saved: false }; render(true); },
    "dose-open": (d) => {
      const b=brouillon("dose::"+d.id);if(b)return A.reprendre({key:b.key});
      S.cr=S.ordo=null;aller("ordonnances"); S.ordoVue = "doses"; S.dose = { id: d.id, val: "", fait: false, err: "" }; render(true); },
    "dose-close": () => { memoriser(); S.dose = null; render(true); },
    "dose-ok": () => {
      const x = D.DOSES.find((y) => y.id === S.dose.id), v = nombre(S.dose.val);
      if (v === null) { S.dose.err = "Entrez un nombre (la virgule est acceptée)."; return render(); }
      const bon = Math.abs(v - x.r) <= x.tol ? 1 : 0;
      store.attempts.push({ kind: "dose", id: x.id, day: day(), score: bon, max: 1, val: v, details: [{ notion: "dose-calcul", score: bon, max: 1, trouve: !!bon }] });
      marquerJour(); save(); S.dose.fait = true; S.dose.err = ""; render(true);
    },
    "cr-close": () => { memoriser(); S.cr = null; render(true); },
    "cr-voir": () => { if (S.cr.txt.trim().length < (S.cr.t === "qroc" ? 15 : 40)) { S.cr.err = "Écrivez votre réponse avant de voir la correction."; return render(); } S.cr.err = ""; S.cr.phase = "correction"; render(true); },
    "cr-crit": (d) => { if (S.cr.saved) return; S.cr.coche[d.c] = !S.cr.coche[d.c]; S.cr.err = ""; render(); },
    "cr-save": () => {
      const c = crCourant(), crit = crCriteres(c), score = crit.filter(([id]) => S.cr.coche[id]).length;
      const e = EXO[S.cr.t];
      store.attempts.push({ kind: e.kind, id: c.id, day: day(), score, max: crit.length, txt: S.cr.txt, details: [{ notion: e.notion(c), score, max: crit.length, trouve: score / crit.length >= 0.7 }] });
      marquerJour(); save(); S.cr.saved = true; render();
    },
    "ordo-open": (d) => {
      const b=brouillon("ordo::"+d.id);if(b)return A.reprendre({key:b.key});
      S.ordoVue="ordos";S.clinique = false; S.cr = null; aller("ordonnances"); S.ordo = { id: d.id, aveugle:!!d.aveugle, phase: "analyse", flags: [], ouvert: null, draft: draftVide(), err: "", auto: {}, saved: false, confirmVide: false }; render(true); },
    "ordo-close": () => { memoriser(); S.ordo = null; render(true); },
    "ligne-open": (d) => {
      const x=S.ordo;x.brouillons??={};
      if(x.ouvert)x.brouillons[x.ouvert]=x.draft;
      x.ouvert=x.ouvert===d.l?null:d.l;
      x.draft=x.brouillons[x.ouvert]||draftVide(); S.ordo.err = ""; S.ordo.confirmVide = false; render(); },
    "ligne-close": () => { if(S.ordo.ouvert)(S.ordo.brouillons??={})[S.ordo.ouvert]=S.ordo.draft; S.ordo.ouvert = null; S.ordo.err = ""; render(); },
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
      if(S.ordo.brouillons)delete S.ordo.brouillons[d.l];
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
      store.attempts.push({ kind: "ordo", id: S.ordo.id, horsGrille:S.ordo.cor.nonAttendus.map(f=>f.ligne), day: day(), score: sc.score, max: sc.max, details: sc.details });
      planning.completed(S.ordo.id);
      marquerJour(); save(); S.ordo.saved = true; S.ordo.err = ""; render();
    },
    "archives-pec": () => {
      store.anciensCasActifs = !store.anciensCasActifs;
      Object.assign(S.filtre, { cours: "", theme: "", rechercheCas: "" });
      save();
      render(true);
    },
    "cas-open": (d) => {
      if (!casDisponible(store, d.id)) return;
      const b=brouillon("cas::"+d.id);if(b)return A.reprendre({key:b.key});
      S.clinique = Boolean(dossiersCliniques[d.id]);
      if (S.clinique && !d.retour) {
        S.ordoVue = "clinique";
        S.ordo = null;
        S.cr = null;
      }
      aller(S.clinique ? "ordonnances" : "cas");
      S.cas = { id: d.id, mystere:!!d.mystere, retourDossier: d.retour === "dossier", etape: 1, posees: [], hyp: "", option: null, hypAuto: null, err: "", saved: false }; render(true); },
    "cas-close": () => { memoriser(); S.clinique = false; S.cas = null; render(true); },
    "cas-suite":()=>{S.cas.etape=2;S.cas.err="";render(true);},
    "cas-equivalence":d=>{S.cas.equivalence=d.v;S.cas.err="";render();},
    "cas-q": (d) => { if (!S.cas.posees.includes(d.q)) S.cas.posees.push(d.q); S.cas.err = ""; render(); },
    "cas-opt": (d) => { S.cas.option = d.o; S.cas.err = ""; render(); },
    "cas-auto": (d) => { S.cas.hypAuto = d.v; S.cas.err = ""; render(); },
    "cas-next": () => {
      const k = S.cas;
      if (k.etape === 2 && !k.posees.length) { k.err = "Posez au moins une question avant de continuer."; return render(); }
      if (k.etape === 3 && !k.hyp.trim()) { k.err = "Écrivez votre hypothèse, même en quelques mots."; return render(); }
      if(k.etape===4&&k.option==="autre"&&!k.proposition?.trim()){k.err="Indique ta proposition et justifie-la avant de comparer.";return render();}
      if (k.etape === 4 && !k.option) { k.err = "Choisissez une décision."; return render(); }
      k.err = ""; k.etape++; render(true);
    },
    "cas-save": () => {
      const k = S.cas;
      if (!k.hypAuto) { k.err = "Évaluez votre hypothèse avant d'enregistrer."; return render(); }
      if(k.option==="autre"&&!k.equivalence){k.err="Compare ta conduite avec la réponse de référence.";return render();}
      const sc=scoreEntretien(casCourant(),k);
      store.attempts.push({ kind: "cas", id: k.id, oublis:casCourant().questions.filter(q=>q.attendue&&!k.posees.includes(q.id)).map(q=>q.id), choix:k.option,proposition:k.proposition,equivalence:k.equivalence, day: day(), score: sc.score, max: sc.max, details: sc.details });
      marquerJour(); save(); k.saved = true; k.err = ""; render();
    },
    "ph3-agrandir": (d) => {
      const image = ph3Images[d.id];
      if (!image && ["https:", "http:"].includes(location.protocol) && NEUROPSY_PH3.maps.some(map => map.asset === d.id)) {
        window.open("assets/ph3/" + d.id + ".webp", "_blank", "noopener");
        return;
      }
      if (!image) return;
      const bytes = Uint8Array.from(atob(image.split(",")[1]), c => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], {type:"image/webp"}));
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    "ph3-repere": (d) => {
      const id = "ph3-repere-" + cleMedicament(d.id).replaceAll(" ", "-");
      const card = document.getElementById(id);
      if (!card) return;
      card.open = true;
      card.querySelector("summary")?.focus({ preventScroll: true });
      card.scrollIntoView({ block: "start" });
    },
    "ph3-medicament": (d) => {
      const item = medsExercices.catalog.get(cleMedicament(d.id));
      if (item && FI[classeParMedicament.get(item.key)]) {
        A["med-exercice"]({ id: item.key });
      } else {
        aller("medicaments"); S.cls = null; S.hl = null; S.q = d.id; render(true);
      }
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
    "cls-close": () => { S.cls = null; S.hl = null; S.comparaison=null; render(true); },
    "cartes-cls": (d) => { aller("cartes"); Object.assign(S.cartes, { drug: "cls:" + d.id, etat: "toutes", q: "", ouvert: null, edit: null }); render(true); },
    "refl-autre": () => { refreshHome(); app.querySelector('[data-a="refl-autre"]').focus({preventScroll:true}); },
    "seance-du-jour": lancerJour,
    "mini":()=>entrainementCourt("mini"),
    "apprendre":d=>entrainementCourt("cours",d.id),
    "seance-pec-note": (d) => {
      const r = S.rev, grade = Number(d.g);
      if (!r?.daily || !r.montre || !r.file[0]?.startsWith("pec:") || !Number.isInteger(grade) || grade < 0 || grade > 3) return;
      const id = r.file.shift().slice(4);
      const state=pecSchedule(store.pecRecall?.[id],grade,Date.now());
      if(grade<=1 || r.round?.includes("pec:"+id)){
        state.days=1;state.due=new Date(new Date().setHours(24,0,0,0)).getTime();
      }
      store.pecRecall={...store.pecRecall,[id]:state};
      noterRetour("pec:"+id,grade===0);
      finirCarteRevision();
    },
    "rev-douleur": ({theme}={}) => { S.rev = { douleur:theme || true, file:cartesDouleur(theme), montre:false, fait:0, reponse:"" }; render(true); },
    "rev-start": () => A["seance-du-jour"](),
    "rev-close": () => {
      const r=S.rev;memoriser();
      if(r.fiche){S.rev=null;S.tab="fiches";return A["fiche-ouvrir"]({id:r.fiche});}
      aller(r.douleur?"cartes":r.seul?"progres":"accueil");render(true);
    },
    "rev-montrer": () => { S.rev.montre = true; render(); },
    "rev-note": (d) => {
      if(!S.rev?.montre||!S.rev.file.length||S.rev.file[0].startsWith("pec:")||![1,2,3,4].includes(+d.g))return;
      const g = +d.g, id = S.rev.file.shift();
      const jour = day();
      const suivi = C.FSRS.review(store.cards[id], g, jour);
      suivi.due = jour + espacement(id,g,suivi.due-jour);
      store.cards[id] = suivi;
      store.reviews.push({ id, g, day: jour });
      if(S.rev.round?.includes(id))suivi.due=jour+1;
      noterRetour(id,g===1);
      finirCarteRevision();
    },
    passage: () => passage(app.querySelector('[data-a="passage"]')),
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
    "sv-reset-ok": () => { oublier(); S.cas=S.ordo=S.dose=S.cr=null; S.clinique=false;store = { ...vide(), exams: exams() }; save(); S.outil = { msg: "Progression effacée." }; render(); },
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
    if(e.target.dataset?.i==="comparer"){ S.comparaison=e.target.value; render(); app.querySelector("[data-i=comparer]")?.focus(); return; }
    if (e.target.closest?.("#exam-form")) {
      if (e.target.name === "title") e.target.setCustomValidity("");
      return;
    }
    const k = e.target.dataset.i, v = e.target.value;
    if(k==="proposition")S.cas.proposition=v;
    else if (k === "draft-note") S.ordo.draft.note = v;
    else if (k === "cas-hyp") S.cas.hyp = v;
    else if (k === "cr-txt") S.cr.txt = v;
    else if (k === "dose-val") S.dose.val = v;
    else if (k === "sv-in") S.outil.txt = v;
    else if (k === "cas-recherche") {
      S.filtre.rechercheCas = v;
      document.getElementById("cas-resultats").innerHTML = listeCasFiltres();
    }
    else if (k === "cas-cours") {
      const parTheme = v.startsWith("theme:");
      S.filtre.theme = parTheme ? v.slice(6) : null;
      S.filtre.cours = parTheme ? "" : v;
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
    else if (k === "ordo-ed") {
      Object.assign(S.filtre,{ed:v,ordoQ:"",niveau:0,dom:null});
      render();
    }
    else if (k === "ordo-q") { S.filtre.ordoQ = v; document.getElementById("ordo-results").innerHTML = resultatsOrdos(); }
    else if (k === "fiche-q") { S.ficheRecherche = v; document.getElementById("fc-liste").innerHTML = listeFichesCours(v); }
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
  function ph3Store(mode, action) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("officina-ph3-cartes", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("cartes");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction("cartes", mode);
        const operation = action(transaction.objectStore("cartes"));
        transaction.oncomplete = () => { db.close(); resolve(operation.result); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      };
    });
  }

  app.addEventListener("change", async event => {
    const champ=event.target;
    if(champ.id!=="ed-local"||!champ.files?.length)return;
    const message=document.getElementById("ed-etat");
    try {
      await ED_LOCAUX.importer(champ.files[0]);
      location.replace(location.pathname+location.search+"#ordonnances/o58");
      location.reload();
    } catch (e) {
      champ.value="";
      message.textContent=e.name==="QuotaExceededError"?"Stockage plein. Libère de l’espace sur cet appareil.":"Import impossible. Vérifie que le fichier est bien Officina_ED_PH5.json et que le stockage local est autorisé.";
    }
  });
  app.addEventListener("change", async event => {
    const input = event.target;
    if (input.dataset.i !== "ph3-import" || !input.files?.length) return;
    try {
      const file = input.files[0];
      if (file.size > 4_000_000) throw Error();
      const pack = JSON.parse(await file.text());
      if (pack.format !== "officina-ph3-v1") throw Error();
      const images = {};
      for (const map of NEUROPSY_PH3.maps) {
        const image = pack.images?.[map.asset];
        if (typeof image !== "string" || !/^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]+$/.test(image)) throw Error();
        const test = new Image();
        test.src = image;
        await test.decode();
        images[map.asset] = image;
      }
      ph3Images = images;
      try {
        await ph3Store("readwrite", store => store.put(images, "ph3"));
      } catch {
        ph3ImportMessage = "Cartes disponibles pour cette session. Le stockage permanent est indisponible.";
      }
    } catch {
      ph3ImportMessage = "Fichier non reconnu. Sélectionne Officina_cartes_PH3.json.";
    }
    render();
  });
  if (!Object.keys(ph3Images).length) {
    ph3Store("readonly", store => store.get("ph3")).then(images => {
      if (!images || Object.keys(ph3Images).length) return;
      ph3Images = images;
      if (S.tab === "fiches" && NEUROPSY_PH3.maps.some(map => map.id === S.ficheCours)) render();
    }).catch(() => {});
  }

  function ouvrirLienOrdonnance(h) {
    if (!/^ordonnances\/o\d+$/.test(h)) return false;
    const id=h.split("/")[1];
    if (!D.ORDOS.some(o=>o.id===id)) {
      S.tab="ordonnances"; S.ordo=null; S.ordoVue="ordos"; S.clinique=false; S.rev=null;
      render(true);
      return true;
    }
    if (S.ordo?.id!==id || S.tab!=="ordonnances" || S.clinique) {
      memoriser();
      history.replaceState(history.state,"","#ordonnances");
      A["ordo-open"]({id});
    }
    return true;
  }
  const depuisHash = () => {
    const h = decodeURIComponent((location.hash || "").slice(1));
    if (ouvrirLienOrdonnance(h)) return;
    if(h==="planning" && S.tab!=="planning")planning.reset();
    if (!h && S.tab !== "accueil") { S.tab = "accueil"; S.rev = null; render(true); return; }
    if (h===S.tab && (S.rev || h==="planning")) return;
    if (h.startsWith("fiches/")) { if (S.pecMode === "jour") S.pecMode = "cours"; const id = h.slice(7); if (FICHES_COURS.some(f=>f.id===id)) { S.tab="fiches"; S.ficheCours=id; S.rev=null; render(true); } return; }
    if (h === "planning" || h === "progres" || TABS.includes(h)) { S.tab=h; S.ficheCours=null; S.rev=null; render(true); }
  };
  window.addEventListener("hashchange", depuisHash);
  window.addEventListener("popstate", depuisHash);
  let ficheTouch = null;
  app.addEventListener("touchstart", e => { if (S.tab !== "fiches" || !S.ficheCours || e.touches.length !== 1) { ficheTouch=null; return; } const t=e.touches[0]; ficheTouch=t.clientX < 28 ? {x:t.clientX,y:t.clientY} : null; }, {passive:true});
  app.addEventListener("touchend", e => { if (!ficheTouch || !S.ficheCours || !e.changedTouches.length) return; const t=e.changedTouches[0], dx=t.clientX-ficheTouch.x,dy=t.clientY-ficheTouch.y; ficheTouch=null; if(dx>85 && Math.abs(dy)<Math.abs(dx)*0.65) { S.ficheCours=null; history.replaceState({officinaFiche:null},"","#fiches"); render(true); } }, {passive:true});
  const h0 = decodeURIComponent((location.hash || "").slice(1)); if (h0 === "planning" || h0 === "progres" || TABS.includes(h0)) S.tab = h0; else if (h0.startsWith("fiches/") && FICHES_COURS.some(f=>f.id===h0.slice(7))) { S.tab="fiches"; S.ficheCours=h0.slice(7); }
  app.addEventListener("toggle", (e) => {
    if (S.pecMode === "jour" && e.target.matches("details[data-pec-card]") && !e.target.open) pecRefreshQueue();
  }, true);
  window.addEventListener("focus", pecRefreshQueue);
  setInterval(pecRefreshQueue, 30000);
  if (!ouvrirLienOrdonnance(h0)) render(true);
  actualiserChrono();
  setInterval(actualiserChrono, 250);
  app.addEventListener("input", memoriser);
  brancherNuage();
})();
