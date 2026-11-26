# Sharvaralk — Fiche Old School

Extension Owlbear Rodeo proposant une fiche de personnage numérique inspirée des six pages de la fiche Old School : identité et caractéristiques, équipement, compétences, talents et deux pages de grimoire.

## Développement

```sh
npm install
npm run dev
```

Le serveur Vite affiche l'adresse locale à ouvrir. Pour vérifier ou publier le paquet :

```sh
npm run build
```

Le manifeste Owlbear est `public/manifest.json`. Pour installer l'extension dans Owlbear Rodeo, hébergez le contenu de `dist/` sur une URL HTTPS, puis ajoutez l'URL de `manifest.json` dans le gestionnaire d'extensions.

## Données

Les fiches sont sauvegardées automatiquement dans le stockage local du navigateur et ne sont pas partagées avec les autres participants de la salle. Plusieurs personnages peuvent être conservés sur le même navigateur.
