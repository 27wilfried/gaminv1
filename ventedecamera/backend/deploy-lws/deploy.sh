#!/bin/bash
# Installation du backend Numérique Photo sur LWS (livré dans le zip de
# scripts/package_lws.py). Depuis le Terminal cPanel :
#
#   cd ~/public_html/api && unzip -o -q numeriquephoto-backend.zip && rm -f numeriquephoto-backend.zip && bash deploy.sh
#
# Dépendances, sauvegarde de la base, migrations, protection des fichiers du
# serveur (.htaccess), redémarrage, puis contrôles en ligne. Voir DEPLOIEMENT.md.
set -u
cd "$(dirname "$0")" || exit 1
APP_DIR="$(pwd)"
API_URL="https://api.numeriquephoto.ch"
BACKUP_DIR="$HOME/sauvegardes-numeriquephoto"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
PROBLEMS=0

ok() { echo "  OK  $1"; }
warn() { echo "  ATTENTION  $1"; PROBLEMS=$((PROBLEMS + 1)); }
stop() { echo; echo "  ECHEC  $1"; echo; exit 1; }

echo
echo "1. Dossier et configuration"
[ -f manage.py ] && [ -f passenger_wsgi.py ] || stop "Lancez ce script depuis le dossier de l'application (manage.py introuvable)."
[ -f .env ] || stop ".env absent : il est livré seulement lors de la première installation (zip créé sans --sans-base)."
rm -f numeriquephoto-backend.zip
ok "$APP_DIR"

