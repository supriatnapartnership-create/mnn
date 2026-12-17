"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Archive, Eye, ChevronLeft, ChevronRight, Pencil, Search, Package, RotateCcw } from "lucide-react";
import { categories, rupiah, statusNames, type Product } from "@/lib/product";
import { changeStatusAction } from "@/app/admin/actions";

function StatusButton({ archived }: { archived: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={`icon-button ${archived ? "action-restore" : "action-archive"}`}
      disabled={pending}
      aria-label={archived ? "Kembalikan ke draft" : "Arsipkan produk"}
      title={archived ? "Kembalikan ke draft" : "Arsipkan produk"}
    >
      {archived ? <RotateCcw size={17} /> : <Archive size={17} />}
    </button>
  );
}

export function AdminProducts({ products, initialCategory = "" }: { products: Product[]; initialCategory?: string }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [prevInitial, setPrevInitial] = useState(initialCategory);
  const [page, setPage] = useState(0);

  if (initialCategory !== prevInitial) {
    setPrevInitial(initialCategory);
    setCategory(initialCategory);
    setPage(0);
  }

  const filtered = products.filter(
    (p) =>
      `${p.title} ${p.title_en} ${p.brand}`.toLowerCase().includes(q.toLowerCase()) &&
      (!status || p.status === status) &&
      (!category || p.category === category),
  );
  const pages = Math.ceil(filtered.length / 10);
  const current = Math.min(page, Math.max(0, pages - 1));

  return (
    <section className="admin-products" aria-labelledby="products-heading">
      <div className="admin-table-top">
        <div className="admin-table-heading">
          <h2 id="products-heading">
            Katalog produk <span>{filtered.length}</span>
          </h2>
          <p>Kelola produk UMKM, toggle harga &amp; produsen, serta status tayang.</p>
        </div>
        <div className="admin-category-tabs" role="group" aria-label="Filter kategori cepat">
          {["", ...categories].map((cat) => {
            const count = cat ? products.filter((p) => p.category === cat).length : products.length;
            return (
              <button
                key={cat || "all"}
                type="button"
                className={`admin-cat-tab ${category === cat ? "active" : ""}`}
                onClick={() => {
                  setCategory(cat);
                  setPage(0);
                }}
              >
                {cat || "Semua"} <span>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="admin-table-toolbar">
        <label className="admin-search">
          <Search size={18} />
          <input
            aria-label="Cari produk admin"
            placeholder="Cari nama produk atau mitra UMKM…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            maxLength={100}
          />
        </label>
        <select
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
        >
          <option value="">Semua status</option>
          <option value="published">Tayang</option>
          <option value="draft">Draft</option>
          <option value="archived">Arsip</option>
        </select>
      </div>

      <div className="admin-table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Kategori</th>
              <th>Harga</th>
              <th>Status</th>
              <th>
                <span className="sr-only">Tindakan</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(current * 10, current * 10 + 10).map((p) => (
              <tr key={p.id}>
                <td data-label="Produk">
                  <div className="admin-product-cell">
                    {p.images[0] ? (
                      <img src={p.images[0]} alt="" width="52" height="60" />
                    ) : (
                      <span className="admin-product-placeholder">
                        <Package size={22} />
                      </span>
                    )}
                    <div>
                      <Link href={`/admin/produk/${p.id}`}>{p.title}</Link>
                      <span>
                        {p.brand} · {p.show_producer ? "Produsen tampil" : "Produsen disembunyikan"}
                      </span>
                    </div>
                  </div>
                </td>
                <td data-label="Kategori">
                  <span className="table-category">{p.category}</span>
                </td>
                <td data-label="Harga" className={p.show_price && p.price > 0 ? "table-price" : "table-price-muted"}>
                  {p.show_price && p.price > 0 ? rupiah(p.price) : "Sesuai penawaran (Hidden)"}
                </td>
                <td data-label="Status">
                  <span className={`status-badge status-${p.status}`}>
                    <span />
                    {statusNames[p.status]}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    {p.status === "published" && (
                      <Link
                        href={`/products/${p.slug}`}
                        target="_blank"
                        className="icon-button action-view"
                        aria-label={`Lihat ${p.title}`}
                        title="Lihat di katalog"
                      >
                        <Eye size={17} />
                      </Link>
                    )}
                    <Link
                      href={`/admin/produk/${p.id}`}
                      className="icon-button action-edit"
                      aria-label={`Edit ${p.title}`}
                      title="Edit produk"
                    >
                      <Pencil size={16} />
                    </Link>
                    <form
                      action={changeStatusAction}
                      onSubmit={(e) => {
                        if (
                          p.status !== "archived" &&
                          !window.confirm(`Arsipkan “${p.title}”? Produk tidak lagi tampil di katalog.`)
                        ) {
                          e.preventDefault();
                        }
                      }}
                    >
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="status" value={p.status === "archived" ? "draft" : "archived"} />
                      <StatusButton archived={p.status === "archived"} />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!filtered.length && (
        <div className="empty-state">
          <Package size={30} />
          <h3>Tidak ada produk yang cocok.</h3>
          <p>Coba kata kunci atau filter lain.</p>
        </div>
      )}

      <div className="admin-pagination">
        <span>
          {filtered.length ? `${current * 10 + 1} sampai ${Math.min(current * 10 + 10, filtered.length)}` : "0"} dari{" "}
          {filtered.length} produk
        </span>
        <div>
          <button
            className="icon-button"
            aria-label="Halaman sebelumnya"
            disabled={!current}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <span>
            {current + 1} / {Math.max(1, pages)}
          </span>
          <button
            className="icon-button"
            aria-label="Halaman berikutnya"
            disabled={current + 1 >= pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
