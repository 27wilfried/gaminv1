"""Prépare le paquet de déploiement LWS du backend : deploy/numeriquephoto-backend.zip

    venv/Scripts/python.exe scripts/package_lws.py              # première mise en ligne (avec la base et le .env)
    venv/Scripts/python.exe scripts/package_lws.py --sans-base  # mise à jour du code (base et .env du serveur conservés)

Contenu : le code Django, les fichiers statiques déjà générés (pas de
collectstatic sur le serveur), les médias, deploy.sh (installation sur le
serveur) et, pour la première mise en ligne seulement, un instantané de
db.sqlite3 et .env.production renommé en .env. Une mise à jour ne livre ni
la base ni le .env : les commandes et le mot de passe e-mail corrigés sur le
serveur sont conservés. Exclus : venv, caches Python, .env local, fichiers
de travail. Le zip est ensuite extrait dans un dossier temporaire et
démarré comme le ferait Passenger (passenger_wsgi.py, autre dossier courant),
avec quelques requêtes de contrôle. Voir DEPLOIEMENT.md.
"""
import io
import os
import re
import runpy
import sqlite3
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "deploy"
ZIP = OUT / "numeriquephoto-backend.zip"
API_HOST = "api.numeriquephoto.ch"
WITH_DB = "--sans-base" not in sys.argv

DIRS = ["catalog", "config", "contact", "orders", "payments", "siteconfig", "static", "staticfiles", "media"]
FILES = ["manage.py", "passenger_wsgi.py", "requirements.txt"]


def ok(text):
    print(f"  OK  {text}")


def fail(text):
    print(f"\n  ECHEC  {text}\n")
    sys.exit(1)


def read_env(path):
    values = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        match = re.match(r"^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$", line)
        if match:
            values[match.group(1)] = match.group(2)
    return values


print("\n1. Configuration de production (.env.production)")
env_file = ROOT / ".env.production"
prod = read_env(env_file)
if prod.get("DEBUG", "").lower() not in ("false", "0"):
    fail("DEBUG doit valoir False dans .env.production.")
if len(prod.get("SECRET_KEY", "")) < 40 or "insecure" in prod.get("SECRET_KEY", ""):
    fail("SECRET_KEY absente ou trop faible dans .env.production.")
if API_HOST not in prod.get("ALLOWED_HOSTS", ""):
    fail(f"{API_HOST} absent de ALLOWED_HOSTS.")
for key in ("SITE_URL", "BACKEND_URL", "REVALIDATE_SECRET", "MERCHANT_FEED_SECRET", "CORS_ALLOWED_ORIGINS", "EMAIL_HOST_PASSWORD"):
    if not prod.get(key):
        fail(f"{key} absent de .env.production.")
ok("DEBUG=False, SECRET_KEY, ALLOWED_HOSTS, URLs, secrets (revalidation, flux Google) et e-mail présents")

print("\n2. Fichiers statiques")
python = sys.executable
result = subprocess.run(
    [python, "manage.py", "collectstatic", "--noinput", "--clear"],
    cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace",
)
if result.returncode != 0:
    fail(f"collectstatic a échoué :\n{result.stderr[-2000:]}")
ok(result.stdout.strip().splitlines()[-1])

print("\n3. Création du zip")
OUT.mkdir(exist_ok=True)
if ZIP.exists():
    ZIP.unlink()
skip_dirs = {"__pycache__"}
with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as archive:
    for name in FILES:
        archive.write(ROOT / name, name)
    # LF line endings: bash on the server rejects Windows ones.
    archive.writestr("deploy.sh", (ROOT / "deploy-lws" / "deploy.sh").read_bytes().replace(b"\r\n", b"\n"))
    for folder in DIRS:
        for path in sorted((ROOT / folder).rglob("*")):
            if path.is_file() and not skip_dirs.intersection(path.parts) and path.suffix != ".pyc":
                archive.write(path, path.relative_to(ROOT).as_posix())
    if WITH_DB:
        archive.write(env_file, ".env")
    # Consistent snapshot even if the local runserver is using the database.
    snapshot_dir = tempfile.TemporaryDirectory()
    snapshot = Path(snapshot_dir.name) / "db.sqlite3"
    source, target = sqlite3.connect(ROOT / "db.sqlite3"), sqlite3.connect(snapshot)
    source.backup(target)
    source.close(), target.close()
    if WITH_DB:
        archive.write(snapshot, "db.sqlite3")
