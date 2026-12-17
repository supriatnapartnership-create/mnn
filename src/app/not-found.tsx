import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="container empty-state page-empty">
        <h1>Halaman tidak ditemukan.</h1>
        <p>Halaman atau produk yang Anda cari mungkin sudah berpindah atau diarsipkan.</p>
        <Link className="button button-primary" href="/products">
          Jelajahi Produk
        </Link>
      </main>
      <Footer />
    </>
  );
}
