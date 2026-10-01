#!/bin/bash
# Installation d'une nouvelle version du site Numérique Photo sur LWS (cPanel).
#
# Dans le Terminal cPanel, depuis la racine de l'application Node.js :
#
#   cd ~/public_html/frontend && rm -rf _nouveau && unzip -q numeriquephoto-frontend.zip -d _nouveau && bash _nouveau/deploy.sh
#
# Le script installe la nouvelle version (la précédente est gardée pour un
# retour arrière), corrige les droits des fichiers, redémarre l'application
# puis vérifie le site en ligne. Il s'arrête avec un message clair au premier
# problème. Voir DEPLOIEMENT.md.
#
# Vérifier le site sans rien réinstaller :  cd ~/public_html/frontend && bash deploy.sh --verifier

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ "${1:-}" = "--verifier" ]; then
  MODE=verifier
  APP_ROOT="$SCRIPT_DIR"
  PKG_DIR=""
else
  MODE=installer
  PKG_DIR="$SCRIPT_DIR"
  APP_ROOT="$(dirname "$PKG_DIR")"
  # Installing only ever runs from the freshly unzipped _nouveau/ folder: run
  # from the application root, the script would take the home folder for it.
  if [ "$(basename "$PKG_DIR")" != "_nouveau" ]; then
    printf '\n  Pour installer un nouveau zip :\n    cd %s && rm -rf _nouveau && unzip -q numeriquephoto-frontend.zip -d _nouveau && bash _nouveau/deploy.sh\n' "$SCRIPT_DIR"
    printf '  Pour vérifier le site sans rien installer :\n    cd %s && bash deploy.sh --verifier\n\n' "$SCRIPT_DIR"
    exit 1
  fi
fi
cd "$APP_ROOT" || exit 1

