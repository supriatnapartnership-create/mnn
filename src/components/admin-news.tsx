"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Archive, Eye, Newspaper, Pencil, RotateCcw, Search } from "lucide-react";
import { newsCategories, type NewsArticle } from "@/lib/news";
import { statusNames } from "@/lib/product";
import { changeNewsStatusAction } from "@/app/admin/actions";

function StatusButton({ archived }: { archived: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={`icon-button ${archived ? "action-restore" : "action-archive"}`}
      disabled={pending}
      aria-label={archived ? "Kembalikan ke draft" : "Arsipkan artikel"}
      title={archived ? "Kembalikan ke draft" : "Arsipkan artikel"}
    >
      {archived ? <RotateCcw size={17} /> : <Archive size={17} />}
    </button>
  );
}

export function AdminNews({ articles }: { articles: NewsArticle[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const filtered = articles.filter(
    (a) =>
      `${a.title} ${a.title_en} ${a.excerpt}`.toLowerCase().includes(q.toLowerCase()) &&
      (!category || a.category === category) &&
      (!status || a.status === status),
  );

  return (
    <section className="admin-products" aria-labelledby="news-heading">
      <div className="admin-table-top">
        <div className="admin-table-heading">
          <h2 id="news-heading">
            Daftar artikel <span>{filtered.length}</span>
          </h2>
          <p>Kelola aktivitas perusahaan, cerita mitra UMKM, dan artikel wawasan pasar.</p>
        </div>
        <div className="admin-category-tabs" role="group" aria-label="Filter kategori berita">
          {["", ...newsCategories].map((cat) => (
            <button
              key={cat || "all"}
              type="button"
              className={`admin-cat-tab ${category === cat ? "active" : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat || "Semua"}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-table-toolbar">
        <label className="admin-search">
          <Search size={18} />
          <input
            aria-label="Cari artikel"
            placeholder="Cari judul atau ringkasan artikel…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={100}
          />
        </label>
        <select aria-label="Filter status" value={status} onChange={(e) => setStatus(e.target.value)}>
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
              <th>Artikel</th>
              <th>Kategori</th>
              <th>Tanggal</th>
              <th>Status</th>
              <th>
                <span className="sr-only">Tindakan</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr key={a.id}>
                <td>
                  <div className="admin-product-cell">
                    {a.cover_image ? (
                      <img src={a.cover_image} alt="" width="52" height="56" />
                    ) : (
                      <span className="admin-product-placeholder">
                        <Newspaper size={22} />
                      </span>
                    )}
                    <div>
                      <Link href={`/admin/news/${a.id}`}>{a.title}</Link>
                      <span>{a.title_en || a.excerpt}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="table-category">{a.category}</span>
                </td>
                <td className="table-price">
                  {new Date(a.published_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td>
                  <span className={`status-badge status-${a.status}`}>
                    <span />
                    {statusNames[a.status]}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    {a.status === "published" && (
                      <Link href={`/news/${a.slug}`} target="_blank" className="icon-button action-view" title="Baca artikel">
                        <Eye size={17} />
                      </Link>
                    )}
                    <Link href={`/admin/news/${a.id}`} className="icon-button action-edit" title="Edit artikel">
                      <Pencil size={16} />
                    </Link>
                    <form action={changeNewsStatusAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="status" value={a.status === "archived" ? "draft" : "archived"} />
                      <StatusButton archived={a.status === "archived"} />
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
          <Newspaper size={30} />
          <h3>Belum ada artikel yang cocok.</h3>
          <p>Coba ubah filter atau tulis artikel baru.</p>
        </div>
      )}
    </section>
  );
}
