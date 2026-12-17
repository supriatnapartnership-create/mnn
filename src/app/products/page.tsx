import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Catalog } from "@/components/catalog";
import { getProducts } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Produk / Products",
  description: "Jelajahi produk F&B, Fashion, dan Kerajinan dari mitra UMKM terkurasi PT Mitra Niaga Nusantara.",
};

export default async function ProductsPage() {
  const products = await getProducts();
  return (
    <>
      <Header />
      <main id="main">
        <Suspense fallback={<div className="container loading-state">Menyiapkan katalog produk…</div>}>
          <Catalog products={products} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