WARNINGS=0
ok()    { printf '  \033[32mOK\033[0m  %s\n' "$*"; }
warn()  { printf '  \033[33m!!\033[0m  %s\n' "$*"; WARNINGS=$((WARNINGS + 1)); }
fail()  { printf '\n  \033[31mECHEC\033[0m  %s\n\n' "$*"; exit 1; }
title() { printf '\n\033[1m%s\033[0m\n' "$*"; }
env_value() { grep "^$1=" "$2" 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^"//' -e 's/"$//'; }

ROLLBACK="cd $APP_ROOT && mv current current.en-panne && mv current.precedent current && touch tmp/restart.txt"

if [ "$MODE" = "installer" ]; then

# --- 1. Contrôle du paquet ---------------------------------------------------
title "1. Paquet"
# .next-lws = dossier de build du paquet (voir scripts/package-lws.mjs).
for f in app.js BUILD-INFO.txt current/server.js current/.next-lws/BUILD_ID current/.env.production current/node_modules/next/package.json; do
  [ -e "$PKG_DIR/$f" ] || fail "Fichier manquant dans le paquet : $f. Refaites le zip avec « npm run package:lws »."
done
ok "Paquet complet ($(grep '^Build' "$PKG_DIR/BUILD-INFO.txt" | head -1))"

case "$APP_ROOT" in
  */public_html)
    fail "La racine de l'application ne peut pas être public_html lui-même : utilisez un sous-dossier (ex. public_html/frontend)." ;;
  */public_html/*)
    # Reachable from the web: step 4 checks online that the server files (and
    # the secret in .env.production) can't be downloaded — on LWS, .env files
    # answer 403 and Passenger answers every other path.
    ok "Racine de l'application : $APP_ROOT (accès aux fichiers contrôlé à l'étape 4)" ;;
  *)
    ok "Racine de l'application : $APP_ROOT" ;;
esac

# --- 2. Liaison avec « Setup Node.js App » ----------------------------------
title "2. Configuration cPanel"
HTACCESS="$(grep -l -s "PassengerAppRoot \"$APP_ROOT\"" "$HOME"/public_html/.htaccess "$HOME"/public_html/*/.htaccess "$HOME"/*/.htaccess 2>/dev/null | head -1)"
if [ -z "$HTACCESS" ]; then
  warn "Aucun domaine n'est relié à $APP_ROOT. Dans « Setup Node.js App », vérifiez : Application root = ${APP_ROOT#"$HOME"/}, Application URL = numeriquephoto.ch, Application startup file = app.js."
else
  DOCROOT="$(dirname "$HTACCESS")"
  ok "Domaine relié (dossier du domaine : $DOCROOT)"
  STARTUP="$(grep -s '^PassengerStartupFile' "$HTACCESS" | awk '{print $2}' | tr -d '"')"
  if [ "$STARTUP" = "app.js" ]; then
    ok "Fichier de démarrage : app.js"
  else
    warn "Fichier de démarrage configuré : « $STARTUP » (attendu : app.js). Corrigez-le dans « Setup Node.js App »."
  fi
  NODE_BIN="$(sed -n 's/^PassengerNodejs[[:space:]]*"\{0,1\}\([^"]*\)"\{0,1\}[[:space:]]*$/\1/p' "$HTACCESS" | head -1)"
  NODE_VERSION=""
  [ -n "$NODE_BIN" ] && [ -x "$NODE_BIN" ] && NODE_VERSION="$("$NODE_BIN" -v 2>/dev/null | tr -d v)"
  if echo "$NODE_VERSION" | grep -q -E '^[0-9]+\.[0-9]+'; then
    NODE_MAJOR="${NODE_VERSION%%.*}"; NODE_MINOR="$(echo "$NODE_VERSION" | cut -d. -f2)"
    if [ "$NODE_MAJOR" -gt 20 ] || { [ "$NODE_MAJOR" -eq 20 ] && [ "$NODE_MINOR" -ge 9 ]; }; then
      ok "Node.js $NODE_VERSION"
    else
      fail "Node.js $NODE_VERSION : Next.js 16 exige Node 20.9 ou plus. Choisissez une version 20 (≥ 20.9) ou 22 dans « Setup Node.js App », puis relancez ce script."
    fi
  else
    warn "Version de Node.js non vérifiable : assurez-vous d'avoir choisi 20.9 ou plus (22 conseillé) dans « Setup Node.js App »."
  fi
  # La page d'attente LWS masque le site tant qu'elle est dans le dossier du domaine.
  for page in index.html index.htm index.php default.html default.htm; do
    [ -f "$DOCROOT/$page" ] || continue
    if grep -q -s "avec LWS" "$DOCROOT/$page"; then
      mv "$DOCROOT/$page" "$DOCROOT/$page.page-attente-lws" && ok "Page d'attente LWS désactivée (renommée en $page.page-attente-lws)"
    else
      warn "$DOCROOT/$page existe et risque d'être affiché à la place du site : renommez-le si ce n'est pas voulu."
    fi
  done
fi
[ -e "app.js." ] && warn "Un fichier « app.js. » (avec un point final) traîne dans $APP_ROOT : supprimez-le."

# --- 3. Installation ---------------------------------------------------------
title "3. Installation"
rm -rf current.precedent current.en-panne
PREVIOUS=""
if [ -d current ]; then
  mv current current.precedent || fail "Impossible de mettre de côté la version en place."
  PREVIOUS=" (précédente gardée dans current.precedent/)"
fi
mv "$PKG_DIR/current" current || fail "Impossible d'installer la nouvelle version."
cp "$PKG_DIR/app.js" app.js && cp "$PKG_DIR/BUILD-INFO.txt" BUILD-INFO.txt && cp "$PKG_DIR/deploy.sh" deploy.sh
rm -f current/.env.local
chmod -R u+rwX,go+rX current && chmod 644 app.js BUILD-INFO.txt && chmod 600 current/.env.production
ok "Nouvelle version installée dans current/$PREVIOUS"
ok "Droits des fichiers corrigés"

mkdir -p tmp && touch tmp/restart.txt
ok "Redémarrage demandé"

fi  # fin de l'installation

[ -f current/.env.production ] || fail "Aucune version installée dans $APP_ROOT/current."
mkdir -p tmp

# --- 4. Vérification en ligne -------------------------------------------------
title "4. Vérification du site en ligne"
SITE_URL="$(env_value NEXT_PUBLIC_SITE_URL current/.env.production)"
API_URL="$(env_value NEXT_PUBLIC_API_URL current/.env.production)"
SECRET="$(env_value REVALIDATE_SECRET current/.env.production)"
BUILD_ID="$(cat current/.next-lws/BUILD_ID 2>/dev/null)"
PAGE="tmp/verification-accueil.html"

# Passenger may keep serving the previous version for a few seconds after the
# restart request: wait until the page carries the installed build number. The
# query string gets past LWS's Varnish cache, to check the server itself.
CODE=000
for attempt in $(seq 1 18); do
  CODE="$(curl -s -o "$PAGE" -m 30 -w '%{http_code}' "$SITE_URL/?verification=$BUILD_ID-$attempt")"
  [ "$CODE" = "200" ] && grep -q -s -F "$BUILD_ID" "$PAGE" && break
  sleep 5
done
if [ "$CODE" = "200" ] && ! grep -q -s -F "$BUILD_ID" "$PAGE"; then
  grep -q -s "avec LWS" "$PAGE" && fail "La page d'attente LWS est toujours affichée : supprimez ou renommez index.html dans le dossier du domaine."
  fail "Le site répond, mais pas avec la version installée (build $BUILD_ID). Dans « Setup Node.js App », cliquez RESTART (ou STOP APP puis START APP), puis : cd $APP_ROOT && bash deploy.sh --verifier"
fi

if [ "$CODE" != "200" ]; then
  printf '\n  Réponse de %s : HTTP %s\n' "$SITE_URL" "$CODE"
  LOG="$(ls -t "$HOME"/logs/passenger.log "$APP_ROOT"/stderr.log "$APP_ROOT"/logs/*.log 2>/dev/null | head -1)"
  if [ -n "$LOG" ]; then
    printf '  Dernières lignes de %s :\n' "$LOG"
    tail -n 25 "$LOG" | sed 's/^/    /'
  fi
  cat <<EOF

  Pistes :
    - « Cannot fork() » / « Resource temporarily unavailable » : dans « Setup Node.js App »,
      cliquez STOP APP puis START APP (un simple redémarrage ne suffit pas).
    - « Cannot find module » : le fichier de démarrage doit être exactement app.js.
    - 503 juste après l'installation : attendez 1 minute puis vérifiez à nouveau :
      cd $APP_ROOT && bash deploy.sh --verifier
  Revenir à la version précédente :
    $ROLLBACK
EOF
  fail "Le site ne répond pas correctement."
fi

ok "Page d'accueil servie par la version installée (build $BUILD_ID)"
grep -q -s -E "localhost:[0-9]+|127\.0\.0\.1:[0-9]+" "$PAGE" && fail "La page contient une adresse locale (localhost) : le build n'a pas utilisé .env.production. Refaites le paquet avec « npm run package:lws »."
ok "Aucune adresse locale dans la page"

case "$APP_ROOT" in
  */public_html/*)
    WEB_PATH="${APP_ROOT#*/public_html/}"
    SECRET_CODE="$(curl -s -o /dev/null -m 30 -w '%{http_code}' "$SITE_URL/$WEB_PATH/current/.env.production")"
    if [ "$SECRET_CODE" = "200" ]; then
      fail "$SITE_URL/$WEB_PATH/current/.env.production est téléchargeable : créez $APP_ROOT/.htaccess contenant les deux lignes « RewriteEngine On » et « RewriteRule ^ - [F,L] »."
    fi
    ok "Fichiers du serveur inaccessibles depuis le web (HTTP $SECRET_CODE)" ;;
