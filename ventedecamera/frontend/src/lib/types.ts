export type StockCode = "in_stock" | "low_stock" | "preorder" | "out_of_stock";

export type Variant = {
  label: string;
  price: number;
  unit: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

/** One buyable combination of the two-axis configurator (ex : Noir × Kit 24-105 mm),
 * with its own final price. Served by the API as `wood_options` (historical name). */
export type ProductOption = {
  id: string;
  /** First axis — finition / couleur. */
  finish: string;
  /** Second axis — configuration. */
  configuration: string;
  unit: string;
  price: number;
  stock: StockCode;
  image?: string;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  productCount: number;
};

export type Product = {
  slug: string;
  name: string;
  brand: string;
  /** Optional product codes: internal reference, barcode (EAN/UPC), manufacturer reference. */
  sku: string;
  gtin: string;
  mpn: string;
  category: string;
  categorySlug: string;
  /** Version sold when the product has no variants (ex : « Boîtier nu »). */
  format: string;
  price: number;
  /** Price before discount — only set when higher than `price`. */
  compareAtPrice: number | null;
  unit: string;
  image: string;
  badge?: string;
  description: string;
  rating: number;
  reviewCount: number;
  stock: StockCode;
  deliveryEstimate: string;
  hasOptions: boolean;
  createdAt: string;
  /** Detail-only fields. */
  gallery?: string[];
  longDescription?: string[];
  highlights?: string[];
  variants?: Variant[];
  options?: ProductOption[];
  faq?: FaqItem[];
  /** Compatible accessories chosen in the admin. */
  accessories?: Product[];
  /** Detail-only technical sheet (also sent to Google Merchant Center). */
  specs?: ProductSpecs;
};

export type ProductSpecs = {
  condition: "new" | "refurbished" | "used";
  weightGrams: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  color: string;
  deviceType: string;
  resolution: string;
  sensorSize: string;
  connectivity: string;
  warranty: string;
};

/** Shop details and currency, edited in the Django admin (« Coordonnées et
 * devise »). Fields left empty in the admin are null and never displayed. */
export type SiteSettings = {
  tagline: string | null;
  legalName: string | null;
  /** Numéro IDE, ex. CHE-123.456.789 */
  uid: string | null;
  /** Registre du commerce, ex. « Amtsgericht Charlottenburg (Berlin) » */
  registryCourt: string | null;
  /** Numéro d'immatriculation, ex. « HRB 244877 B » */
  registryNumber: string | null;
  /** Identifiant européen du registre, ex. « DEF1103R.HRB244877B » */
  euid: string | null;
  street: string | null;
  postalCode: string | null;
  city: string | null;
  country: string | null;
  email: string | null;
  phone: string | null;
  openingHours: string | null;
  /** ISO code: CHF or EUR. */
  currency: string;
};
