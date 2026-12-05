import type { Metadata } from "next";
import { site } from "./site";

/** Full per-page metadata: Next.js replaces (doesn't merge) nested objects such
 * as `openGraph`, so every page sets them completely. */
export function pageMetadata({
  title,
  description,
  path,
  image,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; alt?: string };
  /** Use the title as-is instead of « title — PLAYER ONE ». */
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} — ${site.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: site.locale,
      siteName: site.name,
      url: path,
      title: fullTitle,
      description,
      images: image ? [image] : undefined,
    },
  };
}
