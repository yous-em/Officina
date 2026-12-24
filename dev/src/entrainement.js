/* Provenance des sujets déjà transcrits dans Officina. */
const ENTRAINEMENT = (() => {
  const sessions = [
    ["Annale 2021–2022", ["o20", "o21", "o36"]],
    ["Annale 2022–2023", ["o22", "o23", "o24", "o25"]],
    ["Annale 2024–2025", ["o26", "o27", "o28"]]
  ];
  const ed = [
    ["ED · Boulin", ["o13", "o14", "o19"]],
    ["ED · Fagnoni", ["o15", "o16"]],
    ["ED · Cransac", ["o17", "o18"]],
    ["ED · Freppel", ["o29", "o30", "o31", "o32", "o33", "o34", "o35"]],
    ["Support transmis · Ordo 7c", ["o51"]],
    ["ED 1 transmis", ["o52", "o53"]],
    ["ED 2 transmis", ["o54"]],
    ["Ordonnance transmise", ["o55"]],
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

  return { groupes, limite, ecoule, reprises };
})();
if (typeof module !== "undefined") module.exports = ENTRAINEMENT;