esac

ASSET="$(grep -o '/_next/static/[^"]*\.js' "$PAGE" | head -1)"
if [ -n "$ASSET" ]; then
  ASSET_CODE="$(curl -s -o /dev/null -m 30 -w '%{http_code}' "$SITE_URL$ASSET")"
  if [ "$ASSET_CODE" = "200" ]; then
    ok "Fichiers JavaScript/CSS accessibles"
  else
    fail "Les fichiers statiques répondent HTTP $ASSET_CODE ($ASSET) : relancez « chmod -R u+rwX,go+rX $APP_ROOT/current »."
  fi
fi

# LWS's Varnish must not keep pages (app.js sends « Cache-Control: private,
# no-cache »): the same new URL requested twice must not come back as a HIT.
CACHE_TEST="$SITE_URL/?test-cache=$(date +%s)"
curl -s -o /dev/null -m 30 "$CACHE_TEST"
if curl -s -D - -o /dev/null -m 30 "$CACHE_TEST" | tr -d '\r' | grep -q -i -E '^(edge-cache-engine-hit|x-cache|x-litespeed-cache): *hit'; then
  warn "Le cache de LWS (Varnish) garde les pages malgré les en-têtes du site : après une mise à jour ou une modification dans l'admin, d'anciennes pages seraient servies. Désactivez ce cache pour numeriquephoto.ch dans votre espace LWS."
