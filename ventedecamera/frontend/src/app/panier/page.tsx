import type { Metadata } from "next";
import CartPageClient from "@/components/CartPageClient";

export const metadata: Metadata = {
  title: "Panier",
  robots: { index: false, follow: false },
};

export default function PanierPage() {
  return <CartPageClient />;
}
