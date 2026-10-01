# Déploiement en production — numeriquephoto.ch (LWS)

Aucune URL n'est codée en dur : tout passe par les fichiers `.env.production`
(frontend et backend). Changer de domaine = modifier ces deux fichiers, jamais
le code.

Ordre conseillé : **backend d'abord** (`api.numeriquephoto.ch`), puis frontend.
Le frontend fonctionne sans backend, mais s'affiche alors sans catégories ni
produits, et les commandes et le formulaire de contact échouent. Dès que l'API
est en ligne, les pages se mettent à jour d'elles-mêmes : aucun nouveau build
n'est nécessaire.

Première mise en ligne après la refonte : suivre aussi la section « Mise en
production » de `REFONTE-NUMERIQUE-PHOTO.md` (migrations et commande
`setup_numerique_photo`).

---

## Frontend (Next.js) sur LWS

Le site est livré sous la forme d'un **serveur Next.js autonome**
(`output: "standalone"`) : le zip contient le site et ses dépendances. Il n'y a
rien à compiler ni à installer sur le serveur.

### Pourquoi les anciens problèmes ne reviendront pas

| Problème déjà rencontré | Ce qui l'empêche maintenant |
|---|---|
| Le site en ligne appelait `localhost:8000` (`.env.local` pris au build) | `npm run package:lws` écarte `.env.local` et les variables du terminal, puis **refuse de créer le zip** s'il trouve une adresse locale dans le build |
| Anciennes pages ou anciens produits affichés (cache livré avec le build, produits « [TEST QA] ») | Build refait de zéro dans `.next-lws` à chaque paquet ; aucun cache dans le zip ; sur le serveur, l'ancienne version est **remplacée en bloc**, pas écrasée fichier par fichier |
| `Cannot find module 'next'`, « Run NPM Install » qui échoue | Les dépendances sont dans le zip : ne jamais cliquer sur « Run NPM Install » |
| `app.js.` (point final), mauvais fichier de démarrage | `app.js` est fourni par le zip et installé par `deploy.sh`, qui vérifie la configuration cPanel |
| `EACCES: permission denied` (droits perdus par un zip Windows) | `deploy.sh` corrige les droits à chaque installation |
| « Directory public_html not allowed », fichiers du serveur téléchargeables | Racine dans un sous-dossier (`public_html/frontend`) ; `deploy.sh` vérifie en ligne que `.env.production` n'est pas téléchargeable (vérifié le 28.09.2026 : LWS répond 403) |
| Page d'attente LWS affichée à la place du site | `deploy.sh` la renomme en `index.html.page-attente-lws` |
| Zip de 188 Mo | Ni cache ni build de développement : le zip est contrôlé avant création |
| Script cassé par les fins de ligne Windows | Converties automatiquement dans le zip |
| Pages figées servies par le cache Varnish de LWS (actif sur numeriquephoto.ch : en-tête `Edge-Cache-Engine`) | `app.js` interdit à ce cache de garder les pages (le cache des pages reste géré par Next.js) ; `deploy.sh` vérifie que Varnish ne les garde pas et contourne ce cache pour ses contrôles |
| Modifications de l'admin qui n'apparaissent pas | `deploy.sh` teste `/revalidate` avec le secret partagé avec le backend ; l'API interdit à Varnish de garder ses réponses |
| Serveur de développement cassé par un build | Le paquet se construit dans `.next-lws` : un `npm run dev` en cours n'est pas touché |

### Première mise en place (une seule fois)

Dans cPanel → **Setup Node.js App** → **Create Application** :

| Champ | Valeur |
|---|---|
| Node.js version | **22.x** (ou 20.x à partir de 20.9) — Next.js 16 refuse les versions plus anciennes |
| Application mode | Production |
| Application root | `public_html/frontend` |
| Application URL | `numeriquephoto.ch` |
| Application startup file | `app.js` |
| Environment variables | aucune (elles sont lues dans le `.env.production` du zip) |

