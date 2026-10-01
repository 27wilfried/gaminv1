/**
 * Prépare le paquet de déploiement LWS : deploy/numeriquephoto-frontend.zip
 *
 *   npm run package:lws
 *
 * 1. Build de production propre dans .next-lws, recréé à chaque fois (aucune
 *    page ni donnée en cache d'un ancien build ; le .next d'un `next dev` en
 *    cours n'est pas touché), avec les seules valeurs de .env.production.
 * 2. Assemblage du serveur autonome (output: "standalone") avec ses fichiers
 *    statiques, app.js (point d'entrée Passenger) et deploy.sh (installation).
 * 3. Contrôles bloquants : aucune adresse locale, bonne URL d'API, secret de
 *    revalidation présent, ni cache ni fichier de développement.
 * 4. Démarrage réel du paquet (node app.js) et test de quelques pages, puis zip.
 *
 * Voir DEPLOIEMENT.md pour l'installation sur le serveur.
 */
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PKG_NAME = "numeriquephoto-frontend";
// Build folder of the package (next.config.ts reads NEXT_DIST_DIR); also
// hard-coded in deploy-lws/deploy.sh.
const DIST = ".next-lws";
const DEPLOY_DIR = join(ROOT, "deploy");
const PKG = join(DEPLOY_DIR, PKG_NAME);
const CURRENT = join(PKG, "current");
const ZIP = join(DEPLOY_DIR, `${PKG_NAME}.zip`);
const ENV_LOCAL = join(ROOT, ".env.local");
const ENV_LOCAL_BACKUP = join(ROOT, ".env.local.dev-backup");
const TAR = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");

const step = (text) => console.log(`\n\x1b[1m${text}\x1b[0m`);
const ok = (text) => console.log(`  \x1b[32mOK\x1b[0m  ${text}`);
function fail(text) {
  console.error(`\n  \x1b[31mECHEC\x1b[0m  ${text}\n`);
  process.exit(1);
}

function readEnv(file) {
  const values = {};
  if (!existsSync(file)) return values;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^"(.*)"$/, "$1");
  }
  return values;
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

// --- 1. Configuration de production ------------------------------------------
step("1. Configuration de production (.env.production)");
const prod = readEnv(join(ROOT, ".env.production"));
const apiUrl = prod.NEXT_PUBLIC_API_URL ?? "";
const siteUrl = prod.NEXT_PUBLIC_SITE_URL ?? "";
const isLocal = (url) => /localhost|127\.0\.0\.1/.test(url);
if (!url(apiUrl) || !apiUrl.startsWith("https://") || isLocal(apiUrl)) fail(`NEXT_PUBLIC_API_URL invalide dans .env.production : « ${apiUrl} ».`);
if (!url(siteUrl) || !siteUrl.startsWith("https://") || isLocal(siteUrl)) fail(`NEXT_PUBLIC_SITE_URL invalide dans .env.production : « ${siteUrl} ».`);
if ((prod.REVALIDATE_SECRET ?? "").length < 16) fail("REVALIDATE_SECRET absent ou trop court dans .env.production (il doit être identique à celui du backend).");
ok(`API : ${apiUrl}`);
ok(`Site : ${siteUrl}`);
ok("Secret de revalidation présent");

function url(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

// Local development addresses that must never reach the production bundle.
const local = readEnv(ENV_LOCAL);
const forbidden = new Set(["localhost:8000", "127.0.0.1:8000", "localhost:4321", "127.0.0.1:4321", "localhost:3000", "127.0.0.1:3000"]);
for (const value of [local.NEXT_PUBLIC_API_URL, local.NEXT_PUBLIC_SITE_URL]) {
  if (url(value)?.port) forbidden.add(url(value).host);
}

// --- 2. Build propre --------------------------------------------------------
step(`2. Build de production propre (${DIST})`);
if (existsSync(ENV_LOCAL_BACKUP) && !existsSync(ENV_LOCAL)) renameSync(ENV_LOCAL_BACKUP, ENV_LOCAL); // previous run interrupted
try {
  rmSync(join(ROOT, DIST), { recursive: true, force: true });
} catch (err) {
  fail(`Impossible de supprimer ${DIST} (${err.code}) : fermez les programmes qui l'utilisent puis relancez.`);
}

// Next.js never overrides a variable already present in the environment: the
// build gets every .env.production value (keys only found in .env.local are
// blanked), so .env.production wins without touching .env.local or a running
// `next dev`. Variables of the current shell are dropped for the same reason.
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_DIST_DIR: DIST };
for (const key of Object.keys(env)) if (key.startsWith("NEXT_PUBLIC_") || key === "REVALIDATE_SECRET") delete env[key];
for (const key of Object.keys(local)) env[key] = "";
Object.assign(env, prod);
const buildStatus = spawnSync("npx", ["next", "build"], { cwd: ROOT, stdio: "inherit", shell: true, env }).status;
if (buildStatus !== 0) fail("Le build a échoué (voir ci-dessus).");
ok("Build terminé avec les valeurs de .env.production");

