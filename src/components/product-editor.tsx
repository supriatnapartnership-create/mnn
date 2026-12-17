"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Check, Eye, ImagePlus, ListEnd, ListStart, LoaderCircle, Package, Save, Trash2 } from "lucide-react";
import { saveProductAction } from "@/app/admin/actions";
import {
  buyerNeeds,
  categories,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  MNN_WHATSAPP,
  statuses,
  type Product,
} from "@/lib/product";
import { ProductCard } from "./product-card";

const initial: Product = {
  id: "",
  slug: "preview",
  title: "",
  title_en: "",
  brand: "",
  category: "F&B",
  buyer_needs: [],
  price: 0,
  show_price: true,
  show_producer: false,
  description: "",
  description_en: "",
  packaging: "",
  dimensions: "",
  moq: "",
  whatsapp: MNN_WHATSAPP,
  location: "Indonesia",
  images: [],
  status: "draft",
  created_at: "",
};

const statusLabels = { draft: "Draft", published: "Tayang", archived: "Arsip" };

export function ProductEditor({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(saveProductAction, {});
  const [values, setValues] = useState<Product>(product || initial);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const fields = state.fields || {};
  const update = <K extends keyof Product>(key: K, value: Product[K]) => setValues((old) => ({ ...old, [key]: value }));
  const error = (field: string) => fields[field] && <span className="field-error">{fields[field][0]}</span>;

  function toggleNeed(need: string) {
    const exists = values.buyer_needs.includes(need);
    update(
      "buyer_needs",
      exists ? values.buyer_needs.filter((n) => n !== need) : [...values.buyer_needs, need],
    );
  }

  async function upload(files: FileList | File[]) {
    if (uploading) return;
    setUploadError("");
    if (values.images.length + files.length > 4) {
      setUploadError("Maksimal 4 foto untuk satu produk.");
      return;
    }
    setUploading(true);
    const added: string[] = [];
    try {
      for (const file of Array.from(files)) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
          throw new Error("Gunakan foto JPG, PNG, atau WebP maksimal 2 MB per foto.");
        }
        const form = new FormData();
        form.set("file", file);
        const response = await fetch("/api/upload", { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unggah foto gagal.");
        added.push(result.url);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Unggah foto gagal. Silakan coba lagi.");
    } finally {
      if (added.length) setValues((old) => ({ ...old, images: [...old.images, ...added] }));
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function move(index: number, direction: number) {
    const images = [...values.images];
    [images[index], images[index + direction]] = [images[index + direction], images[index]];
    update("images", images);
  }

  return (
    <>
      <Link href="/admin/produk" className="back-link">
        <Package size={16} />
        Kembali ke daftar produk
      </Link>
      <div className="admin-page-heading editor-heading">
        <div>
          <h1>{product ? "Edit produk" : "Tambah produk baru."}</h1>
          <span>Lengkapi data dwibahasa (ID &amp; EN), visibilitas harga, dan spesifikasi B2B.</span>
        </div>
      </div>

      <form action={action} className="editor-layout">
        <input type="hidden" name="id" value={values.id} />
        <input type="hidden" name="images" value={JSON.stringify(values.images)} />
        <input type="hidden" name="buyer_needs" value={JSON.stringify(values.buyer_needs)} />
        <input type="hidden" name="price" value={values.price} />
        <input type="hidden" name="show_price" value={String(values.show_price)} />
        <input type="hidden" name="show_producer" value={String(values.show_producer)} />
        <input type="hidden" name="whatsapp" value={values.whatsapp || MNN_WHATSAPP} />

        <div className="editor-main">
          <section className="editor-section">
            <div className="editor-section-heading">
              <div className="editor-section-title">
                <span className="editor-step-badge">01</span>
                <h2>Foto produk</h2>
              </div>
              <span>{values.images.length} / 4 foto</span>
            </div>
            <p>Foto pertama tampil sebagai sampul katalog. Gunakan tombol urut untuk mengubah posisi foto.</p>
            <input
              className="sr-only"
              type="file"
              ref={fileInput}
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => {
                if (event.target.files) void upload(event.target.files);
              }}
              tabIndex={-1}
            />
            <div className="editor-photos">
              {values.images.map((image, index) => (
                <div className="editor-photo" key={`${image}-${index}`}>
                  <div className="editor-photo-thumb">
                    <img src={image} alt={`Foto produk ${index + 1}`} width="200" height="200" />
                    {!index && <span className="cover-badge">Sampul</span>}
                  </div>
                  <div className="photo-actions">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Pindahkan foto ${index + 1} ke depan`}
                      disabled={!index || uploading || pending}
                      onClick={() => move(index, -1)}
                    >
                      <ListStart size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Pindahkan foto ${index + 1} ke belakang`}
                      disabled={index === values.images.length - 1 || uploading || pending}
                      onClick={() => move(index, 1)}
                    >
                      <ListEnd size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-button photo-delete"
                      aria-label={`Hapus foto ${index + 1}`}
                      disabled={uploading || pending}
                      onClick={() => update("images", values.images.filter((_, i) => i !== index))}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
              {values.images.length < 4 && (
                <button
                  className="upload-zone"
                  type="button"
                  disabled={uploading || pending}
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!pending) void upload(e.dataTransfer.files);
                  }}
                >
                  {uploading ? <LoaderCircle size={24} className="spin" /> : <ImagePlus size={24} />}
                  <strong>{uploading ? "Mengunggah…" : "Tambah foto"}</strong>
                  <span>JPG, PNG, WebP · Maks. 2 MB</span>
                </button>
              )}
            </div>
            {error("images")}
            {uploadError && (
              <p className="form-error" role="alert">
                {uploadError}
              </p>
            )}
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <div className="editor-section-title">
                <span className="editor-step-badge">02</span>
                <h2>Informasi produk (ID &amp; EN)</h2>
              </div>
            </div>

            <div className="form-row">
              <label className="field">
                <span className="field-head">
                  <span>
                    Nama produk (Bahasa Indonesia) <span className="required">*</span>
                  </span>
                  <span className="field-counter">
                    {values.title.length} / {MAX_TITLE_LENGTH}
                  </span>
                </span>
                <input
                  name="title"
                  value={values.title}
                  onChange={(e) => update("title", e.target.value)}
                  placeholder="Contoh: Stik Keju Renyah Kemasan Bisnis"
                  minLength={3}
                  maxLength={MAX_TITLE_LENGTH}
                  required
                />
                {error("title")}
              </label>

              <label className="field">
                <span className="field-head">
                  <span>Product name (English)</span>
                  <span className="field-counter">
                    {values.title_en.length} / {MAX_TITLE_LENGTH}
                  </span>
                </span>
                <input
                  name="title_en"
                  value={values.title_en}
                  onChange={(e) => update("title_en", e.target.value)}
                  placeholder="Example: Artisan Crispy Cheese Sticks"
                  maxLength={MAX_TITLE_LENGTH}
                />
                {error("title_en")}
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                Kategori <span className="required">*</span>
                <select
                  name="category"
                  value={values.category}
                  onChange={(e) => update("category", e.target.value as Product["category"])}
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
                {error("category")}
              </label>

              <label className="field">
                Mitra Produsen / UMKM <span className="required">*</span>
                <input
                  name="brand"
                  value={values.brand}
                  onChange={(e) => update("brand", e.target.value)}
                  placeholder="Nama produsen / mitra UMKM"
                  minLength={2}
                  maxLength={100}
                  required
                />
                {error("brand")}
              </label>
            </div>

            <label className="field">
              Kebutuhan Pembeli / Segmen Produk
              <div className="need-chips">
                {buyerNeeds.map((need) => (
                  <button
                    type="button"
                    key={need}
                    className={`need-chip-btn ${values.buyer_needs.includes(need) ? "active" : ""}`}
                    onClick={() => toggleNeed(need)}
                  >
                    {need}
                  </button>
                ))}
              </div>
            </label>

            <label className="field">
              <span className="field-head">
                <span>Deskripsi produk (Bahasa Indonesia)</span>
                <span className="field-counter">
                  {values.description.length} / {MAX_DESCRIPTION_LENGTH}
                </span>
              </span>
              <textarea
                name="description"
                value={values.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Jelaskan bahan baku, keunggulan kualitas, dan peruntukan bisnisnya…"
                rows={5}
                maxLength={MAX_DESCRIPTION_LENGTH}
              />
              {error("description")}
            </label>

            <label className="field">
              <span className="field-head">
                <span>Product description (English)</span>
                <span className="field-counter">
                  {values.description_en.length} / {MAX_DESCRIPTION_LENGTH}
                </span>
              </span>
              <textarea
                name="description_en"
                value={values.description_en}
                onChange={(e) => update("description_en", e.target.value)}
                placeholder="Describe materials, craftsmanship, and commercial suitability…"
                rows={5}
                maxLength={MAX_DESCRIPTION_LENGTH}
              />
              {error("description_en")}
            </label>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <div className="editor-section-title">
                <span className="editor-step-badge">03</span>
                <h2>Harga, Spesifikasi B2B &amp; Visibilitas Produsen</h2>
              </div>
            </div>

            <label className="toggle-row">
              <div>
                <strong>Tampilkan harga di katalog publik (Show Price)</strong>
                <span>Jika dimatikan, katalog akan menampilkan “Harga sesuai penawaran / Price on request”.</span>
              </div>
              <span className={`toggle-switch ${values.show_price ? "is-on" : ""}`}>
                <input
                  type="checkbox"
                  role="switch"
                  aria-label="Tampilkan harga di katalog publik"
                  checked={values.show_price}
                  onChange={(e) => update("show_price", e.target.checked)}
                />
                <span className="toggle-knob" aria-hidden="true" />
              </span>
            </label>

            {values.show_price && (
              <label className="field">
                Harga Referensi (Opsional)
                <span className="price-input">
                  <span>Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={values.price ? new Intl.NumberFormat("id-ID").format(values.price) : ""}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
                      update("price", digits ? Number(digits) : 0);
                    }}
                  />
                </span>
                {error("price")}
              </label>
            )}

            <label className="toggle-row">
              <div>
                <strong>Tampilkan informasi produsen &amp; asal (Persetujuan Mitra)</strong>
                <span>Aktifkan hanya jika mitra UMKM menyetujui nama brand &amp; daerah asalnya ditampilkan.</span>
              </div>
              <span className={`toggle-switch ${values.show_producer ? "is-on" : ""}`}>
                <input
                  type="checkbox"
                  role="switch"
                  aria-label="Tampilkan informasi produsen dan asal"
                  checked={values.show_producer}
                  onChange={(e) => update("show_producer", e.target.checked)}
                />
                <span className="toggle-knob" aria-hidden="true" />
              </span>
            </label>

            <div className="form-row">
              <label className="field">
                Asal Daerah / Lokasi Produsen
                <input
                  name="location"
                  value={values.location}
                  onChange={(e) => update("location", e.target.value)}
                  placeholder="Contoh: Kota Bandung, Jawa Barat"
                  maxLength={120}
                />
              </label>
              <label className="field">
                Minimum Order (MOQ)
                <input
                  name="moq"
                  value={values.moq}
                  onChange={(e) => update("moq", e.target.value)}
                  placeholder="Contoh: 25 pcs / 2 karton"
                  maxLength={120}
                />
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                Informasi Kemasan
                <input
                  name="packaging"
                  value={values.packaging}
                  onChange={(e) => update("packaging", e.target.value)}
                  placeholder="Contoh: Hardbox eksklusif / Pouch 150 g"
                  maxLength={160}
                />
              </label>
              <label className="field">
                Ukuran / Dimensi
                <input
                  name="dimensions"
                  value={values.dimensions}
                  onChange={(e) => update("dimensions", e.target.value)}
                  placeholder="Contoh: 115 x 115 cm / S sampai XL"
                  maxLength={160}
                />
              </label>
            </div>
          </section>
        </div>

        <div className="editor-side">
          <section className="editor-section publish-panel">
            <h2>Simpan &amp; tampilkan</h2>
            <label className="field">
              Status produk
              <select
                name="status"
                value={values.status}
                onChange={(e) => update("status", e.target.value as Product["status"])}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
            <p>
              {values.status === "published"
                ? "Produk tampil di katalog publik dengan CTA Request Quotation via WhatsApp MNN (0851-1136-3051)."
                : values.status === "draft"
                  ? "Draft hanya terlihat oleh admin. Lengkapi datanya sebelum diterbitkan."
                  : "Produk disimpan, tetapi tidak tampil di katalog."}
            </p>
            {state.error && (
              <p className="form-error" role="alert">
                {state.error}
              </p>
            )}
            <button className="button button-primary" type="submit" disabled={pending || uploading}>
              {pending ? <LoaderCircle size={17} className="spin" /> : values.status === "published" ? <Check size={17} /> : <Save size={17} />}
              {pending ? "Menyimpan…" : values.status === "published" ? "Simpan & tayangkan" : "Simpan produk"}
            </button>
            <Link className="button button-plain" href="/admin/produk">
              Batal
            </Link>
          </section>

          <section className="editor-preview">
            <div>
              <Eye size={16} />
              <h2>Preview kartu katalog</h2>
            </div>
            <ProductCard
              preview
              product={{
                ...values,
                title: values.title || "Nama produk pilihanmu",
                brand: values.brand || "Nama mitra UMKM",
              }}
            />
            <p>Preview berubah langsung mengikuti toggle Show Price &amp; Show Producer.</p>
          </section>
        </div>
      </form>
    </>
  );
}
