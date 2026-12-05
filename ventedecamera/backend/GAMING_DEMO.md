# PLAYER ONE — catalogue de démonstration

Le frontend utilise les API Django existantes ; aucun catalogue parallèle.

Depuis le dossier backend : `venv/Scripts/python.exe manage.py seed_gaming_demo`.
La commande sauvegarde la base SQLite locale dans backups/, archive les six anciennes références DEMO-CT sans les supprimer, puis crée/met à jour six consoles DEMO-GAME. Les commandes ne sont pas modifiées. Seuls DEBUG activé et le db.sqlite3 local de ce projet sont acceptés.

Le mode de démonstration existant est conservé : marqueur .container-demo côté Django et NEXT_PUBLIC_CONTAINER_DEMO=true côté frontend. Les noms historiques de ces réglages sont conservés pour compatibilité. Ils bloquent la commande réelle et isolent le panier sous la clé player-one-demo-cart. Produits, prix, états et disponibilités sont fictifs. La devise reste celle des réglages de la boutique (CHF dans cet aperçu).

Les photographies sont des illustrations Pexels, sources dans frontend/public/images/gaming/CREDITS.md. Aucun partenariat avec Sony, Microsoft ou Nintendo n’est revendiqué. PLAYER ONE est une identité de travail pour la présentation.

Avant toute mise en vente réelle, remplacer les références de démonstration et les coordonnées héritées, vérifier prix/caractéristiques/stock/livraison, puis désactiver explicitement le mode démo. Aucun déploiement n’est réalisé par ce changement.
