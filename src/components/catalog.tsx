"use client";

import { useEffect, useLayoutEffect, useRef, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Coffee, Gem, LayoutGrid, Plus, Search, Shirt, X } from "lucide-react";
import { buyerNeedLabels, categoryLabels, copy } from "@/lib/i18n";
import { buyerNeeds, categories, filterProducts, type Product } from "@/lib/product";
import { BackHomeButton } from "./back-home-button";
import { useLang } from "./language-provider";
import { ProductCard } from "./product-card";

const categoryIcons = [LayoutGrid, Coffee, Shirt, Gem];

export function Catalog({ products }: { products: Product[] }) {
  const params = useSearchParams();
  const { lang } = useLang();
  const t = copy[lang].products;
  const limit = Math.min(120, Math.max(12, Number(params.get("limit")) || 12));
  const [pending, startTransition] = useTransition();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const query = {
    q: params.get("q") || "",
    category: params.get("category") || "Semua",
    need: params.get("need") || "",
    brand: params.get("brand") || "",
    sort: params.get("sort") || "latest",
  };

  useEffect(() => {
    if (searchInputRef.current && searchInputRef.current.value !== query.q) {
      searchInputRef.current.value = query.q;
    }
  }, [query.q]);

  const visible = filterProducts(products, query);
  const hasFilters = Boolean(query.q || query.category !== "Semua" || query.need || query.brand);

  useLayoutEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    let mounted = true;
    const measure = () => {
      const active = tabs.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!active) {
        delete tabs.dataset.measured;
        delete tabs.dataset.indicatorReady;
        return;
      }
      const inset = parseFloat(getComputedStyle(tabs).getPropertyValue("--tab-line-inset")) || 14;
      tabs.style.setProperty("--category-x", `${active.offsetLeft + inset}px`);
      tabs.style.setProperty("--category-y", `${active.offsetTop + active.offsetHeight - 2}px`);
      tabs.style.setProperty("--category-width", `${Math.max(0, active.offsetWidth - inset * 2)}px`);
      if (!tabs.dataset.measured) {
        tabs.dataset.measured = "true";
        tabs.querySelector(".category-indicator")?.getBoundingClientRect();
        tabs.dataset.indicatorReady = "true";
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(tabs);
    tabs.querySelectorAll("button").forEach((b) => observer.observe(b));
    void document.fonts.ready.then(() => {
      if (mounted) measure();
    });
    return () => {
      mounted = false;
      observer.disconnect();
    };
  }, [query.category, lang]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("mnn:restore");
      sessionStorage.removeItem("mnn:restore");
      if (saved && Number.isFinite(Number(saved))) {
        requestAnimationFrame(() => window.scrollTo({ top: Number(saved), behavior: "instant" }));
      }
    } catch {
      /* Storage unavailable */
    }
  }, []);

  function update(values: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    if (!("limit" in values)) next.delete("limit");
    Object.entries(values).forEach(([key, value]) =>
      value && value !== "Semua" && value !== "latest" ? next.set(key, value) : next.delete(key),
    );
    startTransition(() =>
      window.history.replaceState(null, "", `${window.location.pathname}${next.size ? `?${next}` : ""}${window.location.hash}`),
    );
  }

  function reset() {
    if (searchInputRef.current) searchInputRef.current.value = "";
    update({ q: "", category: "", need: "", brand: "", sort: "" });
  }

  return (
    <>
      <section className="subpage-hero is-compact">

        <div className="container subpage-hero-inner">
          <div>
            <BackHomeButton />
            <span className="hero-kicker-line">{t.kicker}</span>
            <h1>
              {t.title1} <em>{t.title2}</em>
            </h1>
            <p className="lead">{t.subtitle}</p>
          </div>
        </div>
      </section>

      <section
        className="container catalog-section"
        id="koleksi"
        aria-labelledby="catalog-title"
        onClickCapture={(event) => {
          const link = (event.target as Element).closest('a[href^="/products/"]');
          if (link) {
            try {
              sessionStorage.setItem(
                "mnn:catalog",
                JSON.stringify({ url: window.location.pathname + window.location.search, y: window.scrollY }),
              );
            } catch {
              /* Storage unavailable */
            }
          }
        }}
      >
        <h2 id="catalog-title" className="sr-only">
          {t.kicker}
        </h2>

        <div className="catalog-search-row">
          <form
            className="catalog-search-box"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              update({ q: (searchInputRef.current?.value || "").trim() });
            }}
          >
            <Search size={18} aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              defaultValue={query.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              maxLength={100}
            />
            <button type="submit">{t.searchBtn}</button>
          </form>

          <div className="catalog-controls">
            <select
              id="catalog-need"
              className="sort-select"
              aria-label={t.needLabel}
              value={query.need}
              onChange={(e) => update({ need: e.target.value })}
            >
              <option value="">{lang === "en" ? "All buyer needs" : "Semua kebutuhan"}</option>
              {buyerNeeds.map((need) => (
                <option key={need} value={need}>
                  {buyerNeedLabels[need]?.[lang] || need}
                </option>
              ))}
            </select>

            <select
              id="catalog-sort"
              className="sort-select"
              aria-label={t.sortLabel}
              value={query.sort}
              onChange={(e) => update({ sort: e.target.value })}
            >
              <option value="latest">{t.sortLatest}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
            </select>
          </div>
        </div>

        <div className="catalog-toolbar">
          <div ref={tabsRef} className="category-tabs" aria-label="Product categories">
            {["Semua", ...categories].map((category, index) => {
              const Icon = categoryIcons[index] || Gem;
              const label =
                category === "Semua"
                  ? t.allCategory
                  : categoryLabels[category as keyof typeof categoryLabels]?.[lang] || category;
              return (
                <button
                  type="button"
                  key={category}
                  className={`category-tab ${query.category === category ? "active" : ""}`}
                  aria-pressed={query.category === category}
                  onClick={() => update({ category })}
                >
                  <span className={`category-mark category-mark-${index}`} aria-hidden="true">
                    <Icon size={15} />
                  </span>
                  {label}
                </button>
              );
            })}
            <span className="category-indicator" aria-hidden="true" />
          </div>
        </div>

        <div className="catalog-result">
          <span aria-live="polite">
            {visible.length} {t.countSuffix}
            {query.q ? ` ${t.countFor} “${query.q}”` : ""}
          </span>
          {hasFilters && (
            <button type="button" className="text-button" onClick={reset}>
              {t.reset} <X size={14} />
            </button>
          )}
          <span className="catalog-result-note">{t.noteRight}</span>
        </div>

        <div
          key={`${query.q}|${query.category}|${query.need}|${query.brand}|${query.sort}`}
          className={`product-grid ${pending ? "is-pending" : ""}`}
          aria-busy={pending}
        >
          {visible.slice(0, limit).map((product, i) => (
            <ProductCard key={product.id} product={product} eager={i < 8} />
          ))}
        </div>

        {!visible.length && (
          <div className="empty-state">
            <Search size={34} />
            <h3>{t.emptyTitle}</h3>
            <p>{t.emptyDesc}</p>
            <button type="button" className="button button-primary" onClick={reset}>
              {t.emptyCta}
            </button>
          </div>
        )}

        {visible.length > limit && (
          <div className="load-more">
            <button type="button" className="button button-outline" onClick={() => update({ limit: String(limit + 12) })}>
              {t.loadMore} <Plus size={16} />
            </button>
          </div>
        )}
      </section>
    </>
  );
}
