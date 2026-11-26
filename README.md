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

Le manifeste Owlbear est `public/manifest.json` et est copié dans `dist/manifest.json`. Pour utiliser le stockage D1, déploie le Worker Wrangler décrit ci-dessous, puis ajoute l’URL HTTPS directe de `manifest.json` dans le gestionnaire d’extensions Owlbear Rodeo. Les ressources et les chemins du manifeste sont relatifs pour fonctionner dans un sous-dossier. Le fichier `public/_headers` autorise le chargement CORS des ressources publiques par Owlbear Rodeo sur Cloudflare Workers Static Assets.

## Déploiement Cloudflare Workers

La configuration Wrangler cible le Worker `sharvaralk` et sert le contenu généré dans `dist/`.

Les fiches sont stockées dans la base D1 `sharvaralk`. Pour la créer, exécute :

```sh
npx wrangler d1 create sharvaralk
```

Copie le `database_id` retourné dans `wrangler.jsonc`, à la place de `REPLACE_WITH_YOUR_D1_DATABASE_ID`, puis applique la migration :

```sh
npx wrangler d1 migrations apply sharvaralk --remote
```

Chaque déploiement via `npm run deploy` applique les migrations distantes avant de publier le Worker et les ressources statiques.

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

Dans Owlbear Rodeo, les fiches sont sauvegardées automatiquement dans D1 et séparées selon l’identifiant de joueur fourni par le SDK Owlbear. Les anciennes fiches du stockage local sont importées lors du premier chargement. Hors Owlbear Rodeo, le mode local est conservé pour le développement.

**Limite de confidentialité :** l’identifiant de joueur est transmis par le navigateur et n’est pas signé par Owlbear pour le Worker. Cette séparation évite le partage accidentel dans l’usage normal, mais n’empêche pas un utilisateur malveillant de falsifier une requête et de tenter d’accéder aux fiches d’un autre identifiant. N’y stocke pas de données sensibles. Une authentification réelle nécessiterait un système de connexion.
