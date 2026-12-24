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

## Version autonome et tests

La commande `node dev/build.js` crée aussi `dev/dist/Officina.html`. Ce fichier intègre les cartes originales PH3. Les références externes et certaines photos de produits nécessitent Internet. Une copie locale possède son propre stockage. Exporter sa progression depuis la version habituelle avant de changer de version.

Pour tester sur mobile, servir `dev/dist` en HTTP local et définir `OFFICINA_URL` avec l’adresse du serveur terminée par une barre oblique. Définir `OFFICINA_CHROMIUM` avec le chemin du navigateur. Les scripts Playwright sont `test/mobile.test.js`, `test/accueil.test.js` et `test/parcours.js`. Les contrôles Node sont `test/core.test.js` et `test/examens.test.js`.

Les situations de `src/vigilances.js` sont des exercices originaux. Les liens officiels concernent ces situations et ne valident pas toute la classe.

## Révisions personnalisées

- **Je maîtrise** retire une carte des séances automatiques. Utiliser le filtre **Maîtrisées** dans Cartes pour la réactiver. Pour les rappels PEC, ouvrir le carnet dans À revoir.
- **À revoir → Carnet d’erreurs** reprend le dernier essai de chaque exercice et les cartes difficiles. Les signalements hors corrigé restent distincts des erreurs confirmées. La note d’une ordonnance sans anomalie vaut un point si aucun signalement n’est enregistré.
- **Patient mystère** et **Tirage examen** masquent le thème. Le tirage des ordonnances réserve 20 % de probabilité aux deux nouveaux exemples conformes. Les sujets originaux et leurs corrections restent identifiables après validation.
- **Mes examens** alimente le conseil du jour. Une épreuve à venir dans les sept jours permet de tirer un sujet blanc.
- **Reprendre** conserve le dernier exercice inachevé sur cet appareil. Ouvrir un autre exercice remplace ce brouillon. Une sauvegarde de progression inclut les cartes maîtrisées et les résultats enregistrés, mais exclut ce brouillon.
- Les questions ajoutées dans 17 fiches sont des synthèses pédagogiques. Leurs liens vers les exercices ne signifient pas que chaque question est issue d’une annale. Vérifier les avertissements de source dans les corrections.

Les nouveaux parcours sont testés par le script Playwright `test/revisions.test.js`. Utiliser la variable OFFICINA_URL pour indiquer l’adresse du serveur local qui sert dist/ et OFFICINA_CHROMIUM pour le chemin de Chromium.
