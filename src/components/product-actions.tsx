"use client";

import { useState } from "react";
import { Check, MessageCircle, Share2 } from "lucide-react";
import { copy } from "@/lib/i18n";
import { rupiah, whatsappUrl, type Product } from "@/lib/product";
import { useLang } from "./language-provider";

export function ShareProduct({ title }: { title: string }) {
  const { lang } = useLang();
  const t = copy[lang].products;
  const [message, setMessage] = useState("");

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setMessage(t.shareCopied);
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setMessage(t.shareFallback);
    }
  }

  return (
    <div className="share-wrapper">
      <button type="button" className="share-button" onClick={share}>
        <Share2 size={16} />
        {t.share}
      </button>
      {message && (
        <span className="share-feedback" role="status">
          <Check size={14} />
          {message}
        </span>
      )}
    </div>
  );
}

export function ProductContact({ product }: { product: Product }) {
  const { lang } = useLang();
  const t = copy[lang].products;
  const priceLabel = product.show_price && product.price > 0 ? rupiah(product.price) : t.priceOnRequest;
  const defaultHref = whatsappUrl(product, "https://mitraniaganusantara.co.id", lang);

  return (
    <div className="product-contact">
      <div className="mobile-contact-price">
        <small>{lang === "en" ? "Reference" : "Referensi"}</small>
        <strong>{priceLabel}</strong>
      </div>
      <a
        className="button button-whatsapp"
        href={defaultHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => {
          event.currentTarget.href = whatsappUrl(product, window.location.origin, lang);
        }}
      >
        <MessageCircle size={20} />
        <span>{t.ctaWa}</span>
      </a>
      <p className="contact-hint">{t.ctaHint}</p>
    </div>
  );
}
