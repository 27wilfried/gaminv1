# Refonte Numérique Photo — audit, changements et mise en production

Transformation du site « Kaminholz Direkt » (bois de chauffage, en allemand) en
boutique de matériel photo **Numérique Photo** (français, CHF, numeriquephoto.ch).
L'architecture technique et la logique e-commerce sont conservées ; l'identité, les
contenus, le parcours et le design sont entièrement refaits.

---

## 1. Audit de l'existant

| Élément | Constat |
|---|---|
| Stack | **Pas de WooCommerce** : API Django REST (`backend/`) + frontend Next.js 16 / React 19 / Tailwind 4 (`frontend/`). |
| Catalogue | `catalog` : catégories, produits (3 modes de prix : simple, variantes, configurateur « essence × longueur »), galerie, FAQ, avis, export Google Merchant. |
| Commandes | `orders` : panier côté navigateur (localStorage) → `POST /api/orders/`, frais de livraison (seuil de gratuité), emails + PDF de confirmation. |
| Paiement | `payments` : virement bancaire uniquement, QR-facture suisse (IBAN, titulaire…). |
| Comptes clients | **Inexistants** : seuls les comptes admin Django existent. |
| Données | 17 commandes réelles, 5 produits et 3 catégories bois, 4 avis et 3 FAQ générés par `seed_catalog`. |
| Bugs trouvés | Formulaire de contact sans envoi ; boutique limitée à 24 produits (pagination ignorée) ; badge de stock en erreur pour un produit « épuisé » ; commande re-postée jusqu'à 3 fois en cas d'erreur réseau. |

## 2. Correspondance ancien site → nouveau site

| Ancien (bois) | Nouveau (photo) | Traitement |
|---|---|---|
| Catégories Scheite / Pellets / Anzünder | Appareils photo, Objectifs, Éclairage, Vidéo, Accessoires | Nouvelles catégories créées ; anciennes **masquées** (`is_active=False`), pas supprimées |
| 5 produits bois | — | **Masqués**, conservés en base |
| Configurateur « essence × longueur » | Déclinaisons « finition × configuration » (ex. Noir × Kit 24-105) | Même tables et même API, libellés neutres (aucune migration de données) |
| Champ « humidité » | — | Conservé en base et dans l'API, retiré de l'admin et du site |
| Avis / FAQ en allemand (seed) | FAQ française (paiement, expédition, annulation) | Anciens éléments **dépubliés** ; nouvelle FAQ créée |
| Emails, PDF, statuts de commande en allemand | Français, charte noir / lime | Même logique d'envoi |
| URLs `/produkte`, `/agb`, `/datenschutz`, `/impressum`, `/widerrufsrecht` | `/boutique`, `/produit/…`, `/cgv`, `/confidentialite`, `/mentions-legales`, `/retours` | Redirections 308 dans `next.config.ts` |
| Témoignages statiques inventés, chiffres « 4.8/5 », « Schweizer Holz » | — | Supprimés (aucune donnée inventée sur le nouveau site) |
| Google Ads `AW-18329414001` (compte Kaminholz) | `NEXT_PUBLIC_GOOGLE_ADS_ID` | Désactivé tant qu'un identifiant Numérique Photo n'est pas renseigné |

Conservé tel quel : API produits / catégories / commandes / livraison / virement,
calcul des totaux, panier, emails + PDF + QR-facture, admin Jazzmin, export Merchant,
revalidation ISR, scripts de build.

## 3. Changements backend

### Migrations (toutes additives ou de libellés — aucune donnée supprimée)

| Migration | Contenu | Impact données |
|---|---|---|
| `catalog/0010_numerique_photo` | `Category` : + `description`, `image`, `image_url`, `sort_order`, `is_active` · `Product` : + `brand`, `compare_at_price` (prix barré) ; `format_label` et `unit` deviennent facultatifs ; mode de prix par défaut « simple » ; nouveaux badges · `FaqItem` : + `is_published` · libellés admin neutres pour le configurateur | Nouveaux champs vides / valeurs par défaut. SQLite reconstruit les tables en recopiant toutes les colonnes. |
| `contact/0001_initial` | Nouvelle app : `ContactMessage`, `NewsletterSubscriber` | Nouvelles tables |
| `orders/0003_numerique_photo_status_labels` | Libellés des statuts en français | Aucun (SQL no-op) |
| `payments/0003_numerique_photo_labels` | Libellés / valeurs par défaut en français | Aucun |
| `siteconfig/0001_initial`, `0002_create_site_settings` | Nouvelle app « Réglages du site » : table `SiteSettings` (une seule ligne) créée avec l'e-mail contact@numeriquephoto.ch et la devise CHF | Nouvelle table |
| `orders/0004_order_currency` | `Order` : + `currency` (devise figée au moment de la commande) ; libellés des frais de livraison | Commandes existantes : `CHF` (leur devise réelle) |

Risque : faible. Les anciennes valeurs de badge (« Bestseller », « DINplus-zertifiziert »)
restent en base sur les produits bois masqués ; si l'un d'eux est réédité dans l'admin,
choisir un nouveau badge.

### Nouveaux endpoints

- `POST /api/contact/` — enregistre le message (admin « Messages de contact ») et le transfère par email à `ADMIN_NOTIFICATION_EMAIL`.
- `POST /api/newsletter/` — inscription (admin « Abonnés à la newsletter », export CSV).
- Les deux : limitation de débit (5 et 10 envois / heure / IP) et champ piège anti-spam.

### API existante : champs ajoutés, rien retiré

`/api/products/` : + `brand`, `compare_at_price`, `category_slug`, `created_at` ;
recherche étendue à la marque et à la catégorie. `/api/categories/` : catégories actives
seulement, + `description`, `image`, `product_count`.

