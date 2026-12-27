/* Provenance des sujets déjà transcrits dans Officina. */
const ENTRAINEMENT = (() => {
  const sessions = [
    ["Annale 2021–2022", ["o20", "o21", "o36"]],
    ["Annale 2022–2023", ["o22", "o23", "o24", "o25"]],
    ["Annale 2024–2025", ["o26", "o27", "o28"]]
  ];
  // Numérotation des dossiers PH5. Une même séance peut avoir plusieurs ordonnances.
  const catalogue = [
    ["Dispensation", "Boulin", 1, "Anémie et bilan martial", [19], "anemies"],
    ["Dispensation", "Boulin", 2, "Troubles bipolaires", [59], "bipolaire"],
    ["Dispensation", "Boulin", 3, "HBP · Hypertrophie bénigne de la prostate", [58], "hbp"],
    ["Dispensation", "Cransac", 1, "Mucoviscidose", [42, 43], "mucoviscidose"],
    ["Dispensation", "Cransac", 2, "Ostéoporose", [18, 50], "osteoporose"],
    ["Dispensation", "Cransac", 3, "Goutte", [40, 41], "goutte"],
    ["Dispensation", "Cransac", 4, "Infections gynécologiques", [45, 46, 47], "inf-gyn"],
    ["Dispensation", "Cransac", 5, "Glaucome", [60], "glaucome-dmla"],
    ["Dispensation", "Fagnoni", 1, "AVC et AIT", [37, 38, 39], "avc-ait"],
    ["Dispensation", "Fagnoni", 2, "Infections ostéoarticulaires", [44], "osteite-fagnoni"],
    ["Commentaire", "Boulin", 1, "Hématologie", [13], "commentaire"],
    ["Commentaire", "Boulin", 2, "Diabète et insuffisance pancréatique", [14], "commentaire"],
    ["Commentaire", "Cadot", 1, "Douleur · Cas 1 à 4", [63, 64, 65, 66], "commentaire"],
    ["Commentaire", "Cadot", 2, "Douleur · Cas 5 à 8", [67, 68, 69, 70], "commentaire"],
    ["Commentaire", "Cransac", 1, "Pédiatrie", [4, 5, 6, 7, 8], "commentaire"],
    ["Commentaire", "Cransac", 2, "TDAH", [17], "commentaire"],
    ["Commentaire", "Cransac", 3, "Relais anticoagulant", [61], "commentaire"],
    ["Commentaire", "Fagnoni", 1, "Chutes et iatrogénie", [15, 16], "commentaire"],
    ["Commentaire", "Freppel", 1, "Grossesse", [29, 30, 31, 32, 33, 34, 35], "commentaire"],
    ["Commentaire", "Méloux", 1, "Ordonnance bizone", [3, 52], "commentaire"],
    ["Commentaire", "Méloux", 2, "Pédiatrie et migraine", [53, 54], "commentaire"],
    ["Commentaire", "Petit", 1, "Psychotropes et personne âgée", [48, 49, 55], "commentaire"],
    ["Commentaire", "Petit", 2, "HTA et diabète", [62, 51], "commentaire"],
  ].map(([ue,prof,num,theme,numeros,fiche])=>({
    ue, prof, num, theme, fiche, ids:numeros.map(n=>"o"+n),
    label:ue+" · "+prof+" · ED "+num+" · "+theme
  }));
  const seances=catalogue.map(s=>({...s,ids:s.ids.filter(id=>Number(id.slice(1))<58 || (typeof ED_LOCAUX!=="undefined" && ED_LOCAUX.actif))})).filter(s=>s.ids.length);
  const parOrdo = new Map(seances.flatMap(s=>s.ids.map(id=>[id,s])));
  const ed = [
    ...seances.map(s=>[s.label,s.ids]),
    ["Dispensation · Dossiers cliniques", ["c43", "c44", "c45", "c46"]],
    ["ED 1 · M. Petit · partie 1", ["petit-ed1-1", "petit-ed1-6", "petit-ed1-10", "petit-ed1-13", "petit-ed1-32"]],
    ["ED 1 · M. Petit · partie 2", ["petit-ed1-33", "petit-ed1-37", "petit-ed1-23", "petit-ed1-39"]]
  ];
  const groupes = { annales: sessions, ed };
  const limite = (debut, minutes) => minutes ? debut + minutes * 60_000 : null;
  const ecoule = (copie, maintenant) => copie.fin ?? (copie.limite === null ? maintenant : Math.min(maintenant, copie.limite));

  function reprises(store, data) {
    const notions = new Map(), cartes = new Map(data.CARDS.map(carte => [carte.id, carte]));
    for (const reponse of store.reviews) {
      const carte = cartes.get(reponse.id);
      if (carte) ranger(carte.notion, "carte:" + carte.id, reponse.day, reponse.g <= 2, { carte });
    }
    for (const essai of store.attempts) {
      if (!essaiDisponible(store, essai)) continue;
      const parNotion = new Map();
      for (const detail of essai.details || []) {
        const manque = !detail.trouve || (detail.max > 0 && detail.score < 0.7 * detail.max);
        parNotion.set(detail.notion, manque || parNotion.get(detail.notion));
      }
      for (const [notion, manque] of parNotion) ranger(notion, essai.kind + ":" + essai.id, essai.day, manque, { essai });
    }
    for (const copie of Object.values(store.simulations?.copies || {})) {
      if (!casDisponible(store, copie.sujet)) continue;
      for (const detail of Object.values(copie.relecture || {})) {
        ranger(detail.notion, "simulation:" + copie.sujet, copie.jour ?? Math.floor(copie.fin / 86_400_000), detail.manque, { copie });
      }
    }

    function ranger(notion, activite, jour, manque, origine) {
      if (!data.NOTIONS[notion]) return;
      if (!notions.has(notion)) notions.set(notion, new Map());
      const activites = notions.get(notion);
      const precedent = activites.get(activite);
      if (!precedent || precedent.jour <= jour) activites.set(activite, { jour, manque, ...origine });
    }

    return [...notions].flatMap(([notion, activites]) => {
      const resultats = [...activites.values()];
      const jour = Math.max(...resultats.map(resultat => Math.floor(resultat.jour)));
      const erreurs = resultats.filter(resultat => resultat.manque && Math.floor(resultat.jour) === jour);
      return erreurs.length ? [{ notion, jour, erreurs }] : [];
    }).sort((a, b) => b.jour - a.jour || b.erreurs.length - a.erreurs.length);
  }

  return { seances, parOrdo, groupes, limite, ecoule, reprises };
})();
if (typeof module !== "undefined") module.exports = ENTRAINEMENT;
