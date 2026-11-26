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

Le manifeste Owlbear est `public/manifest.json` et est copié dans `dist/manifest.json`. Hébergez le contenu de `dist/` sur un hôte HTTPS statique (à la racine du site ou dans un sous-dossier), puis ajoutez l'URL HTTPS directe de `manifest.json` dans le gestionnaire d'extensions, par exemple `https://exemple.com/Sharvaralk/manifest.json`. Les ressources et les chemins du manifeste sont relatifs pour fonctionner dans un sous-dossier. Le fichier `public/_headers` autorise le chargement CORS des ressources publiques par Owlbear Rodeo sur Cloudflare Workers Static Assets. Si un Worker personnalisé génère les réponses, il doit également ajouter `Access-Control-Allow-Origin: *` à ces réponses.

## Déploiement Cloudflare Workers

La configuration Wrangler cible le Worker `sharvaralk` et sert le contenu généré dans `dist/`.

Pour un déploiement depuis **Workers Builds** connecté au dépôt, configure ces commandes sous **Settings → Build** :

- **Build command** : `npm run build`
- **Deploy command** : `npm run deploy:wrangler`

Le build doit précéder Wrangler, sinon il échoue avec `The directory specified by assets.directory ... /dist does not exist`.

Pour déployer depuis un terminal, authentifie-toi puis utilise :

```sh
npx wrangler login
npm run deploy
```

Cette commande construit l'application avant de publier les assets statiques, y compris les règles CORS `_headers`.

## Données

Les fiches sont sauvegardées automatiquement dans le stockage local du navigateur et ne sont pas partagées avec les autres participants de la salle. Plusieurs personnages peuvent être conservés sur le même navigateur.
