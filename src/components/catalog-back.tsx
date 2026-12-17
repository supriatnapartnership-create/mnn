"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { copy } from "@/lib/i18n";
import { useLang } from "./language-provider";

export function CatalogBack() {
  const router = useRouter();
  const { lang } = useLang();

  return (
    <Link
      href="/products"
      className="back-link"
      onClick={(event) => {
        try {
          const saved = JSON.parse(sessionStorage.getItem("mnn:catalog") || "null");
          if (!saved) return;
          const url = new URL(saved.url, window.location.origin);
          if (url.origin !== window.location.origin || url.pathname !== "/products" || !Number.isFinite(saved.y) || saved.y < 0) return;
          event.preventDefault();
          sessionStorage.setItem("mnn:restore", String(saved.y));
          router.push(`${url.pathname}${url.search}`, { scroll: false });
        } catch {
          /* Fall back to catalog link if storage unavailable */
        }
      }}
    >
      <LayoutGrid size={16} />
      {copy[lang].products.backToCatalog}
    </Link>
  );
}
