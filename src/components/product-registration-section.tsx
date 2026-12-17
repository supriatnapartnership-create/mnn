"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useLang } from "./language-provider";
import styles from "./product-registration-section.module.css";

export function ProductRegistrationSection() {
  const { lang } = useLang();
  return <section id="daftarkan-produk" className={styles.section} aria-labelledby="registration-heading"><div className={`container ${styles.inner}`}>
    <div><p>{lang === "en" ? "For local makers" : "Untuk produsen UMKM"}</p><h2 id="registration-heading">{lang === "en" ? "Bring your product to MNN." : "Kenalkan produk Anda kepada MNN."}</h2></div>
    <div className={styles.action}><p>{lang === "en" ? "Submit your product details and photos. Our team will review them before an approved product is prepared for the catalog." : "Kirim detail dan foto produk usaha Anda. Tim kami meninjau setiap pengajuan sebelum produk yang disetujui disiapkan untuk katalog."}</p><Link href="/daftarkan-produk" className="button button-primary">{lang === "en" ? "Submit a Product" : "Daftarkan Produk"}<ArrowUpRight size={18} aria-hidden="true" /></Link></div>
  </div></section>;
}