names = zipfile.ZipFile(ZIP).namelist()
required_entries = ["passenger_wsgi.py", "manage.py", "deploy.sh", "config/settings.py", "staticfiles/images/logo.png"]
if WITH_DB:
    required_entries += ["db.sqlite3", ".env"]
elif "db.sqlite3" in names or ".env" in names:
    fail("db.sqlite3 et .env ne doivent pas être dans un zip de mise à jour.")
for required in required_entries:
    if required not in names:
        fail(f"Entrée manquante dans le zip : {required}")
forbidden = [n for n in names if n.startswith(("venv/", "deploy/")) or "__pycache__" in n or n in ("eeeeee", ".env.production")]
if forbidden:
    fail(f"Fichiers à ne pas livrer : {forbidden[:5]}")
ok(f"{len(names)} fichiers, {ZIP.stat().st_size / 1024 / 1024:.1f} Mo (sans venv, caches ni fichiers de travail)")
ok("Base de données et .env inclus (première mise en ligne)" if WITH_DB else "Base de données et .env NON inclus : ceux du serveur sont conservés")

print("\n4. Démarrage comme sur le serveur (passenger_wsgi.py)")
check = r'''
import io, json, os, runpy, sys
app_dir, host = sys.argv[1], sys.argv[2]
os.chdir(os.path.expanduser("~"))  # Passenger may start from another folder
os.environ.pop("DJANGO_SETTINGS_MODULE", None)
application = runpy.run_path(os.path.join(app_dir, "passenger_wsgi.py"))["application"]
from django.conf import settings
assert settings.DEBUG is False, "DEBUG actif : .env non trouvé"
assert host in settings.ALLOWED_HOSTS, "ALLOWED_HOSTS par défaut : .env non trouvé"

def get(path, query=""):
    status = {}
    environ = {"REQUEST_METHOD": "GET", "PATH_INFO": path, "QUERY_STRING": query, "SERVER_NAME": host,
               "SERVER_PORT": "443", "HTTP_HOST": host, "wsgi.url_scheme": "https", "wsgi.input": io.BytesIO(),
               "wsgi.errors": sys.stderr, "wsgi.version": (1, 0), "wsgi.multithread": False,
               "wsgi.multiprocess": True, "wsgi.run_once": False, "SERVER_PROTOCOL": "HTTP/1.1"}
    body = b"".join(application(environ, lambda s, h, *a: status.setdefault("s", s)))
    return int(status["s"].split()[0]), body

code, body = get("/api/site-settings/")
assert code == 200 and json.loads(body)["currency"], f"/api/site-settings/ HTTP {code}"
for path in ("/api/categories/", "/api/products/", "/admin/login/", "/static/images/logo.png"):
    code, _ = get(path)
    assert code == 200, f"{path} HTTP {code}"
assert get("/api/merchant-feed.csv")[0] == 403, "flux Google accessible sans clé"
code, body = get("/api/merchant-feed.csv", "key=" + settings.MERCHANT_FEED_SECRET)
assert code == 200 and body.decode("utf-8-sig").startswith("id,title"), f"flux Google HTTP {code}"
print("ok")
'''
with tempfile.TemporaryDirectory() as tmp:
    zipfile.ZipFile(ZIP).extractall(tmp)
    if not WITH_DB:  # for the test only
        Path(tmp, "db.sqlite3").write_bytes(snapshot.read_bytes())
        Path(tmp, ".env").write_bytes(env_file.read_bytes())
    result = subprocess.run(
        [python, "-c", check, tmp, API_HOST], capture_output=True, text=True, encoding="utf-8", errors="replace",
        env={k: v for k, v in os.environ.items() if not k.startswith(("DEBUG", "ALLOWED_HOSTS", "SECRET_KEY"))},
    )
    if result.returncode != 0 or "ok" not in result.stdout:
        fail(f"Le paquet ne démarre pas :\n{(result.stderr or result.stdout)[-3000:]}")
ok("Réglages de production chargés depuis .env, API, admin, fichiers statiques et flux Google (clé exigée) répondent")
snapshot_dir.cleanup()

print(f"\nPaquet prêt\n  {ZIP}\n")