echo
echo "2. Environnement Python"
ACTIVATE="$(ls -d "$HOME/virtualenv/${APP_DIR#"$HOME"/}"/*/bin/activate 2>/dev/null | head -n 1)"
[ -n "$ACTIVATE" ] || stop "Environnement Python introuvable : créez l'application dans cPanel → Setup Python App (racine ${APP_DIR#"$HOME"/})."
# shellcheck disable=SC1090
source "$ACTIVATE"
pip install -q -r requirements.txt || stop "pip install a échoué (voir le message ci-dessus)."
ok "$(python --version), dépendances installées"

echo
echo "3. Sauvegarde de la base puis migrations"
mkdir -p "$BACKUP_DIR"
if [ -f db.sqlite3 ]; then
  python -c "import sqlite3,sys; s=sqlite3.connect('db.sqlite3'); d=sqlite3.connect(sys.argv[1]); s.backup(d); d.close()" \
    "$BACKUP_DIR/db-$STAMP.sqlite3" || stop "Sauvegarde de la base impossible."
  ok "Base sauvegardée : $BACKUP_DIR/db-$STAMP.sqlite3"
fi
python manage.py migrate --noinput || stop "Les migrations ont échoué : la base d'avant est dans $BACKUP_DIR/db-$STAMP.sqlite3."
python manage.py check >/dev/null || stop "python manage.py check signale une erreur."
ok "Base à jour"

echo
echo "4. Protection des fichiers du serveur"
# The app folder is also the web folder: without this, Apache serves any file
# in it as is (db.sqlite3, source code). Only media/ and static/ stay public.
HTACCESS_ADDED=0
if ! grep -q "BEGIN Numerique Photo" .htaccess 2>/dev/null; then
  [ -f .htaccess ] && cp .htaccess "$BACKUP_DIR/htaccess-$STAMP.bak"
  cat >> .htaccess <<'EOF'

# BEGIN Numerique Photo : aucun fichier du serveur servi directement (sauf media et static)
RewriteEngine On
RewriteCond %{REQUEST_URI} !^/(media|static)/
RewriteCond %{REQUEST_FILENAME} -f
RewriteRule ^ - [F]
# END Numerique Photo
EOF
  HTACCESS_ADDED=1
  ok "Règle ajoutée au .htaccess (copie de l'ancien : $BACKUP_DIR/htaccess-$STAMP.bak)"
else
  ok "Règle déjà présente dans le .htaccess"
fi
# Key of the Google Merchant Center feed: created once on the server (update
# zips never replace .env), then shown at the end for Merchant Center.
if ! grep -q '^MERCHANT_FEED_SECRET=.' .env; then
  sed -i '/^MERCHANT_FEED_SECRET=/d' .env
  [ -n "$(tail -c 1 .env)" ] && echo >> .env
  echo "MERCHANT_FEED_SECRET=$(python -c 'import secrets; print(secrets.token_urlsafe(40))')" >> .env
  ok "Clé du flux Google Merchant créée dans .env"
fi
FEED_KEY="$(grep '^MERCHANT_FEED_SECRET=' .env | tail -n 1 | cut -d= -f2- | tr -d '\r')"
chmod 600 .env db.sqlite3 2>/dev/null
ok "Droits restreints sur .env et db.sqlite3"

echo
echo "5. Redémarrage"
mkdir -p tmp && touch tmp/restart.txt
ok "tmp/restart.txt"

echo
echo "6. Contrôles en ligne"
status() { curl -s -o /dev/null -m 20 -w '%{http_code}' "$API_URL$1?verification=$STAMP$RANDOM"; }
CODE=000
for _ in 1 2 3 4 5 6; do
  CODE="$(status /api/site-settings/)"
  [ "$CODE" = "200" ] && break
  sleep 5
done
if [ "$CODE" = "200" ]; then
  ok "L'API répond ($API_URL/api/site-settings/)"
elif [ "$CODE" = "000" ]; then
  warn "Le serveur n'arrive pas à joindre $API_URL : ouvrez $API_URL/api/site-settings/ dans votre navigateur pour vérifier."
else
  warn "L'API répond HTTP $CODE."
  if [ "$HTACCESS_ADDED" = "1" ] && [ "$CODE" = "500" ]; then
    cp "$BACKUP_DIR/htaccess-$STAMP.bak" .htaccess && touch tmp/restart.txt
    warn "La règle .htaccess a été retirée par précaution : envoyez-moi ce message."
  fi
  tail -n 30 "$HOME/logs/passenger.log" 2>/dev/null || tail -n 30 stderr.log 2>/dev/null
fi
if [ "$CODE" = "200" ]; then
  EXPOSED=0
  for file in /db.sqlite3 /.env /manage.py /config/settings.py; do
    FILE_CODE="$(status "$file")"
    if [ "$FILE_CODE" = "200" ] || [ "$FILE_CODE" = "206" ]; then
      warn "$file est téléchargeable (HTTP $FILE_CODE) : envoyez-moi ce message."
      EXPOSED=1
    fi
  done
  [ "$EXPOSED" = "0" ] && ok "Fichiers du serveur non téléchargeables (vérifié : db.sqlite3, .env, code source)"
  [ "$(status /admin/login/)" = "200" ] && ok "Admin : $API_URL/admin/" || warn "L'admin ne répond pas 200."
  FEED_CODE="$(curl -s -o /dev/null -m 30 -w '%{http_code}' "$API_URL/api/merchant-feed.csv?key=$FEED_KEY")"
  NO_KEY_CODE="$(status /api/merchant-feed.csv)"
  if [ "$FEED_CODE" = "200" ] && [ "$NO_KEY_CODE" = "403" ]; then
    ok "Flux Google Merchant : répond avec la clé, refusé sans (HTTP 403)"
  else
    warn "Flux Google Merchant : HTTP $FEED_CODE avec la clé, $NO_KEY_CODE sans (attendu : 200 et 403)."
  fi
fi

echo
echo "Adresse du flux à coller dans Google Merchant Center (à garder privée) :"
echo "  $API_URL/api/merchant-feed.csv?key=$FEED_KEY"
echo
if [ "$PROBLEMS" = "0" ]; then
  echo "Installation terminée : tout est vert."
else
  echo "Installation terminée avec $PROBLEMS point(s) à regarder (ci-dessus)."
fi
echo
