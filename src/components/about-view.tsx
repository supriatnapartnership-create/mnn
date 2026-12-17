"use client";

import { copy } from "@/lib/i18n";
import { BackHomeButton } from "./back-home-button";
import { useLang } from "./language-provider";
import { Reveal } from "./reveal";

export function AboutView() {
  const { lang } = useLang();
  const t = copy[lang].about;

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
          </div>
          <div className="subpage-metric-card">
            <img src="/brand/logo.webp" alt="" width="48" height="48" />
            <strong>PT Mitra Niaga Nusantara</strong>
            <span>Trading &amp; Product Aggregation</span>
          </div>
        </div>
      </section>

      <section className="page-band container">
        <div className="about-story-grid">
          <Reveal>
            <div className="about-prose">
              {t.intro.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </Reveal>
          <Reveal delay={100} variant="scale">
            <div className="vision-ribbon-panel">
              <span>{t.visionLabel}</span>
              <p>{t.vision}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="page-band container">
        <Reveal>
          <div className="section-head">
            <div>
              <p className="section-kicker">{t.modelKicker}</p>
              <h2>{t.activitiesLabel}</h2>
            </div>
          </div>
        </Reveal>
        <div className="open-ruled-grid">
          {t.activities.map((act, idx) => (
            <Reveal key={act.title} delay={idx * 65}>
              <article className="open-ruled-item">

                <h3>{act.title}</h3>
                <p>{act.desc}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="page-band-soft">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div>
                <p className="section-kicker">{t.valuesKicker}</p>
                <h2>
                  {t.valuesTitle1} <em>{t.valuesTitle2}</em>
                </h2>
              </div>
            </div>
          </Reveal>
          <div className="open-values-strip">
            {t.values.map((val, idx) => (
              <Reveal key={val.title} delay={idx * 55}>
                <article className="open-value-col">

                  <h3>{val.title}</h3>
                  <p>{val.desc}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>


    </main>
  );
}