// --- 3. Assemblage ----------------------------------------------------------
step("3. Assemblage du paquet");
const standalone = join(ROOT, DIST, "standalone");
if (!existsSync(join(standalone, "server.js"))) fail(`${DIST}/standalone/server.js absent : vérifiez output: "standalone" dans next.config.ts.`);
rmSync(DEPLOY_DIR, { recursive: true, force: true });
mkdirSync(PKG, { recursive: true });
cpSync(standalone, CURRENT, { recursive: true });
cpSync(join(ROOT, DIST, "static"), join(CURRENT, DIST, "static"), { recursive: true });
cpSync(join(ROOT, "public"), join(CURRENT, "public"), { recursive: true });
rmSync(join(CURRENT, DIST, "cache"), { recursive: true, force: true });
rmSync(join(CURRENT, ".env.local"), { force: true });

// Scripts run on Linux: force LF line endings (a CRLF deploy.sh fails in bash).
for (const file of ["app.js", "deploy.sh"]) {
  writeFileSync(join(PKG, file), readFileSync(join(ROOT, "deploy-lws", file), "utf8").replace(/\r\n/g, "\n"));
}
const buildId = readFileSync(join(CURRENT, DIST, "BUILD_ID"), "utf8").trim();
const nextVersion = JSON.parse(readFileSync(join(CURRENT, "node_modules", "next", "package.json"), "utf8")).version;
writeFileSync(
  join(PKG, "BUILD-INFO.txt"),
  [
    `Build ${buildId} du ${new Date().toLocaleString("fr-CH")}`,
    `Next.js ${nextVersion} (standalone) — Node.js 20.9 ou plus requis sur le serveur`,
    `API : ${apiUrl}`,
    `Site : ${siteUrl}`,
    "",
  ].join("\n")
);
ok(`Build ${buildId} (Next.js ${nextVersion})`);

// --- 4. Contrôles -------------------------------------------------------------
step("4. Contrôles du paquet");
const rel = (file) => relative(PKG, file).replaceAll("\\", "/");
const files = walk(PKG);
const devFiles = files.filter((f) => /(^|\/)\.env\.local/.test(rel(f)));
if (devFiles.length) fail(`Fichier de développement dans le paquet : ${devFiles.map(rel).join(", ")}`);
if (existsSync(join(CURRENT, DIST, "cache")) || existsSync(join(CURRENT, DIST, "dev")) || existsSync(join(CURRENT, ".next"))) {
  fail("Le paquet contient un cache ou un build de développement.");
}
ok("Ni .env.local, ni cache, ni build de développement");

const ownPrefixes = [`current/${DIST}/static/`, `current/${DIST}/server/`];
const ownFiles = files.filter(
  (f) => (ownPrefixes.some((p) => rel(f).startsWith(p)) || rel(f) === "current/server.js") && /\.(js|html|json|rsc|txt|xml|body|meta)$/.test(f)
);
const apiOrigin = url(apiUrl).origin;
const leaks = [];
let apiInClient = false;
for (const file of ownFiles) {
  const text = readFileSync(file, "utf8");
  for (const host of forbidden) if (text.includes(host)) leaks.push(`${rel(file)} → ${host}`);
  if (!apiInClient && rel(file).startsWith(ownPrefixes[0]) && text.includes(apiOrigin)) apiInClient = true;
}
if (leaks.length) fail(`Adresse locale trouvée dans le build :\n    ${leaks.slice(0, 10).join("\n    ")}`);
ok(`Aucune adresse locale (${[...forbidden].join(", ")}) dans ${ownFiles.length} fichiers`);
if (!apiInClient) fail(`L'URL de l'API (${apiOrigin}) n'apparaît pas dans le code du navigateur.`);
ok(`URL de l'API de production (${apiOrigin}) intégrée au code du navigateur`);

if (readEnv(join(CURRENT, ".env.production")).REVALIDATE_SECRET !== prod.REVALIDATE_SECRET) {
  fail("current/.env.production absent ou différent de .env.production.");
}
ok("current/.env.production présent (secret de revalidation lu par le serveur)");

const home = join(CURRENT, DIST, "server", "app", "index.html");
if (!existsSync(home)) fail("Page d'accueil pré-générée absente.");
if (readFileSync(home, "utf8").includes("TEST QA")) fail("La page d'accueil contient des données de test (« TEST QA »).");
ok("Page d'accueil pré-générée sans données de test");

