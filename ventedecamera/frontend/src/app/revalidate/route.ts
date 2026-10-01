import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

/** Called by Django whenever a product, a category (catalog/signals.py) or the
 * site settings — contact details, currency (siteconfig/signals.py) — change.
 * Not under /api/: on LWS, numeriquephoto.ch/api/… reaches the Django app
 * (its folder is public_html/api), so the old /api/revalidate never got here. */
export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-revalidate-secret");
  if (!secret || secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: "Invalid secret" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug : undefined;
  const scope = body?.scope === "all" ? "all" : "product";

  if (scope === "all") {
    // Categories, contact details and currency appear on every page.
    revalidatePath("/", "layout");
  } else {
    revalidatePath("/");
    revalidatePath("/boutique");
    revalidatePath("/categorie/[slug]", "page");
    revalidatePath("/sitemap.xml");
    if (slug) revalidatePath(`/produit/${slug}`);
  }

  return NextResponse.json({ revalidated: true, scope, slug: slug ?? null, now: Date.now() });
}
