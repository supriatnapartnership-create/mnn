import Link from "next/link";
import { Plus } from "lucide-react";
import { getProducts } from "@/lib/repository";
import { AdminProducts } from "@/components/admin-products";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ category?: string; notice?: string; product?: string }> }) {
  const products = await getProducts(true);
  const { category, notice, product: productId } = await searchParams;
  const approved = notice === "approved" && products.find((product) => product.id === productId);

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p>Kelola koleksi</p>
          <h1>Daftar produk.</h1>
          <span>Cari, saring per kategori, atau tambahkan karya baru ke katalog.</span>
        </div>
        <Link className="button button-primary" href="/admin/produk/baru"><Plus size={18} />Tambah produk</Link>
      </div>

      {approved && <p className="submission-approved-notice" role="status">Pengajuan disetujui dan ditambahkan sebagai draft. <Link href={`/admin/produk/${approved.id}`}>Edit dan siapkan publikasi</Link>.</p>}
      <AdminProducts products={products} initialCategory={category || ""} />
    </>
  );
}