// --- 5. Démarrage réel --------------------------------------------------------
step("5. Démarrage réel du paquet (node app.js)");
const port = 43000 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["app.js"], {
  cwd: PKG,
  env: { ...process.env, PORT: String(port), NODE_ENV: "production" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));

async function get(path, init) {
  const res = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(60000), ...init });
  return { status: res.status, text: await res.text(), cacheControl: res.headers.get("cache-control") ?? "" };
}

let smokeError = null;
try {
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) {
    await new Promise((r) => setTimeout(r, 500));
    ready = await get("/robots.txt").then((r) => r.status === 200, () => false);
  }
  if (!ready) throw new Error("le serveur ne démarre pas");
  const homePage = await get("/");
  if (homePage.status !== 200 || !homePage.text.includes("Numérique Photo")) throw new Error(`accueil HTTP ${homePage.status}`);
  // app.js keeps LWS's Varnish from storing pages; hashed static files stay cacheable.
  if (/s-maxage|stale-while-revalidate/.test(homePage.cacheControl) || !homePage.cacheControl.includes("no-cache")) {
    throw new Error(`en-tête Cache-Control de l'accueil : « ${homePage.cacheControl} » (le cache LWS pourrait garder les pages)`);
  }
  const asset = homePage.text.match(/\/_next\/static\/[^"]+\.js/)?.[0];
  const assetResponse = asset ? await get(asset) : null;
  if (assetResponse?.status !== 200) throw new Error("fichiers statiques non servis");
  if (!assetResponse.cacheControl.includes("immutable")) throw new Error(`fichiers statiques sans cache long : « ${assetResponse.cacheControl} »`);
  for (const path of ["/boutique", "/contact", "/mentions-legales", "/icon.svg"]) {
    const { status } = await get(path);
    if (status !== 200) throw new Error(`${path} HTTP ${status}`);
  }
  if ((await get("/produkte")).status !== 308) throw new Error("redirections des anciennes adresses absentes");
  if ((await get("/revalidate", { method: "POST" })).status !== 401) throw new Error("/revalidate ne refuse pas une requête sans secret");
  ok("Accueil, boutique, contact, pages légales, fichiers statiques, redirections et /revalidate répondent");
  ok("Pages envoyées sans autorisation de cache partagé (Varnish LWS) ; fichiers statiques en cache long");
} catch (err) {
  smokeError = err;
} finally {
  server.kill();
  await new Promise((r) => setTimeout(r, 1000));
  // Runtime cache written during the test must not be shipped.
  rmSync(join(CURRENT, DIST, "cache"), { recursive: true, force: true });
}
if (smokeError) fail(`Test de démarrage : ${smokeError.message}\n\n${serverLog.slice(-3000)}`);

// --- 6. Zip -------------------------------------------------------------------
step("6. Création du zip");
const entries = ["app.js", "deploy.sh", "BUILD-INFO.txt", "current"];
const windows = process.platform === "win32";
// bsdtar (Windows 10+) keeps the folder tree and writes « / » in entry names.
const zipped = windows
  ? spawnSync(TAR, ["-a", "-c", "-f", ZIP, "-C", PKG, ...entries], { stdio: "inherit" })
  : spawnSync("zip", ["-q", "-r", ZIP, ...entries], { cwd: PKG, stdio: "inherit" });
if (zipped.status !== 0 || !existsSync(ZIP)) fail("Création du zip impossible.");

const listing = windows
  ? spawnSync(TAR, ["-t", "-f", ZIP], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  : spawnSync("unzip", ["-Z1", ZIP], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const names = listing.stdout.split(/\r?\n/).filter(Boolean);
for (const required of ["app.js", "deploy.sh", "current/server.js", `current/${DIST}/BUILD_ID`, "current/.env.production", "current/node_modules/next/package.json"]) {
  if (!names.includes(required)) fail(`Entrée manquante dans le zip : ${required}`);
}
if (names.some((n) => n.includes("\\"))) fail("Le zip contient des chemins Windows (« \\ »).");
const sizeMb = (statSync(ZIP).size / 1024 / 1024).toFixed(1);
ok(`${names.length} entrées, ${sizeMb} Mo, arborescence vérifiée`);

step("Paquet prêt");
console.log(`  ${ZIP}\n`);
console.log("  Sur LWS : envoyez ce zip dans le dossier de l'application (public_html/frontend),");
console.log("  puis dans le Terminal cPanel :\n");
console.log(`    cd ~/public_html/frontend && rm -rf _nouveau && unzip -q ${PKG_NAME}.zip -d _nouveau && bash _nouveau/deploy.sh\n`);