### Autres fichiers modifiés

`orders/emails.py`, `orders/receipts.py` (français, charte, textes clients échappés dans le PDF),
`payments/qrbill_utils.py`, `catalog/merchant_feed.py` (catégorie Google 141 « Appareils photo
et optique », marque réelle, `sale_price`, liens `/produit/…`), `catalog/signals.py`
(revalidation après commit, catégories incluses), `config/settings.py` (identité `SHOP_*`,
Jazzmin, limitation de débit), `static/images/logo.png`.

### Coordonnées et devise (admin → tout le site)

Admin → **Réglages du site → Coordonnées et devise** : adresse, téléphone, e-mail de contact,
horaires, devise (CHF ou EUR, les deux seules acceptées par la QR-facture), slogan, raison
sociale et numéro IDE. Ces valeurs sont lues par :

- le site (`GET /api/site-settings/`) : pied de page, page Contact, mentions légales, CGV,
  confidentialité, livraison, tous les prix, données structurées ;
- les e-mails de commande (pied de page, adresse de réponse) et les PDF (pied de page, montants,
  QR-code) ; le flux Google Merchant (devise).

À l'enregistrement, Django demande au site de se régénérer (`siteconfig/signals.py` →
`/api/revalidate`, portée « all ») : la modification est visible immédiatement. Un champ vide
n'est pas affiché (ou apparaît « [À compléter] » dans les pages légales).

Changer de devise ne convertit pas les prix ; chaque commande garde la devise dans laquelle elle
a été passée. Le compte d'envoi des e-mails (serveur SMTP, mot de passe) reste dans `.env`.

### Commande de bascule

```bash
python manage.py setup_numerique_photo --dry-run   # affiche ce qui sera fait
python manage.py setup_numerique_photo             # crée les catégories, masque le bois, FAQ FR
```

Idempotente, sans suppression. **Déjà exécutée sur la base locale** (une copie de la base
d'avant refonte est dans `_archive_site_bois/backend/db.sqlite3`). Pour revenir en arrière :
recocher « is active » / « is published » dans l'admin.

## 4. Frontend

- Design system : `src/app/globals.css` (couleurs, typographie Inter, boutons, champs, animations).
- **Contenus à remplacer** :
  - `src/lib/content.ts` — toutes les images (photos Unsplash de démonstration) et les textes du hero ;
  - raison sociale, adresse, IDE, téléphone : **dans l'admin** (« Coordonnées et devise », voir §3) —
    vides pour l'instant → masqués sur le site et affichés « [À compléter : …] » dans les pages légales.
- Les visuels de catégories peuvent être téléversés dans l'admin (ils priment sur `content.ts`).
- Pages : accueil, `/boutique`, `/categorie/[slug]`, `/produit/[slug]`, `/panier` (commande),
  `/a-propos`, `/contact`, `/livraison`, `/cgv`, `/confidentialite`, `/mentions-legales`, `/retours`.
- SEO : titres et descriptions par page, canonical, Open Graph, `sitemap.xml`, `robots.txt`,
  données structurées (WebSite, Store, Product, BreadcrumbList) ; pages filtrées en `noindex`.

## 5. Mise en production

1. **Sauvegarder** la base de production.
2. Backend : déployer le code, puis `python manage.py migrate`, `python manage.py setup_numerique_photo --dry-run`
   puis sans `--dry-run`, `python manage.py collectstatic`.
3. Backend `.env` (copie de `.env.production`) : vérifier `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`,
   `SITE_URL`, `BACKEND_URL` (renseignés pour numeriquephoto.ch / api.numeriquephoto.ch), et les points du §6.
4. Frontend : `npm run build:prod` puis `npm run start` (voir `DEPLOIEMENT.md`).

## 6. Points à compléter avant la mise en ligne

- **Emails** : `.env` / `.env.production` envoient via `contact@numeriquephoto.ch` sur
  `mail.numeriquephoto.ch` (SSL, port 465). Vérifier que `EMAIL_HOST_PASSWORD` est bien le mot de
  passe de cette boîte (le serveur doit accepter la connexion).
- **Coordonnées de l'entreprise** : admin → « Coordonnées et devise ».
- **Textes légaux** (CGV, retours 14 jours, confidentialité) : adaptés de l'ancien site, à faire valider.
- **Coordonnées bancaires** : vérifier titulaire / IBAN dans l'admin (« Réglages du virement bancaire »).
- **Frais de livraison** : conservés (CHF 29, offerts dès CHF 500) — à ajuster dans l'admin.
- **Produits** : le catalogue photo est vide ; ajouter les produits dans l'admin (marque, prix barré
  optionnel, variantes « Boîtier nu / Kit », déclinaisons couleur × kit).
- **Google Ads** : renseigner `NEXT_PUBLIC_GOOGLE_ADS_ID` si un compte existe.
- **API** : `.env.production` du frontend suppose `https://api.numeriquephoto.ch/api` — à confirmer.

## 7. Sécurité — à traiter (non modifié par la refonte)

- Le backend accepte les **prix unitaires envoyés par le navigateur** lors d'une commande : un client
  pourrait les falsifier. Le paiement par virement contrôlé manuellement limite le risque, mais il
  faudrait recalculer les prix côté serveur à partir du produit et de la variante.
- `backend/eeeeee` contient un **mot de passe SMTP en clair** : à supprimer et à changer.
- Les fichiers `.env*` contiennent des secrets : ne pas les versionner ni les partager.

## 8. Tests

```bash
cd backend && venv/Scripts/python.exe manage.py test config catalog orders contact payments siteconfig   # 24 tests
cd frontend && npx eslint src && npx next build
```
