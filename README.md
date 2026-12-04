# Sharvaralk — Fiche Old School

Extension Owlbear Rodeo proposant une fiche de personnage numérique inspirée de la fiche Old School : identité et caractéristiques, équipement, compétences, talents et grimoire extensible. Les cellules Total des caractéristiques et compétences lancent un D100 avec Dice+ au clic et demandent un bonus ou malus à ajouter au Total avant de comparer le résultat. Le sélecteur sous le tableau règle la visibilité du jet (tout le monde, MJ uniquement ou caché) pour l’ensemble des caractéristiques et compétences. Un résultat inférieur est un succès (vert), supérieur un échec (rouge), égal un critique (rose), et 100 un échec critique (rouge clignotant). Owlbear ne permettant que des variantes de notification prédéfinies, le rose et le clignotement apparaissent dans le message de la fiche. Le MJ dispose également d’un onglet d’historique des jets avec une action pour l’effacer.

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

Dans Owlbear Rodeo, les fiches sont sauvegardées dans D1 par salle. Le GM voit toutes les fiches et peut les attribuer aux joueurs depuis le sélecteur « Attribuer à ». Les joueurs ne voient dans l’interface que les fiches qui leur sont attribuées; une fiche sans attribution est un PNJ, visible uniquement par le GM. Un joueur peut modifier sa fiche attribuée. Les anciennes fiches locales sont importées lors du premier chargement et attribuées au joueur qui les importe. Les anciennes fiches D1 sont copiées une fois dans la salle et attribuées à leur ancien propriétaire. Hors Owlbear Rodeo, le mode local est conservé pour le développement.

Les jets D100 des cellules Total nécessitent l’extension Dice+ chargée dans la salle Owlbear Rodeo.

L’historique est réservé au MJ et conserve, sur son appareil et séparément pour chaque salle, les jets dont le résultat lui est visible selon le réglage de visibilité. Le bouton « Effacer l’historique » supprime les entrées enregistrées pour la salle courante.

**Limite d’accès :** comme demandé, les rôles et attributions sont filtrés dans l’interface uniquement. L’API D1 fait confiance aux identifiants de salle et de joueur envoyés par le navigateur, renvoie toutes les fiches de la salle, et ne vérifie ni le rôle GM ni l’appartenance à la salle. Un utilisateur peut contourner le filtre et lire ou modifier des fiches d’autres joueurs ou salles en appelant directement l’API. N’y stocke pas de données sensibles.
