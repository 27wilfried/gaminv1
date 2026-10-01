import path from "node:path";
import type { NextConfig } from "next";

type RemotePattern = { protocol: "http" | "https"; hostname: string; port?: string };

// Product and category photos are served by the Django backend (MEDIA_URL):
// allow the API host from the environment (localhost in .env.local, the
// production API in .env.production), plus the known production hosts.
function apiImageHost(): RemotePattern[] {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_API_URL ?? "");
    return [
      {
        protocol: url.protocol === "http:" ? "http" : "https",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  // Self-contained server in <distDir>/standalone (with its own node_modules):
  // nothing to install on the LWS server. `npm run package:lws` builds into
  // .next-lws so it never touches a running `next dev` (.next).
  output: "standalone",
  outputFileTracingRoot: path.resolve(__dirname),
  distDir: process.env.NEXT_DIST_DIR || ".next",

  images: {
    remotePatterns: [
      // Temporary brand imagery (see src/lib/content.ts).
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "numeriquephoto.ch" },
      { protocol: "https", hostname: "www.numeriquephoto.ch" },
      { protocol: "https", hostname: "api.numeriquephoto.ch" },
      ...apiImageHost(),
    ],
    // The dev network here intermittently times out fetching remote images
    // through Next's image optimizer, which crashes the dev server. Serve
    // images unoptimized to bypass that proxy entirely.
    unoptimized: true,
  },

  // Former URLs (German site, then earlier French draft) → new French routes.
  async redirects() {
    return [
      { source: "/produkte", destination: "/boutique", permanent: true },
      { source: "/produkte/:slug", destination: "/produit/:slug", permanent: true },
      { source: "/produits", destination: "/boutique", permanent: true },
      { source: "/produits/:slug", destination: "/produit/:slug", permanent: true },
      { source: "/agb", destination: "/cgv", permanent: true },
      { source: "/datenschutz", destination: "/confidentialite", permanent: true },
      { source: "/impressum", destination: "/mentions-legales", permanent: true },
      { source: "/widerrufsrecht", destination: "/retours", permanent: true },
      // Catégories retirées à la demande du client (masquées dans l'admin, réactivables).
      { source: "/categorie/:slug(objectifs|eclairage|video)", destination: "/categorie/accessoires", permanent: false },
    ];
  },
};

export default nextConfig;
