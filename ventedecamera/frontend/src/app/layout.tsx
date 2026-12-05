import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Roboto } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TrustStrip from "@/components/TrustStrip";
import { fetchCategories, getSiteSettings } from "@/lib/api";
import { CartProvider } from "@/lib/cart";
import { CurrencyProvider } from "@/lib/currency";
import { isGamingCategory } from "@/lib/gaming";
import { SITE_URL, site } from "@/lib/site";

const montserrat = Barlow_Condensed({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const poppins = Roboto({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Google Ads is only loaded when an ID is configured (see .env.production).
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${site.name} — Spielkonsolen`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.name,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0b0e17",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Categories feed the header mega-menu and the footer; the site still renders
  // (without them) if the API is momentarily unreachable. The site settings
  // (contact details, currency) are edited in the Django admin.
  const [categories, settings] = await Promise.all([fetchCategories().catch(() => []), getSiteSettings()]);

  return (
    <html data-scroll-behavior="smooth" lang="de-CH" className={`${montserrat.variable} ${poppins.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        {GOOGLE_ADS_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-ads-gtag" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GOOGLE_ADS_ID}');
              `}
            </Script>
          </>
        )}
        <CurrencyProvider currency={settings.currency}>
          <CartProvider>
            <Header categories={categories.filter(isGamingCategory)} />
            <main id="contenu" className="flex-1">
              {children}
            </main>
            <TrustStrip />
            <Footer categories={categories.filter(isGamingCategory)} settings={settings} />
          </CartProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}