"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { copy } from "@/lib/i18n";
import { MNN_WHATSAPP } from "@/lib/product";
import { BackHomeButton } from "./back-home-button";
import { useLang } from "./language-provider";
import { Reveal } from "./reveal";

export function PartnershipView() {
  const { lang } = useLang();
  const t = copy[lang].partnership;

  const waHref = `https://wa.me/${MNN_WHATSAPP}?text=${encodeURIComponent(
    lang === "en"
      ? "Hello PT Mitra Niaga Nusantara, I would like to apply as an MSME supplier / explore a commercial partnership."
      : "Halo PT Mitra Niaga Nusantara, saya ingin mengajukan kemitraan sebagai pemasok UMKM / menjajaki kolaborasi bisnis.",
  )}`;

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
            <p className="lead">{t.lead}</p>
          </div>
          <div className="subpage-metric-card">
            <img src="/brand/logo.webp" alt="" width="48" height="48" />
            <strong>6 {lang === "en" ? "Segments" : "Segmen"}</strong>
            <span>{lang === "en" ? "End-to-End Supply Network" : "Jejaring Rantai Pasok"}</span>
          </div>
        </div>
      </section>

      <section className="page-band container">
        <Reveal>
          <div className="section-head">
            <div>
              <p className="section-kicker">{t.networkKicker}</p>
              <h2>
                {t.networkTitle1} <em>{t.networkTitle2}</em>
              </h2>
            </div>
          </div>
        </Reveal>
        <div className="sweep-list">
          {t.networks.map((item, idx) => (
            <Reveal key={item.title} delay={idx * 50}>
              <div className="sweep-row">
                <span className="sweep-index">0{idx + 1}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="page-band container">
        <Reveal>
          <div className="section-head">
            <div>
              <p className="section-kicker">{t.flowKicker}</p>
              <h2>
                {t.flowTitle1} <em>{t.flowTitle2}</em>
              </h2>
            </div>
          </div>
        </Reveal>
        <div className="open-ruled-grid two-cols">
          {t.steps.map((step, idx) => (
            <Reveal key={step.num} delay={idx * 70}>
              <article className="open-ruled-item">
                <span className="ruled-num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container mnn-cta-banner">

        <div className="mnn-cta-copy">
          <h2>
            {t.ctaTitle1} <em>{t.ctaTitle2}</em>
          </h2>
          <p>{t.ctaDesc}</p>
        </div>
        <div className="mnn-cta-actions">
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="button button-ribbon">
            <MessageCircle size={16} />
            {t.ctaButton}
          </a>
          <Link href="/contact" className="button button-ghost-light">
            {t.ctaSecondary}
          </Link>
        </div>
      </section>
    </main>
  );
}
