# Configuration existante de l’entreprise

Écran Django Admin : `/admin/siteconfig/sitesettings/1/change/` (compte autorisé requis).
Le modèle `SiteSettings` reste unique ; aucun champ ni modèle supplémentaire n’est créé.

| Groupe | Champs existants |
| --- | --- |
| Identité | Raison sociale, slogan, IDE |
| Contact | Rue, code postal, ville, pays, téléphone, e-mail, horaires |
| Devise | CHF ou EUR |

Le slogan, la raison sociale, les coordonnées et les horaires sont affichés dans les emplacements correspondants. La devise alimente l’en-tête, les prix et les nouvelles commandes. La raison sociale, lorsqu’elle est remplie, est aussi utilisée pour identifier l’entreprise dans les e-mails et les récapitulatifs PDF. La marque graphique reste PLAYER ONE : aucun champ de nom commercial ou de logo n’existe dans le modèle.

L’API `GET /api/site-settings/` expose explicitement ces seuls champs publics. Les écritures REST sont interdites ; la modification se fait via les permissions Django Admin. Le frontend relit cette configuration à chaque chargement, sans cache persistant. Recharger une page ouverte pour voir une modification ; les clés SMTP et les coordonnées bancaires ne sont pas exposées par cette API.

Les modèles existants de paiement et de livraison conservent leurs propres écrans admin et API : les coordonnées bancaires sont réservées aux instructions après commande. Les changements de devise ne convertissent pas les prix ; les commandes passées gardent leur devise d’origine.

Les valeurs vides sont masquées dans les pages commerciales ou indiquées à compléter dans les pages légales. En cas d’API indisponible, des valeurs de secours permettent au site de rester accessible.

Aucune TVA ni nouvelle politique éditable n’est ajoutée : ces champs ne font pas partie du modèle actuel.
