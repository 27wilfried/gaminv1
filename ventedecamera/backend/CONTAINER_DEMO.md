# Aperçu conteneurs

Le catalogue de démonstration est enregistré dans la base SQLite Django locale, et servi par les API existantes (aucune liste parallèle côté frontend).

Depuis backend : `venv/Scripts/python.exe manage.py seed_container_demo`.
La commande est idempotente, refuse une base autre que le db.sqlite3 de ce projet ou DEBUG désactivé, sauvegarde la base entière dans backups/ avant toute mutation, remplace les catégories photo et leurs produits, puis crée/met à jour six références DEMO-CT-1 à 6. Les commandes et autres applications sont préservées. Les catégories de conteneurs non ciblées sont conservées.

Le marqueur `.container-demo` bloque les POST de commandes au niveau Django. `NEXT_PUBLIC_CONTAINER_DEMO=true` dans frontend/.env.local affiche la bannière, sépare le panier de démonstration, désactive la validation côté frontend et masque les données structurées commerciales. Les prix utilisent la devise existante du site (CHF), sans changer les coordonnées ou les commandes.

Les photos sont des illustrations réelles sous licence Pexels ; sources et conditions dans frontend/public/images/containers/CREDITS.md. Les prix, stocks, états et dimensions sont fictifs.

Pour quitter la démo, remplacer les références DEMO par des produits réels, conserver au préalable une sauvegarde, retirer le marqueur et désactiver NEXT_PUBLIC_CONTAINER_DEMO, puis redémarrer les deux serveurs. Ne pas désactiver les protections tant que les références fictives restent en vente. Restauration locale possible depuis la sauvegarde SQLite, serveurs arrêtés ; elle restaure aussi les autres données à leur état de sauvegarde.
