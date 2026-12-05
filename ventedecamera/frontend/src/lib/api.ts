import { containerDemo } from "./demo";
import { defaultSiteSettings } from "./site";
import type { Category, FaqItem, Product, ProductOption, ProductSpecs, SiteSettings, StockCode, Variant } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api").replace(/\/$/, "");

type ApiPaginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

type ApiWoodOption = {
  id: number;
  essence_label: string;
  length_label: string;
  unit: string;
  price: string;
  stock: StockCode;
  image: string | null;
};

type ApiVariant = {
  id: number;
  label: string;
  price: string;
  unit: string;
};

type ApiFaqItem = {
  id: number;
  question: string;
  answer: string;
};

type ApiGalleryImage = {
  id: number;
  url: string | null;
};

type ApiCategory = {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  product_count: number;
};

type ApiProductList = {
  condition?: ProductSpecs["condition"];
  length_cm?: string | null;
  width_cm?: string | null;
  height_cm?: string | null;
  id: number;
  slug: string;
  name: string;
  brand: string;
  sku?: string;
  gtin?: string;
  mpn?: string;
  category: string;
  category_slug: string;
  format_label: string;
  price: string;
  compare_at_price: string | null;
  unit: string;
  image: string | null;
  badge: string;
  description: string;
  rating: number;
  review_count: number;
  stock: StockCode;
  delivery_estimate: string;
  has_configurator: boolean;
  created_at: string;
};

type ApiProductDetail = ApiProductList & {
  long_description: string[];
  highlights: string[];
  wood_options: ApiWoodOption[];
  variants: ApiVariant[];
  faq_items: ApiFaqItem[];
  gallery_images: ApiGalleryImage[];
  accessories?: ApiProductList[];
  condition?: ProductSpecs["condition"];
  weight_grams?: number | null;
  length_cm?: string | null;
  width_cm?: string | null;
  height_cm?: string | null;
  color?: string;
  device_type?: string;
  resolution?: string;
  sensor_size?: string;
  connectivity?: string;
  warranty?: string;
};

export type ApiReview = {
  id: number;
  author_name: string;
  author_location: string;
  rating: number;
  text: string;
  created_at: string;
};

export type BankTransferSettings = {
  is_enabled: boolean;
  title: string;
  instructions: string;
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
    path: string
  ) {
    super(`API error ${status} on ${path}`);
  }
}

async function apiFetch<T>(path: string, init?: RequestInit, retries = 3): Promise<T> {
  const isWrite = !!init?.method && init.method !== "GET";
  // Writes are never retried: a timeout after the server processed the request
  // would otherwise create a duplicate order.
  const attempts = isWrite ? 1 : retries;
  const url = path.startsWith("http") ? path : `${API_URL}${path}`;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "Content-Type": "application/json", ...init?.headers },
        next: isWrite ? undefined : { revalidate: 60 },
      });
      if (!res.ok) {
        const text = await res.text();
        let body: unknown = text;
        try {
          body = JSON.parse(text);
        } catch {
          // non-JSON error body
        }
        if (res.status >= 500) console.error(`API error ${res.status} on ${path}\nBody: ${text.slice(0, 3000)}`);
        throw new ApiError(res.status, body, path);
      }
      return res.json();
    } catch (err) {
      // Client errors (4xx) won't change on retry.
      if (err instanceof ApiError && err.status < 500) throw err;
      if (attempt === attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }
  throw new Error(`API request failed after ${attempts} attempts on ${path}`);
}

/** Follows DRF pagination until every page is loaded. The `next` link is
 * rebuilt on API_URL: behind a proxy Django may advertise an http:// or
 * internal host that the frontend can't reach. */
async function fetchAllPages<T>(path: string): Promise<T[]> {
  const results: T[] = [];
  const [basePath] = path.split("?");
  let next: string | null = path;
  while (next) {
    const page: ApiPaginated<T> = await apiFetch<ApiPaginated<T>>(next);
    results.push(...page.results);
    next = page.next ? `${basePath}?${new URL(page.next).searchParams.toString()}` : null;
  }
  return results;
}

