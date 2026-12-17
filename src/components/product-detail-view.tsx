"use client";

import Link from "next/link";
import { LayoutGrid, MapPin, Slash, Store } from "lucide-react";
import { buyerNeedLabels, categoryLabels, copy, pickLang } from "@/lib/i18n";
import { rupiah, type Product } from "@/lib/product";
import { CatalogBack } from "./catalog-back";
import { useLang } from "./language-provider";
import { ProductContact, ShareProduct } from "./product-actions";
import { ProductCard } from "./product-card";
import { ProductGallery } from "./product-gallery";

export function ProductDetailView({ product, related }: { product: Product; related: Product[] }) {
  const { lang } = useLang();
  const t = copy[lang].products;
  const title = pickLang(lang, product.title, product.title_en);
  const description = pickLang(lang, product.description, product.description_en);
  const categoryLabel = categoryLabels[product.category]?.[lang] || product.category;
  const hasPrice = product.show_price && product.price > 0;

  return (
    <main id="main" className="detail-page container">
      <div className="detail-topline">
        <CatalogBack />
        <ShareProduct title={title} />
      </div>

      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/products">{copy[lang].nav.products}</Link>
        <Slash size={12} />
        <Link href={`/products?category=${encodeURIComponent(product.category)}`}>{categoryLabel}</Link>
        <Slash size={12} />
        <span>{title}</span>
      </nav>

      <div className="product-detail-layout">
        <ProductGallery images={product.images} title={title} />

        <div className="product-information">
          <span className="detail-category">{categoryLabel}</span>
          {product.show_producer ? (
            <p className="detail-brand">{product.brand}</p>
          ) : (
            <p className="detail-brand">{t.curatedPartner}</p>
          )}
          <h1>{title}</h1>

          <p className={`detail-price ${!hasPrice ? "is-request" : ""}`}>
            {hasPrice ? rupiah(product.price) : t.priceOnRequest}
          </p>

          {product.buyer_needs?.length > 0 && (
            <div className="detail-needs-row" aria-label={t.buyerNeedsTitle}>
              {product.buyer_needs.map((need) => (
                <Link key={need} href={`/products?need=${encodeURIComponent(need)}`} className="product-mini-chip">
                  {buyerNeedLabels[need]?.[lang] || need}
                </Link>
              ))}
            </div>
          )}

          <div className="product-description">
            <h2>{t.aboutProduct}</h2>
            <p>{description}</p>
          </div>

          {(product.packaging || product.dimensions || product.moq) && (
            <div className="spec-grid">
              {product.packaging && (
                <div className="spec-card">
                  <small>{t.packaging}</small>
                  <strong>{product.packaging}</strong>
                </div>
              )}
              {product.dimensions && (
                <div className="spec-card">
                  <small>{t.dimensions}</small>
                  <strong>{product.dimensions}</strong>
                </div>
              )}
              {product.moq && (
                <div className="spec-card">
                  <small>{t.moq}</small>
                  <strong>{product.moq}</strong>
                </div>
              )}
            </div>
          )}

          {product.show_producer && (
            <div className="maker-card">
              <div className="maker-icon">
                <Store size={20} />
              </div>
              <div>
                <small>{t.producerLabel}</small>
                <h2>{product.brand}</h2>
                {product.location && (
                  <p>
                    <MapPin size={13} />
                    {product.location}
                  </p>
                )}
              </div>
              <Link
                href={`/products?brand=${encodeURIComponent(product.brand)}`}
                className="icon-button"
                aria-label={product.brand}
              >
                <LayoutGrid size={19} />
              </Link>
            </div>
          )}

          <ProductContact product={product} />
          <p className="purchase-note">{t.disclaimer}</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="related-section">
          <div className="related-heading">
            <h2>
              {t.relatedTitle1} <em>{t.relatedTitle2}</em>
            </h2>
            <Link className="text-button" href="/products">
              {copy[lang].home.viewAllProducts} <LayoutGrid size={16} />
            </Link>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