else
  ok "Le cache de LWS ne garde pas les pages : mises à jour visibles immédiatement"
fi
# The home page as visitors get it: a copy cached before this installation
# (e.g. the LWS waiting page) may survive a few minutes.
curl -s -o "$PAGE" -m 30 "$SITE_URL/"
if ! grep -q -s -F "$BUILD_ID" "$PAGE"; then
  warn "Le cache de LWS sert encore une ancienne copie de l'adresse $SITE_URL/ : elle sera remplacée d'elle-même sous quelques minutes (ou videz le cache dans votre espace LWS). Le site lui-même est à jour."
fi

NO_SECRET="$(curl -s -o /dev/null -m 30 -w '%{http_code}' -X POST "$SITE_URL/revalidate")"
WITH_SECRET="$(curl -s -m 30 -X POST -H "Content-Type: application/json" -H "x-revalidate-secret: $SECRET" -d '{"scope":"all"}' "$SITE_URL/revalidate")"
if [ "$NO_SECRET" = "401" ] && echo "$WITH_SECRET" | grep -q '"revalidated":true'; then
  ok "Mise à jour instantanée depuis l'admin opérationnelle (/revalidate)"
else
  warn "La route /revalidate ne répond pas comme prévu (sans secret : HTTP $NO_SECRET) : les changements de l'admin mettront jusqu'à 1 minute à apparaître."
fi

API_CODE="$(curl -s -o /dev/null -m 30 -w '%{http_code}' "$API_URL/site-settings/")"
if [ "$API_CODE" = "200" ]; then
  ok "API joignable ($API_URL)"
else
  warn "API injoignable ($API_URL → HTTP $API_CODE) : le site s'affiche, mais sans catégories ni produits, et les commandes / le formulaire de contact échoueront tant que le backend n'est pas en ligne. Aucun nouveau build ne sera nécessaire : les pages se mettent à jour d'elles-mêmes une fois l'API en ligne."
fi

rm -f "$PAGE"
[ "$MODE" = "installer" ] && [ "$(basename "$PKG_DIR")" = "_nouveau" ] && rm -rf "$PKG_DIR"

title "Terminé"
if [ "$WARNINGS" -gt 0 ]; then
  printf '  Site en ligne : %s — %s point(s) à regarder ci-dessus.\n' "$SITE_URL" "$WARNINGS"
else
  printf '  Site en ligne : %s — tout est vert.\n' "$SITE_URL"
fi
printf '  Retour à la version précédente si besoin :\n    %s\n\n' "$ROLLBACK"
