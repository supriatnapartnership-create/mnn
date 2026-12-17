"use client";

import Link from "next/link";
import { copy } from "@/lib/i18n";
import { Brand } from "./brand";
import { Ornament } from "./ornament";
import { useLang } from "./language-provider";

export function Footer() {
  const { lang } = useLang();
  const t = copy[lang];

  return (
    <footer className="site-footer">
      <div className="footer-surface">
        <span className="footer-watermark" aria-hidden="true">
          MNN
        </span>
        <div className="container footer-main">
          <div className="footer-brand">
            <Brand />
            <p>{t.footer.tagline}</p>
          </div>

          <div className="footer-columns">
            <div className="footer-col">
              <span className="footer-col-title">{t.footer.navTitle}</span>
              <div className="footer-nav-grid">
                <Link href="/">{t.nav.home}</Link>
                <Link href="/about">{t.nav.about}</Link>
                <Link href="/products">{t.nav.products}</Link>
                <Link href="/partnership">{t.nav.partnership}</Link>
                <Link href="/news">{t.nav.news}</Link>
                <Link href="/daftarkan-produk">{lang === "en" ? "Submit a Product" : "Daftarkan Produk"}</Link>
                <Link href="/contact">{t.nav.contact}</Link>
              </div>
            </div>
          </div>

          <Ornament className="footer-ornament" />
        </div>

        <div className="container footer-bottom">
          <div className="footer-legal">
            <span>
              © {new Date().getFullYear()} {t.footer.rights}
            </span>
          </div>
          <div className="footer-credits">
            <div className="credit-dev">
              <span>{t.footer.devBy}</span>
              <a
                href="https://www.linkedin.com/in/irsyad-andika/"
                target="_blank"
                rel="noopener noreferrer"
                className="credit-link credit-dev-link"
                title="LinkedIn Muhammad Irsyad Andika"
              >
                <span>Muhammad Irsyad Andika</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
