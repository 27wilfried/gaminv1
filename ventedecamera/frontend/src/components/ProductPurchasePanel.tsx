"use client";

import { Fragment, useState } from "react";
import type { Product } from "@/lib/types";
import ProductBuyBox from "./ProductBuyBox";
import ProductGallery from "./ProductGallery";

/** Gallery + purchase column. They share the selected option's photo. The
 * server-rendered title block and service information are passed as slots. */
export default function ProductPurchasePanel({
  product,
  header,
  footer,
}: {
  product: Product;
  header: React.ReactNode;
  footer: React.ReactNode;
}) {
  const [optionImage, setOptionImage] = useState<string | undefined>(product.options?.[0]?.image);

  return (
    <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16 xl:gap-24">
      <ProductGallery
        name={[product.brand, product.name].filter(Boolean).join(" ")}
        badge={product.badge}
        image={product.image}
        gallery={product.gallery}
        override={optionImage}
      />
      <div className="lg:sticky lg:top-28 lg:self-start">
        {/* Server-rendered slots are materialised from the flight payload on the
            client without implicit keys — key them here so React's children
            validation never sees a keyless sibling list. */}
        <Fragment key="header">{header}</Fragment>
        <div className="mt-6">
          <ProductBuyBox product={product} onImageChange={setOptionImage} />
        </div>
        <Fragment key="footer">{footer}</Fragment>
      </div>
    </div>
  );
}
