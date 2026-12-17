"use client";

import Link from "next/link";
import { Coffee, Gem, Shirt } from "lucide-react";
import { categoryLabels, copy, pickLang } from "@/lib/i18n";
import { rupiah, type Product } from "@/lib/product";
import { useLang } from "./language-provider";

const categoryIcons = {
  "F&B": Coffee,
  Fashion: Shirt,
  Kerajinan: Gem,
} as const;

export function ProductCard({
  product,
  eager = false,
  preview = false,
}: {
  product: Product;
  eager?: boolean;
  preview?: boolean;
}) {
  const { lang } = useLang();
  const t = copy[lang].products;
  const hasSecond = Boolean(product.images[1]);
  const CategoryIcon = categoryIcons[product.category] || Gem;
  const title = pickLang(lang, product.title, product.title_en);
  const categoryLabel = categoryLabels[product.category]?.[lang] || product.category;
  const producerText = product.show_producer ? product.brand : t.curatedPartner;
  const priceText = product.show_price && product.price > 0 ? rupiah(product.price) : t.priceOnRequest;
  const footNote = product.moq
    ? `MOQ ${product.moq}`
    : product.show_producer
      ? product.location || "Indonesia"
      : product.packaging || "MNN B2B";

  const content = (
    <>
      <div className={`product-card-photo ${hasSecond ? "has-second-image" : ""}`}>
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={title}
            width="560"
            height="560"
            loading={eager ? "eager" : "lazy"}
            decoding="async"
          />
        ) : (
          <span className="photo-placeholder">Foto menyusul</span>
        )}
        {hasSecond && (
          <img
            className="product-second-photo"
            src={product.images[1]}
            alt=""
            width="560"
            height="560"
            loading="lazy"
            fetchPriority="low"
            decoding="async"
          />
        )}
        <span className="category-tag" title={categoryLabel}>
          <CategoryIcon size={13} aria-hidden="true" />
          <span>{categoryLabel}</span>
        </span>
      </div>

      <div className="product-card-copy">
        <p className="product-brand">{producerText}</p>
        <h3>{title}</h3>
        <div className="product-card-bottom">
          <strong className={!product.show_price || product.price <= 0 ? "price-request" : ""}>{priceText}</strong>
          <span>{footNote}</span>
        </div>
      </div>
    </>
  );

  return (
    <article className="product-card" data-category={product.category}>
      {preview ? (
        <div className="product-card-link">{content}</div>
      ) : (
        <Link href={`/products/${product.slug}`} className="product-card-link" aria-label={`${title}, ${priceText}`}>
          {content}
        </Link>
      )}
    </article>
  );
}
