"use client";

import Link from "next/link";
import { useLang } from "./language-provider";

export function BackHomeButton() {
  const { lang } = useLang();

  return (
    <div className="back-home-wrap">
      <Link href="/" className="back-home-link">
        <span>{lang === "en" ? "Back to Home" : "Kembali ke Beranda"}</span>
      </Link>
    </div>
  );
}
