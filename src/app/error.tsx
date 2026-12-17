"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="container empty-state page-empty">
      <h1>Halaman belum dapat dimuat.</h1>
      <p>Periksa koneksi Anda, lalu coba muat ulang halaman.</p>
      <button className="button button-primary" onClick={reset}>
        Coba lagi
      </button>
      <Link href="/" className="text-button">
        Kembali ke beranda
      </Link>
    </main>
  );
}
