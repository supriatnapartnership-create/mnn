"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { copy, type Lang } from "@/lib/i18n";
import { Brand } from "./brand";
import { useLang } from "./language-provider";
import styles from "./header.module.css";

function FlagIcon({ code }: { code: Lang }) {
  if (code === "id") {
    return (
      <svg className={styles.langFlag} width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
        <rect width="20" height="7" fill="#CE1126" />
        <rect y="7" width="20" height="7" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg className={styles.langFlag} width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
      <rect width="20" height="14" fill="#012169" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#FFFFFF" strokeWidth="2.8" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#C8102E" strokeWidth="1.4" />
      <path d="M10 0V14M0 7H20" stroke="#FFFFFF" strokeWidth="4.2" />
      <path d="M10 0V14M0 7H20" stroke="#C8102E" strokeWidth="2.4" />
    </svg>
  );
}

const langOptions: { code: Lang; label: string; short: string }[] = [
  { code: "id", label: "Indonesia", short: "ID" },
  { code: "en", label: "English", short: "EN" },
];

export function Header() {
  const pathname = usePathname();
  const { lang, setLang } = useLang();
  const t = copy[lang].nav;
  const navRef = useRef<HTMLElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const [langOpen, setLangOpen] = useState(false);

  const links = [
    { href: "/about", label: t.about, short: lang === "en" ? "About" : "Tentang" },
    { href: "/products", label: t.products, short: lang === "en" ? "Catalog" : "Katalog" },
    { href: "/partnership", label: t.partnership, short: lang === "en" ? "Partners" : "Mitra" },
    { href: "/news", label: t.news, short: lang === "en" ? "Journal" : "Wawasan" },
    { href: "/daftarkan-produk", label: lang === "en" ? "Submit a Product" : "Daftarkan Produk", short: lang === "en" ? "Submit" : "Daftar" },
  ];

  const activeHref = links.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.href ?? null;

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const sync = () => {
      const target = activeHref
        ? nav.querySelector<HTMLElement>('a[aria-current="page"]')
        : null;
      if (!target) {
        nav.style.setProperty("--nav-on", "0");
        delete nav.dataset.ready;
        return;
      }
      nav.style.setProperty("--nav-x", `${target.offsetLeft}px`);
      nav.style.setProperty("--nav-w", `${target.offsetWidth}px`);
      nav.style.setProperty("--nav-on", "1");
      if (!nav.dataset.ready) {
        nav.querySelector("span")?.getBoundingClientRect();
        nav.dataset.ready = "true";
      }
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [activeHref, lang]);

  useEffect(() => {
    if (!langOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLangOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [langOpen]);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Brand />
        <nav
          ref={navRef}
          className={styles.navigation}
          aria-label={lang === "en" ? "Main navigation" : "Navigasi utama"}
        >
          <span className={styles.navSlider} aria-hidden="true" />
          {links.map((item) => {
            const isCurrent = activeHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
              >
                <span className={styles.fullLabel}>{item.label}</span>
                <span className={styles.shortLabel}>{item.short}</span>
              </Link>
            );
          })}
        </nav>
        <div className={styles.actions}>
          <div ref={langRef} className={styles.langWrap}>
            <button
              type="button"
              className={styles.langTrigger}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              aria-label={lang === "en" ? "Select language" : "Pilih bahasa"}
              onClick={() => setLangOpen((open) => !open)}
            >
              <FlagIcon code={lang} />
              <span>{lang.toUpperCase()}</span>
              <ChevronDown size={13} className={styles.langChevron} aria-hidden="true" />
            </button>

            <div className={styles.langMenu} role="listbox" data-open={langOpen ? "true" : "false"} aria-label={lang === "en" ? "Languages" : "Pilihan bahasa"}>
              {langOptions.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  role="option"
                  aria-selected={lang === opt.code}
                  className={styles.langOption}
                  onClick={() => {
                    setLang(opt.code);
                    setLangOpen(false);
                  }}
                >
                  <FlagIcon code={opt.code} />
                  <span>{opt.label}</span>
                  <span className={styles.langCode}>{opt.short}</span>
                </button>
              ))}
            </div>
          </div>
          <Link href="/contact" className={styles.contact} aria-label={t.contact}>
            <span className={styles.fullLabel}>{lang === "en" ? "Let's talk" : "Mari terhubung"}</span><span className={styles.shortLabel}>{lang === "en" ? "Contact" : "Kontak"}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
