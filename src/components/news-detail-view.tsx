"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { copy, newsCategoryLabels, pickLang } from "@/lib/i18n";
import type { NewsArticle } from "@/lib/news";
import { useLang } from "./language-provider";
import { ShareProduct } from "./product-actions";

export function NewsDetailView({ article, related }: { article: NewsArticle; related: NewsArticle[] }) {
  const { lang } = useLang();
  const t = copy[lang].news;
  const title = pickLang(lang, article.title, article.title_en);
  const content = pickLang(lang, article.content, article.content_en);

  return (
    <main id="main" className="container detail-page">
      <div className="detail-topline">
        <Link href="/news" className="back-link">
          <ArrowLeft size={16} />
          {t.backToNews}
        </Link>
        <ShareProduct title={title} />
      </div>

      <article className="news-article-shell">
        <div className="news-meta" style={{ marginBottom: 12 }}>
          <span className="news-cat-badge">{newsCategoryLabels[article.category]?.[lang] || article.category}</span>
          <span>
            {new Date(article.published_at).toLocaleDateString(lang === "en" ? "en-US" : "id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
        <h1 style={{ fontFamily: "var(--font-display), serif", fontSize: "clamp(34px, 4vw, 52px)", color: "var(--navy)" }}>
          {title}
        </h1>

        {article.cover_image && (
          <div className="news-article-cover">
            <img src={article.cover_image} alt={title} />
          </div>
        )}

        <div className="news-article-content">{content}</div>
      </article>

      {related.length > 0 && (
        <section className="related-section">
          <div className="related-heading">
            <h2>{t.relatedTitle}</h2>
          </div>
          <div className="news-grid">
            {related.map((item) => (
              <Link key={item.id} href={`/news/${item.slug}`} className="news-open-item">
                <div className="news-slant-media">
                  {item.cover_image ? (
                    <img src={item.cover_image} alt={pickLang(lang, item.title, item.title_en)} loading="lazy" />
                  ) : (
                    <span className="photo-placeholder">MNN</span>
                  )}
                </div>
                <div className="news-open-copy">
                  <div className="news-meta">
                    <span className="news-cat-label">{newsCategoryLabels[item.category]?.[lang] || item.category}</span>
                  </div>
                  <h3>{pickLang(lang, item.title, item.title_en)}</h3>
                  <p>{pickLang(lang, item.excerpt, item.excerpt_en)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