function toNumberOrNull(value: string | null): number | null {
  if (value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function mapOption(o: ApiWoodOption): ProductOption {
  return {
    id: String(o.id),
    finish: o.essence_label,
    configuration: o.length_label,
    unit: o.unit,
    price: Number(o.price),
    stock: o.stock,
    image: o.image ?? undefined,
  };
}

function mapVariant(v: ApiVariant): Variant {
  return { label: v.label, price: Number(v.price), unit: v.unit };
}

function mapFaq(f: ApiFaqItem): FaqItem {
  return { question: f.question, answer: f.answer };
}

function mapCategory(c: ApiCategory): Category {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image,
    productCount: c.product_count,
  };
}

function mapListProduct(p: ApiProductList): Product {
  const price = Number(p.price);
  const compareAt = toNumberOrNull(p.compare_at_price);
  return {
    slug: p.slug,
    name: p.name,
    brand: p.brand ?? "",
    sku: p.sku ?? "",
    gtin: p.gtin ?? "",
    mpn: p.mpn ?? "",
    specs: p.condition ? { condition: p.condition, lengthCm: toNumberOrNull(p.length_cm ?? null), widthCm: toNumberOrNull(p.width_cm ?? null), heightCm: toNumberOrNull(p.height_cm ?? null), weightGrams: null, color: "", deviceType: "", resolution: "", sensorSize: "", connectivity: "", warranty: "" } : undefined,
    category: p.category,
    categorySlug: p.category_slug,
    format: p.format_label,
    price,
    compareAtPrice: compareAt !== null && compareAt > price ? compareAt : null,
    unit: p.unit,
    image: p.image ?? "",
    badge: p.badge || undefined,
    description: p.description,
    rating: p.rating,
    reviewCount: p.review_count,
    stock: p.stock,
    deliveryEstimate: p.delivery_estimate,
    hasOptions: p.has_configurator,
    createdAt: p.created_at,
  };
}

function mapDetailProduct(p: ApiProductDetail): Product {
  return {
    ...mapListProduct(p),
    longDescription: p.long_description,
    highlights: p.highlights,
    gallery: p.gallery_images.map((g) => g.url).filter((u): u is string => !!u),
    options: p.wood_options.map(mapOption),
    variants: p.variants.map(mapVariant),
    faq: p.faq_items.map(mapFaq),
    accessories: (p.accessories ?? []).map(mapListProduct),
    specs: {
      condition: p.condition ?? "new",
      weightGrams: p.weight_grams ?? null,
      lengthCm: toNumberOrNull(p.length_cm ?? null),
      widthCm: toNumberOrNull(p.width_cm ?? null),
      heightCm: toNumberOrNull(p.height_cm ?? null),
      color: p.color ?? "",
      deviceType: p.device_type ?? "",
      resolution: p.resolution ?? "",
      sensorSize: p.sensor_size ?? "",
      connectivity: p.connectivity ?? "",
      warranty: p.warranty ?? "",
    },
  };
}

export async function fetchProducts(): Promise<Product[]> {
  const data = await fetchAllPages<ApiProductList>("/products/");
  return data.map(mapListProduct);
}

export async function fetchProduct(slug: string): Promise<Product | null> {
  try {
    const data = await apiFetch<ApiProductDetail>(`/products/${encodeURIComponent(slug)}/`);
    return mapDetailProduct(data);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** Client-side quick search (header search overlay). */
export async function searchProducts(query: string, signal?: AbortSignal): Promise<Product[]> {
  const data = await apiFetch<ApiPaginated<ApiProductList>>(
    `/products/?search=${encodeURIComponent(query)}`,
    { signal },
    1
  );
  return data.results.map(mapListProduct);
}

export async function fetchCategories(): Promise<Category[]> {
  const data = await fetchAllPages<ApiCategory>("/categories/");
  return data.map(mapCategory);
}

export async function fetchCategory(slug: string): Promise<Category | null> {
  try {
    return mapCategory(await apiFetch<ApiCategory>(`/categories/${encodeURIComponent(slug)}/`));
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export async function fetchShopReviews(): Promise<ApiReview[]> {
  const data = await apiFetch<ApiPaginated<ApiReview>>("/reviews/");
  return data.results;
}

export async function fetchBankTransferSettings(): Promise<BankTransferSettings> {
  return apiFetch<BankTransferSettings>("/payments/bank-transfer/");
}

type ApiSiteSettings = {
  tagline: string;
  legal_name: string;
  uid: string;
  registry_court: string;
  registry_number: string;
  euid: string;
  street: string;
  postal_code: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  opening_hours: string;
  currency: string;
};

function textOrNull(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text ? text : null;
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const s = await apiFetch<ApiSiteSettings>("/site-settings/");
  return {
    tagline: textOrNull(s.tagline),
    legalName: textOrNull(s.legal_name),
    uid: textOrNull(s.uid),
    registryCourt: textOrNull(s.registry_court),
    registryNumber: textOrNull(s.registry_number),
    euid: textOrNull(s.euid),
    street: textOrNull(s.street),
    postalCode: textOrNull(s.postal_code),
    city: textOrNull(s.city),
    country: textOrNull(s.country),
    email: textOrNull(s.email),
    phone: textOrNull(s.phone),
    openingHours: textOrNull(s.opening_hours),
    currency: textOrNull(s.currency) ?? defaultSiteSettings.currency,
  };
}

/** Site settings for server components; the site still renders (coordinates
 * hidden, CHF) if the API is momentarily unreachable. */
export async function getSiteSettings(): Promise<SiteSettings> {
  return fetchSiteSettings().catch(() => defaultSiteSettings);
}

export type ShippingSettings = {
  free_shipping_threshold: string;
  shipping_fee: string;
};

export async function fetchShippingSettings(): Promise<ShippingSettings> {
  return apiFetch<ShippingSettings>("/shipping-settings/");
}

export type CreateOrderPayload = {
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  notes?: string;
  items: {
    product_name: string;
    variant_label?: string;
    unit_price: number;
    quantity: number;
  }[];
};

export type PaymentInstructions = {
  title: string;
  instructions: string;
  account_holder: string;
  iban: string;
  bic: string;
  bank_name: string;
};

export type OrderResponse = {
  id: number;
  reference: string;
  status: string;
  status_label: string;
  subtotal: string;
  shipping_fee: string;
  total: string;
  currency: string;
  payment_instructions: PaymentInstructions;
};

export async function createOrder(payload: CreateOrderPayload): Promise<OrderResponse> {
  if (containerDemo) throw new Error("Demo-Vorschau: Bestellungen deaktiviert.");
  return apiFetch<OrderResponse>("/orders/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export type ContactPayload = {
  name: string;
  email: string;
  subject?: string;
  message: string;
  /** Honeypot — must stay empty. */
  website?: string;
};

export async function sendContactMessage(payload: ContactPayload): Promise<void> {
  await apiFetch("/contact/", { method: "POST", body: JSON.stringify(payload) });
}

export async function subscribeNewsletter(email: string, website = ""): Promise<void> {
  await apiFetch("/newsletter/", { method: "POST", body: JSON.stringify({ email, website }) });
}
