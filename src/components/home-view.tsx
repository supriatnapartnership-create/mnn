"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { copy, newsCategoryLabels, pickLang } from "@/lib/i18n";
import type { Product } from "@/lib/product";
import type { NewsArticle } from "@/lib/news";
import { useLang } from "./language-provider";
import { Ornament } from "./ornament";
import { ProductCard } from "./product-card";
import { Reveal } from "./reveal";
import { ProductRegistrationSection } from "./product-registration-section";

export function HomeView({ featuredProducts, latestNews }: { featuredProducts: Product[]; latestNews: NewsArticle[] }) {
  const { lang } = useLang();
  const t = copy[lang].home;
  const heroRef = useRef<HTMLElement>(null);
  const flowListRef = useRef<HTMLDivElement>(null);
  const newsListRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [activeNews, setActiveNews] = useState(0);
  const [activeSection, setActiveSection] = useState("hero");

  const sectionLinks = [
    { id: "hero", label: copy[lang].nav.home },
    { id: "alur", label: t.processKicker },
    { id: "produk", label: t.featuredKicker },
    ...(latestNews.length ? [{ id: "wawasan", label: t.newsKicker }] : []),
  ];
  const activeRailIndex = Math.max(0, sectionLinks.findIndex((s) => s.id === activeSection));

  useLayoutEffect(() => {
    const col = flowListRef.current;
    if (!col) return;
    const sync = () => {
      const btn = col.querySelectorAll<HTMLElement>(".flow-step-trigger")[activeStep];
      if (!btn) return;
      col.style.setProperty("--slider-y", `${btn.offsetTop}px`);
      col.style.setProperty("--slider-h", `${btn.offsetHeight}px`);
      if (!col.dataset.ready) {
        col.querySelector(".flow-active-slider")?.getBoundingClientRect();
        col.dataset.ready = "true";
      }
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(col);
    return () => observer.disconnect();
  }, [activeStep, lang]);

  useLayoutEffect(() => {
    const list = newsListRef.current;
    if (!list) return;
    const sync = () => {
      const row = list.querySelectorAll<HTMLElement>(".news-editorial-row")[activeNews];
      if (!row) return;
      list.style.setProperty("--slider-y", `${row.offsetTop}px`);
      list.style.setProperty("--slider-h", `${row.offsetHeight}px`);
      if (!list.dataset.ready) {
        list.querySelector(".news-active-slider")?.getBoundingClientRect();
        list.dataset.ready = "true";
      }
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeNews, lang, latestNews.length]);

  useEffect(() => {
    const ids = ["hero", "alur", "produk", "wawasan"];
    const elements = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: "-42% 0px -42% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  function onHeroPointerMove(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    heroRef.current.style.setProperty("--mx", x.toFixed(3));
    heroRef.current.style.setProperty("--my", y.toFixed(3));
  }

  function onHeroPointerLeave() {
    if (!heroRef.current) return;
    heroRef.current.style.setProperty("--mx", "0");
    heroRef.current.style.setProperty("--my", "0");
  }

  return (
    <main id="main">
      <nav
        className="section-rail"
        aria-label="Section progress"
        style={{ "--rail-idx": activeRailIndex } as CSSProperties}
      >
        <span className="rail-active-slider" aria-hidden="true" />
        {sectionLinks.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className={`rail-item ${activeSection === sec.id ? "active" : ""}`}
            aria-label={sec.label}
            aria-current={activeSection === sec.id ? "location" : undefined}
          >
            <span className="rail-bar" aria-hidden="true" />
          </a>
        ))}
      </nav>

      {/* Screen 1: Inset Deep Cobalt Architectural Monolith */}
      <section id="hero" ref={heroRef} className="hero-viewport-wrap" aria-labelledby="hero-title" onPointerMove={onHeroPointerMove} onPointerLeave={onHeroPointerLeave}>
        <div className="hero-monolith">
          <div className="hero-arch-grid" aria-hidden="true" />
          <div className="hero-spotlight" aria-hidden="true" />
          <Ornament className="hero-ribbon-bg" />

          <div className="container mnn-hero-grid">
            <div className="mnn-hero-copy">
              <span className="hero-kicker-line">{t.eyebrow}</span>

              <h1 id="hero-title">
                <span className="hero-line-mask">
                  <span>{t.heroLine1}</span>
                </span>
                <span className="hero-line-mask hero-line-2">
                  <span>
                    <em className="hero-amber-text">{t.heroLine2}</em>
                  </span>
                </span>
              </h1>

              <p className="mnn-hero-subtitle">{t.heroSubtitle}</p>

              <div className="mnn-hero-actions">
                <Link href="/products" className="button button-light-solid">
                  <span>{t.heroPrimary}</span>
                </Link>
                <Link href="/about" className="button button-ghost-light">
                  <span>{copy[lang].nav.about}</span>
                </Link>
              </div>
            </div>

            <div className="hero-brand-stage">
              <div className="hero-emblem-card">
                <svg className="hero-orbit-svg" viewBox="0 0 260 260" fill="none" aria-hidden="true">
                  <circle
                    className="hero-orbit-outer"
                    cx="130"
                    cy="130"
                    r="116"
                    stroke="rgba(28, 87, 196, 0.22)"
                    strokeWidth="1.5"
                    strokeDasharray="46 18 12 18"
                  />
                  <circle
                    className="hero-orbit-inner"
                    cx="130"
                    cy="130"
                    r="94"
                    stroke="rgba(235, 122, 22, 0.34)"
                    strokeWidth="1.5"
                    strokeDasharray="64 26"
                  />
                </svg>
                <img src="/brand/logo.webp" alt="Logo PT Mitra Niaga Nusantara" width="132" height="132" />
                <span className="hero-emblem-title">PT Mitra Niaga Nusantara</span>
              </div>

              <div className="hero-bridge-pill" aria-label="UMKM MNN B2B">
                <span>UMKM</span>
                <span className="bento-flow-line" aria-hidden="true" />
                <strong>MNN</strong>
                <span className="bento-flow-line" aria-hidden="true" />
                <span>B2B</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 2: Clean Porcelain Canvas — High-Contrast Interactive 3-Stage Flow */}
      <section id="alur" className="screen-section container">
        <Reveal>
          <div className="section-head">
            <div>
              <p className="section-kicker">{t.processKicker}</p>
              <h2>
                {t.processTitle1} <em>{t.processTitle2}</em>
              </h2>
            </div>
            <p>{t.processDesc}</p>
          </div>
        </Reveal>

        <div className="interactive-flow-grid">
          <div ref={flowListRef} className="flow-steps-col" role="tablist" aria-label={t.processKicker}>
            <span className="flow-active-slider" aria-hidden="true" />
            {t.processSteps.map((item, idx) => (
              <button
                key={item.step}
                type="button"
                role="tab"
                aria-selected={activeStep === idx}
                className={`flow-step-trigger ${activeStep === idx ? "active" : ""}`}
                onClick={() => setActiveStep(idx)}
              >
                <span className="flow-step-num">{item.step}</span>
                <h3>{item.title}</h3>
              </button>
            ))}
          </div>

          <div
            className="flow-detail-viewport"
            style={{ "--active-step": activeStep, "--step-count": t.processSteps.length } as CSSProperties}
          >
            <div className="flow-detail-track">
              {t.processSteps.map((st) => (
                <div key={st.step} className="flow-detail-slide">
                  <span className="flow-detail-watermark" aria-hidden="true">
                    {st.step}
                  </span>
                  <p className="flow-detail-desc">{st.desc}</p>
                </div>
              ))}
            </div>
            <div className="flow-progress-track" aria-hidden="true">
              <span className="flow-progress-thumb" />
            </div>
          </div>
        </div>
      </section>

      {/* Screen 3: Inset Deep Cobalt Gallery Monolith with Pure-White Cards */}
      <section id="produk" className="screen-viewport-wrap">
        <div className="gallery-monolith">
          <div className="container">
            <Reveal>
              <div className="section-head">
                <div>
                  <p className="section-kicker">{t.featuredKicker}</p>
                  <h2>
                    {t.featuredTitle1} <em>{t.featuredTitle2}</em>
                  </h2>
                </div>
                <p>{t.featuredSub}</p>
              </div>
            </Reveal>

            <div className="product-grid">
              {featuredProducts.slice(0, 4).map((product, i) => (
                <ProductCard key={product.id} product={product} eager={i < 4} />
              ))}
            </div>

            <div className="load-more">
              <Link href="/products" className="button button-light-solid">
                {t.viewAllProducts}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 4: Clean Light Interactive Magazine News Stage */}
      {latestNews.length > 0 && (
        <section id="wawasan" className="screen-section container">
          <Reveal>
            <div className="section-head">
              <div>
                <p className="section-kicker">{t.newsKicker}</p>
                <h2>
                  {t.newsTitle1} <em>{t.newsTitle2}</em>
                </h2>
              </div>
              <Link href="/news" className="text-button">
                {t.viewAllNews}
              </Link>
            </div>
          </Reveal>

          <div className="news-stage-grid">
            <div
              className="news-stage-viewport"
              style={{ "--active-news": activeNews } as CSSProperties}
            >
              <div className="news-stage-track">
                {latestNews.map((article) => (
                  <Link key={article.id} href={`/news/${article.slug}`} className="news-stage-slide">
                    <div className="news-stage-frame">
                      {article.cover_image ? (
                        <img
                          src={article.cover_image}
                          alt={pickLang(lang, article.title, article.title_en)}
                          loading="lazy"
                        />
                      ) : (
                        <span className="photo-placeholder">MNN</span>
                      )}
                      <div className="news-stage-overlay">
                        <span className="news-cat-pill">
                          {newsCategoryLabels[article.category]?.[lang] || article.category}
                        </span>
                        <p>{pickLang(lang, article.excerpt, article.excerpt_en)}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div ref={newsListRef} className="news-editorial-list">
              <span className="news-active-slider" aria-hidden="true" />
              {latestNews.map((article, idx) => (
                <button
                  key={article.id}
                  type="button"
                  aria-pressed={activeNews === idx}
                  className={`news-editorial-row ${activeNews === idx ? "active" : ""}`}
                  onClick={() => setActiveNews(idx)}
                >
                  <span className="news-row-index">0{idx + 1}</span>
                  <div className="news-row-body">
                    <div className="news-meta">
                      <span>
                        {new Date(article.published_at).toLocaleDateString(lang === "en" ? "en-US" : "id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <h3>{pickLang(lang, article.title, article.title_en)}</h3>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      <ProductRegistrationSection />
    </main>
  );
}
