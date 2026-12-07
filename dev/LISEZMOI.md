# Officina — sources

Application de révision de pharmacie d'officine. Le site publié est à la racine du dépôt ; ce dossier `dev/` contient les sources.

- `src/` : données (`data*.js`), logique (`core.js`), interface (`ui.js`), styles.
- `pwa/` : manifeste, service worker, icônes.
- `build.js` : `node build.js` assemble `dist/index.html` et `site/` (à copier à la racine du dépôt).
- `test/` : `node test/core.test.js` ; parcours navigateur avec Playwright (`test/parcours.js`).

## Continuer à modifier Officina

Pour ajouter une épreuve, modifier sa date ou noter les chapitres à réviser, utiliser **Mes examens** dans l’onglet **Examens**. Les épreuves et la progression sont enregistrées dans le navigateur. Avant de changer d’appareil ou de navigateur, ouvrir **À revoir → Exporter ma sauvegarde**. Sur le nouvel appareil, ouvrir **À revoir → Restaurer depuis un fichier**.

Pour modifier le code, ouvrir [le dépôt GitHub](https://github.com/yous-em/Officina) ou en télécharger une copie avec **Code → Download ZIP**. Node.js suffit pour reconstruire le site depuis le dépôt, sans abonnement ChatGPT.

1. Modifier les sources dans `dev/src/`.
2. À la racine du dépôt, exécuter `node dev/build.js` puis `node dev/test/core.test.js`.
3. Ouvrir `dev/site/index.html` dans le navigateur pour vérifier les changements. Copier ce fichier vers `index.html` à la racine pour le publier. Si les fichiers de `dev/pwa/` ont changé, copier aussi les fichiers correspondants de `dev/site/` à la racine.
4. Enregistrer les fichiers modifiés dans GitHub. La version publique est disponible sur [Officina](https://yous-em.github.io/Officina/).

Les notes d’examen, la progression et les supports de cours privés restent hors du dépôt public.