Cliquez sur **Create**, puis suivez la procédure ci-dessous. Ne cliquez jamais
sur « Run NPM Install ».

### À chaque mise en ligne

1. **Sur le PC**, dans `frontend/` :

   ```
   npm run package:lws
   ```

   Le script construit, contrôle et teste le site, puis crée
   `frontend/deploy/numeriquephoto-frontend.zip`. S'il affiche **ECHEC**, rien
   n'est à envoyer : corrigez le point indiqué et relancez.

2. **cPanel → Gestionnaire de fichiers** → dossier `public_html/frontend` →
   **Charger** le zip (remplacer s'il existe déjà). Ne pas l'extraire depuis le
   gestionnaire de fichiers.

3. **cPanel → Terminal** :

   ```
   cd ~/public_html/frontend && rm -rf _nouveau && unzip -q numeriquephoto-frontend.zip -d _nouveau && bash _nouveau/deploy.sh
   ```

   Le script installe la nouvelle version, corrige les droits, redémarre
   l'application et vérifie que le site en ligne sert bien **ce build-là**
   (numéro de build contrôlé). Il se termine par **« tout est vert »** ou par la
   liste des points à regarder.

### Retour à la version précédente

`deploy.sh` garde la version précédente dans `current.precedent/` :

```
cd ~/public_html/frontend && mv current current.en-panne && mv current.precedent current && touch tmp/restart.txt
```

### Dépannage

| Symptôme | Solution |
|---|---|
| `Cannot fork()` ou `Resource temporarily unavailable` | Setup Node.js App → **STOP APP** puis **START APP** (un simple redémarrage ne suffit pas) |
| Erreur 503 juste après l'installation | Attendre une minute, puis `cd ~/public_html/frontend && bash deploy.sh --verifier` |
| Vérifier le site sans rien réinstaller | `cd ~/public_html/frontend && bash deploy.sh --verifier` |
| Messages d'erreur du serveur | `deploy.sh` affiche les dernières lignes du journal ; sinon `tail -n 50 ~/logs/passenger.log` |

⚠ Ne jamais déployer à la main un `npm run build` ni le dossier `.next` : seul
le zip produit par `npm run package:lws` est contrôlé.

### Les deux fichiers `.env` du frontend

- **`.env.local`** : développement local uniquement (`localhost`). Jamais
  inclus dans le zip.
- **`.env.production`** : valeurs de production
  (`NEXT_PUBLIC_API_URL=https://api.numeriquephoto.ch/api`,
  `NEXT_PUBLIC_SITE_URL=https://numeriquephoto.ch`, `REVALIDATE_SECRET`
  identique à celui du backend, `NEXT_PUBLIC_GOOGLE_ADS_ID` optionnel).
  Les `NEXT_PUBLIC_*` sont intégrées au build : après une modification, refaire
  le paquet.

Les anciennes adresses du site (`/produkte`, `/agb`, `/impressum`…) sont
redirigées vers les nouvelles pages françaises (voir `next.config.ts`).

---

## Backend (Django)

### Sur LWS

1. **Sur le PC**, dans `backend/` :
   - mise à jour (cas normal) : `venv/Scripts/python.exe scripts/package_lws.py --sans-base` ;
   - toute première installation seulement : même commande **sans** `--sans-base`.

   Le zip est créé dans `backend/deploy/numeriquephoto-backend.zip`. Il contient le code, les fichiers statiques déjà générés, les médias et `deploy.sh`. En première installation, il contient aussi la base et `.env.production` renommé en `.env`. En mise à jour, il ne contient **ni la base ni le `.env`** : les commandes et le mot de passe e-mail du serveur sont conservés. Le démarrage du paquet est testé comme sous Passenger.
2. **cPanel** (une seule fois) : créez le sous-domaine `api.numeriquephoto.ch` (dossier `public_html/api`), puis **Setup Python App** avec :
   - Python 3.11 ;
   - Application root : `public_html/api` ;
   - Application URL : `api.numeriquephoto.ch` ;
   - Startup file : `passenger_wsgi.py` ;
   - Entry point : `application`.
3. Chargez le zip dans `public_html/api`, puis lancez dans le Terminal :

   ```
   cd ~/public_html/api && unzip -o -q numeriquephoto-backend.zip && rm -f numeriquephoto-backend.zip && bash deploy.sh
   ```

   `deploy.sh` enchaîne :
   - l'installation des dépendances ;
   - la **sauvegarde de la base** dans `~/sauvegardes-numeriquephoto/` ;
   - les migrations ;
   - la protection des fichiers du serveur (règle ajoutée au `.htaccess`) ;
   - le redémarrage ;
   - des contrôles en ligne (API, admin, fichiers non téléchargeables).

⚠ Le dossier de l'application est aussi le dossier web. Sans la règle `.htaccess` ajoutée par `deploy.sh`, `db.sqlite3` et le code source sont téléchargeables. Pour la même raison, `numeriquephoto.ch/api/…` arrive dans Django : la route de mise à jour instantanée du site est donc `/revalidate`, et non `/api/revalidate`.

### Flux Google Merchant Center

Le catalogue est publié en CSV pour Google Merchant Center / Google Ads, à l'adresse :

```
https://api.numeriquephoto.ch/api/merchant-feed.csv?key=<MERCHANT_FEED_SECRET>
```

- **La clé** est la valeur de `MERCHANT_FEED_SECRET` dans le `.env` du serveur. `deploy.sh` la crée si elle manque, puis affiche l'adresse complète à la fin de l'installation. Sans clé, ou avec une mauvaise clé, le flux répond 403.
- **Dans Merchant Center** : Produits → Flux → ajouter un flux principal → « Récupération planifiée ». Collez l'adresse complète, puis choisissez une fréquence quotidienne.
- **Contenu du flux** : les produits actifs, avec :
  - identifiant = SKU (à défaut, l'adresse du produit), titre, lien `/produit/<adresse>` ;
  - prix et prix barré dans la devise du site, stock, état ;
  - marque, GTIN et MPN ;
  - couleur, poids et dimensions (produit et expédition) ;
  - type de produit (catégorie > type d'appareil) ;
  - caractéristiques techniques en `product_detail` : type d'appareil, résolution, taille du capteur, connectivité, garantie ;
  - catégorie Google 141 (Appareils photo et optique).

  Tout se saisit dans l'admin, blocs « Google Merchant ». L'indicateur « Fiche Google » montre ce qui manque parmi GTIN, SKU, poids, dimensions et photo. Google refuse un produit sans photo.
- **Si la clé fuite** : remplacez la valeur dans `~/public_html/api/.env`, lancez `touch ~/public_html/api/tmp/restart.txt`, puis mettez la nouvelle adresse dans Merchant Center.

### Fichiers `.env`

Django/`python-decouple` lit toujours un fichier nommé exactement `.env`
(pas de distinction automatique dev/prod comme Next.js).

- **`backend/.env`** — développement local (`localhost`). Reste sur votre
  machine, ne pas déployer tel quel.
- **`backend/.env.production`** — valeurs de production (domaines
  numeriquephoto.ch, envoi des e-mails via `contact@numeriquephoto.ch` sur
  `mail.numeriquephoto.ch`). Les coordonnées affichées (adresse, téléphone,
  e-mail de contact) et la devise ne sont pas dans `.env` : elles se modifient
  dans l'admin, « Coordonnées et devise ».

**Sur le serveur de production** : renommez (ou copiez) `.env.production` en
`.env` sur le serveur — c'est la seule étape manuelle nécessaire, à faire une
seule fois lors de la mise en place du serveur (pas à chaque build).

```
cp .env.production .env
```

Après chaque mise à jour du code backend :

```
python manage.py migrate
python manage.py collectstatic --noinput
```
