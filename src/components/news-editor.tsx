"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Check, ImagePlus, LoaderCircle, Newspaper, Save, Trash2 } from "lucide-react";
import { saveNewsAction } from "@/app/admin/actions";
import { newsCategories, type NewsArticle } from "@/lib/news";
import { statuses } from "@/lib/product";

const initial: NewsArticle = {
  id: "",
  slug: "preview",
  title: "",
  title_en: "",
  category: "Aktivitas",
  excerpt: "",
  excerpt_en: "",
  content: "",
  content_en: "",
  cover_image: "",
  status: "draft",
  published_at: "",
  created_at: "",
};

const statusLabels = { draft: "Draft", published: "Tayang", archived: "Arsip" };

export function NewsEditor({ article }: { article?: NewsArticle }) {
  const [state, action, pending] = useActionState(saveNewsAction, {});
  const [values, setValues] = useState<NewsArticle>(article || initial);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const fields = state.fields || {};
  const update = <K extends keyof NewsArticle>(key: K, value: NewsArticle[K]) =>
    setValues((old) => ({ ...old, [key]: value }));
  const error = (field: string) => fields[field] && <span className="field-error">{fields[field][0]}</span>;

  async function uploadCover(files: FileList | File[]) {
    const file = Array.from(files)[0];
    if (!file || uploading) return;
    setUploadError("");
    setUploading(true);
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
        throw new Error("Gunakan gambar JPG, PNG, atau WebP maksimal 2 MB.");
      }
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unggah sampul gagal.");
      update("cover_image", result.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Unggah sampul gagal.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <>
      <Link href="/admin/news" className="back-link">
        <Newspaper size={16} />
        Kembali ke Berita &amp; Wawasan
      </Link>
      <div className="admin-page-heading editor-heading">
        <div>
          <h1>{article ? "Edit artikel" : "Tulis artikel baru."}</h1>
          <span>Bagikan aktivitas perusahaan, cerita mitra UMKM, dan wawasan pasar dalam ID &amp; EN.</span>
        </div>
      </div>

      <form action={action} className="editor-layout">
        <input type="hidden" name="id" value={values.id} />
        <input type="hidden" name="cover_image" value={values.cover_image} />

        <div className="editor-main">
          <section className="editor-section">
            <div className="editor-section-heading">
              <div className="editor-section-title">
                <span className="editor-step-badge">01</span>
                <h2>Gambar sampul</h2>
              </div>
            </div>
            <input
              className="sr-only"
              type="file"
              ref={fileInput}
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                if (e.target.files) void uploadCover(e.target.files);
              }}
            />
            <div className="editor-photos">
              {values.cover_image ? (
                <div className="editor-photo">
                  <div className="editor-photo-thumb">
                    <img src={values.cover_image} alt="Sampul artikel" />
                  </div>
                  <div className="photo-actions">
                    <button
                      type="button"
                      className="icon-button photo-delete"
                      onClick={() => update("cover_image", "")}
                      aria-label="Hapus sampul"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="upload-zone"
                  disabled={uploading || pending}
                  onClick={() => fileInput.current?.click()}
                >
                  {uploading ? <LoaderCircle size={24} className="spin" /> : <ImagePlus size={24} />}
                  <strong>{uploading ? "Mengunggah…" : "Unggah sampul"}</strong>
                  <span>JPG, PNG, WebP · Maks. 2 MB</span>
                </button>
              )}
            </div>
            {uploadError && <p className="form-error">{uploadError}</p>}
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <div className="editor-section-title">
                <span className="editor-step-badge">02</span>
                <h2>Konten artikel (ID &amp; EN)</h2>
              </div>
            </div>

            <label className="field">
              Kategori <span className="required">*</span>
              <select
                name="category"
                value={values.category}
                onChange={(e) => update("category", e.target.value as NewsArticle["category"])}
              >
                {newsCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-row">
              <label className="field">
                Judul Artikel (ID) <span className="required">*</span>
                <input
                  name="title"
                  value={values.title}
                  onChange={(e) => update("title", e.target.value)}
                  required
                  minLength={4}
                  maxLength={120}
                />
                {error("title")}
              </label>
              <label className="field">
                Article Title (EN)
                <input
                  name="title_en"
                  value={values.title_en}
                  onChange={(e) => update("title_en", e.target.value)}
                  maxLength={120}
                />
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                Ringkasan Singkat (ID)
                <textarea
                  name="excerpt"
                  rows={3}
                  value={values.excerpt}
                  onChange={(e) => update("excerpt", e.target.value)}
                  maxLength={280}
                />
                {error("excerpt")}
              </label>
              <label className="field">
                Short Excerpt (EN)
                <textarea
                  name="excerpt_en"
                  rows={3}
                  value={values.excerpt_en}
                  onChange={(e) => update("excerpt_en", e.target.value)}
                  maxLength={280}
                />
              </label>
            </div>

            <label className="field">
              Isi Artikel (Bahasa Indonesia)
              <textarea
                name="content"
                rows={8}
                value={values.content}
                onChange={(e) => update("content", e.target.value)}
                maxLength={8000}
              />
              {error("content")}
            </label>

            <label className="field">
              Article Content (English)
              <textarea
                name="content_en"
                rows={8}
                value={values.content_en}
                onChange={(e) => update("content_en", e.target.value)}
                maxLength={8000}
              />
            </label>
          </section>
        </div>

        <div className="editor-side">
          <section className="editor-section publish-panel">
            <h2>Publikasi artikel</h2>
            <label className="field">
              Status artikel
              <select
                name="status"
                value={values.status}
                onChange={(e) => update("status", e.target.value as NewsArticle["status"])}
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {statusLabels[s]}
                  </option>
                ))}
              </select>
            </label>
            {state.error && (
              <p className="form-error" role="alert">
                {state.error}
              </p>
            )}
            <button className="button button-primary" type="submit" disabled={pending || uploading}>
              {pending ? <LoaderCircle size={17} className="spin" /> : values.status === "published" ? <Check size={17} /> : <Save size={17} />}
              {pending ? "Menyimpan…" : values.status === "published" ? "Simpan & tayangkan" : "Simpan draft"}
            </button>
            <Link className="button button-plain" href="/admin/news">
              Batal
            </Link>
          </section>
        </div>
      </form>
    </>
  );
}
