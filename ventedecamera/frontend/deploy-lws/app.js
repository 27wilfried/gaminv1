/**
 * Point d'entrée du site Numérique Photo sur LWS
 * (cPanel → « Setup Node.js App », fichier de démarrage : app.js).
 *
 * Le site est un build Next.js « standalone » autonome, rangé dans ./current
 * avec ses propres dépendances : rien à installer sur le serveur (ne jamais
 * cliquer sur « Run NPM Install »). Paquet généré par `npm run package:lws`,
 * installé par deploy.sh — voir DEPLOIEMENT.md.
 */
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS file started by Passenger */
const fs = require("fs");
const path = require("path");

const server = path.join(__dirname, "current", "server.js");
if (!fs.existsSync(server)) {
  console.error(`[numeriquephoto] ${server} introuvable : lancez l'installation avec deploy.sh (voir DEPLOIEMENT.md).`);
  process.exit(1);
}

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 9)) {
  console.error(
    `[numeriquephoto] Node.js ${process.versions.node} : Next.js 16 exige Node 20.9 ou plus. ` +
      "Choisissez une version plus récente dans « Setup Node.js App »."
  );
  process.exit(1);
}

// Passenger fournit le port et intercepte l'écoute. En test manuel
// (`PORT=3000 node app.js`), le serveur écoute sur 127.0.0.1 — jamais sur le
// nom de la machine que l'hébergeur place dans HOSTNAME.
process.env.HOSTNAME = "127.0.0.1";

// LWS place un cache Varnish (« Edge-Cache-Engine ») devant le site. Les pages
// de Next.js partent avec des directives pour CDN (s-maxage, jusqu'à un an pour
// les pages statiques) : Varnish les garderait, et continuerait de servir
// d'anciennes pages après une mise en ligne (avec un JavaScript qui n'existe
// plus) ou une modification dans l'admin. Le cache des pages reste assuré par
// Next.js lui-même (ISR, revalidation depuis l'admin) ; les fichiers
// /_next/static, immuables, ne sont pas concernés et restent en cache.
const { ServerResponse } = require("http");
const NO_SHARED_CACHE = "private, no-cache, max-age=0, must-revalidate";
const isSharedCache = (name, value) =>
  String(name).toLowerCase() === "cache-control" && /s-maxage|stale-while-revalidate/i.test(String(value));

const setHeader = ServerResponse.prototype.setHeader;
ServerResponse.prototype.setHeader = function (name, value) {
  return setHeader.call(this, name, isSharedCache(name, value) ? NO_SHARED_CACHE : value);
};
const writeHead = ServerResponse.prototype.writeHead;
ServerResponse.prototype.writeHead = function (...args) {
  for (const arg of args.slice(1)) {
    if (!arg || typeof arg !== "object" || Array.isArray(arg)) continue;
    for (const key of Object.keys(arg)) if (isSharedCache(key, arg[key])) arg[key] = NO_SHARED_CACHE;
  }
  return writeHead.apply(this, args);
};

require(server);
