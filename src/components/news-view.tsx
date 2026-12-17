"use client";

import { useState } from "react";
import Link from "next/link";
import { Newspaper } from "lucide-react";
import { copy, newsCategoryLabels, pickLang } from "@/lib/i18n";
import { newsCategories, type NewsArticle } from "@/lib/news";
import { BackHomeButton } from "./back-home-button";
import { useLang } from "./language-provider";
import { Reveal } from "./reveal";

export function NewsView({ articles }: { articles: NewsArticle[] }) {
  const { lang } = useLang();
  const t = copy[lang].news;
  const [selectedCat, setSelectedCat] = useState<string>("All");

  const visible = selectedCat === "All" ? articles : articles.filter((a) => a.category === selectedCat);

  return (
    <main id="main">
      <section className="subpage-hero">

        <div className="container subpage-hero-inner">
          <div>
            <BackHomeButton />
            <span className="hero-kicker-line">{t.kicker}</span>
            <h1>
              {t.title1} <em>{t.title2}</em>
            </h1>
            <p className="lead">{t.subtitle}</p>
          </div>
          <div className="subpage-metric-card">
            <img src="/brand/logo.webp" alt="" width="48" height="48" />
            <strong>{articles.length}</strong>
            <span>{lang === "en" ? "Published Stories" : "Artikel Terbit"}</span>
          </div>
        </div>
      </section>

      <section className="page-band container">
        <div className="buyer-needs-bar" style={{ marginBottom: 28 }}>
          <button
            type="button"
            className={`need-pill ${selectedCat === "All" ? "active" : ""}`}
            onClick={() => setSelectedCat("All")}
          >
            {t.allCategory}
          </button>
          {newsCategories.map((cat) => (
            <button
              type="button"
              key={cat}
              className={`need-pill ${selectedCat === cat ? "active" : ""}`}
              onClick={() => setSelectedCat(cat)}
            >
              {newsCategoryLabels[cat]?.[lang] || cat}
            </button>
          ))}
        </div>

        <div className="news-grid">
          {visible.map((article, idx) => (
            <Reveal key={article.id} delay={idx * 70}>
              <Link href={`/news/${article.slug}`} className="news-open-item">
                <div className="news-slant-media">
                  {article.cover_image ? (
                    <img src={article.cover_image} alt={pickLang(lang, article.title, article.title_en)} loading={idx < 3 ? "eager" : "lazy"} />
                  ) : (
                    <span className="photo-placeholder">MNN</span>
                  )}
                </div>
                <div className="news-open-copy">
                  <div className="news-meta">
                    <span className="news-cat-label">{newsCategoryLabels[article.category]?.[lang] || article.category}</span>
                    <span>
                      {new Date(article.published_at).toLocaleDateString(lang === "en" ? "en-US" : "id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h3>{pickLang(lang, article.title, article.title_en)}</h3>
                  <p>{pickLang(lang, article.excerpt, article.excerpt_en)}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        {!visible.length && (
          <div className="empty-state">
            <Newspaper size={34} />
            <h3>{t.empty}</h3>
          </div>
        )}
      </section>
    </main>
  );
}
