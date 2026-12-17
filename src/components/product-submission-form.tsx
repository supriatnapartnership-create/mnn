"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, ImagePlus, LoaderCircle, Send, X } from "lucide-react";
import { buyerNeeds, categories, MNN_WHATSAPP, type Product } from "@/lib/product";
import { buyerNeedLabels, categoryLabels } from "@/lib/i18n";
import { maxSubmissionPhotoBytes } from "@/lib/submission";
import { useLang } from "./language-provider";
import { ProductCard } from "./product-card";
import styles from "./product-submission.module.css";

const initial: Product = { id: "", slug: "preview", title: "", title_en: "", brand: "", category: "F&B", buyer_needs: [], price: 0, show_price: true, show_producer: false, description: "", description_en: "", packaging: "", dimensions: "", moq: "", whatsapp: MNN_WHATSAPP, location: "", images: [], status: "draft", created_at: "" };
type Photo = { file: File; url: string };

export function ProductSubmissionForm() {
  const { lang } = useLang();
  const tr = (id: string, en: string) => lang === "en" ? en : id;
  const [product, setProduct] = useState<Product>(initial);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const urls = useRef<string[]>([]);
  const errorRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLElement>(null);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  const update = <K extends keyof Product>(key: K, value: Product[K]) => setProduct((old) => ({ ...old, [key]: value }));
  const fieldError = (name: string) => errors[name] ? <span className="field-error" id={`error-${name}`}>{errors[name][0]}</span> : null;
  const invalid = (name: string) => ({ "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `error-${name}` : undefined });

  function addPhotos(files: FileList | null) {
    if (!files) return;
    if (photos.length + files.length > 4 || [...files].some((file) => !/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > maxSubmissionPhotoBytes)) {
      setErrors((old) => ({ ...old, images: [tr("Maksimal 4 foto JPG, PNG, atau WebP, masing-masing 2 MB.", "Choose up to 4 JPG, PNG, or WebP photos, up to 2 MB each.")] }));
      return;
    }
    const added = [...files].map((file) => { const url = URL.createObjectURL(file); urls.current.push(url); return { file, url }; });
    setPhotos((old) => [...old, ...added]);
    setErrors((old) => ({ ...old, images: [] }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    Object.entries(product).forEach(([key, value]) => {
      if (["id", "slug", "images", "buyer_needs", "created_at", "status"].includes(key)) return;
      form.set(key, String(value));
    });
    product.buyer_needs.forEach((need) => form.append("buyer_needs", need));
    photos.forEach((photo) => form.append("photos", photo.file));
    form.set("consent", form.get("consent") === "on" ? "true" : "false");
    setPending(true); setError(""); setErrors({});
    try {
      const response = await fetch("/api/product-submissions", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) {
        setErrors(result.fields || {});
        throw new Error(result.error || tr("Pengajuan belum berhasil dikirim.", "Your submission could not be sent."));
      }
      setReference(result.reference);
      requestAnimationFrame(() => { successRef.current?.scrollIntoView({ block: "start" }); successRef.current?.focus({ preventScroll: true }); });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : tr("Periksa koneksi dan coba lagi.", "Check your connection and try again."));
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally { setPending(false); }
  }

  function reset() {
    urls.current.forEach((url) => URL.revokeObjectURL(url)); urls.current = [];
    setPhotos([]); setProduct(initial); setErrors({}); setError(""); setReference("");
  }

  return (
    <main id="main" className={styles.page}>
      <section className={`container ${styles.intro}`}>
        <div><p className={styles.eyebrow}>{tr("Untuk produsen UMKM", "For Indonesian makers")}</p><h1>{tr("Daftarkan produk Anda.", "Introduce your product.")}</h1><p>{tr("Ceritakan produk dan usaha Anda. Tim MNN akan meninjau pengajuan sebelum produk disiapkan untuk katalog.", "Tell us about your product and business. MNN reviews every submission before preparing it for the catalog.")}</p></div>
        <ol className={styles.steps}><li>{tr("Lengkapi detail & foto", "Add details & photos")}</li><li>{tr("Tim MNN meninjau", "MNN reviews your submission")}</li><li>{tr("Disetujui, diedit, diterbitkan", "Approved, edited, then published")}</li></ol>
      </section>
      {reference ? (
        <section ref={successRef} tabIndex={-1} className={`container ${styles.success}`} role="status">
          <CheckCircle2 size={38} /><h2>{tr("Produk Anda sudah diajukan.", "Your product has been submitted.")}</h2><p>{tr("Simpan nomor pengajuan ini. Tim MNN akan menghubungi kontak usaha Anda jika diperlukan. Produk belum tampil di katalog publik.", "Keep this reference. MNN may contact your business for additional details. Your product is not yet listed in the public catalog.")}</p><strong>{reference}</strong>
          <div className={styles.successActions}><button type="button" className="button button-primary" onClick={reset}>{tr("Daftarkan produk lain", "Submit another product")}</button><Link href="/products" className="button button-outline">{tr("Lihat katalog", "Explore the catalog")}</Link></div>
        </section>
      ) : (
        <div className={`container ${styles.layout}`}>
          <form ref={formRef} onSubmit={submit} className={styles.form}>
            <fieldset disabled={pending} className={styles.fieldset}>
              <section className={styles.formSection}><h2>{tr("Tentang usaha Anda", "Your business")}</h2><p>{tr("Kontak ini digunakan tim MNN untuk menindaklanjuti pengajuan.", "MNN uses these details to follow up on your submission.")}</p>
                <div className={styles.row}>
                  <label className="field">{tr("Nama penanggung jawab", "Contact name")} *<input name="contact_name" autoComplete="name" required minLength={2} maxLength={100} {...invalid("contact_name")} />{fieldError("contact_name")}</label>
                  <label className="field">{tr("Nama usaha / brand", "Business / brand name")} *<input name="brand" autoComplete="organization" required minLength={2} maxLength={100} value={product.brand} onChange={(e) => update("brand", e.target.value)} {...invalid("brand")} />{fieldError("brand")}</label>
                  <label className="field">WhatsApp *<input name="contact_phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="08xxxxxxxxxx" {...invalid("contact_phone")} />{fieldError("contact_phone")}</label>
                  <label className="field">Email {tr("(opsional)", "(optional)")}<input name="contact_email" type="email" autoComplete="email" maxLength={254} {...invalid("contact_email")} />{fieldError("contact_email")}</label>
                </div>
                <label className="field">{tr("Asal daerah usaha", "Business location")}<input name="location" maxLength={120} value={product.location} onChange={(e) => update("location", e.target.value)} placeholder={tr("Kota / kabupaten, provinsi", "City, province")} {...invalid("location")} />{fieldError("location")}</label>
              </section>
              <section className={styles.formSection}><h2>{tr("Detail produk", "Product details")}</h2>
                <label className="field">{tr("Nama produk", "Product name")} *<input name="title" required minLength={3} maxLength={80} value={product.title} onChange={(e) => update("title", e.target.value)} {...invalid("title")} />{fieldError("title")}</label>
                <label className="field">{tr("Kategori", "Category")} *<select name="category" value={product.category} onChange={(e) => update("category", e.target.value as Product["category"])}>{categories.map((category) => <option key={category} value={category}>{categoryLabels[category][lang]}</option>)}</select></label>
                <label className="field">{tr("Deskripsi produk", "Product description")} *<textarea name="description" required minLength={10} maxLength={1500} rows={5} value={product.description} onChange={(e) => update("description", e.target.value)} placeholder={tr("Bahan, keunggulan, pilihan varian, dan kapasitas produksi.", "Materials, qualities, available variants, and production capacity.")} {...invalid("description")} />{fieldError("description")}<small>{product.description.length}/1.500</small></label>
                <div className={styles.row}><label className="field">{tr("Harga referensi (Rp)", "Reference price (IDR)")}<input name="price" type="number" min={0} max={999999999} value={product.price || ""} onChange={(e) => update("price", Number(e.target.value) || 0)} {...invalid("price")} />{fieldError("price")}</label><label className="field">{tr("Minimum pemesanan", "Minimum order")}<input name="moq" maxLength={120} value={product.moq} onChange={(e) => update("moq", e.target.value)} placeholder="25 pcs / 2 karton" /></label><label className="field">{tr("Kemasan", "Packaging")}<input name="packaging" maxLength={160} value={product.packaging} onChange={(e) => update("packaging", e.target.value)} /></label><label className="field">{tr("Ukuran / dimensi", "Size / dimensions")}<input name="dimensions" maxLength={160} value={product.dimensions} onChange={(e) => update("dimensions", e.target.value)} /></label></div>
                <div className={styles.needs}><span>{tr("Cocok untuk kebutuhan", "Suitable for")}</span><div>{buyerNeeds.map((need) => <label key={need}><input type="checkbox" checked={product.buyer_needs.includes(need)} onChange={(e) => update("buyer_needs", e.target.checked ? [...product.buyer_needs, need] : product.buyer_needs.filter((item) => item !== need))} />{buyerNeedLabels[need][lang]}</label>)}</div></div>
              </section>
              <section className={styles.formSection}><h2>{tr("Foto produk", "Product photos")}</h2><p>{tr("1–4 foto JPG, PNG, atau WebP. Maksimal 2 MB per foto. Foto pertama menjadi sampul kartu.", "1–4 JPG, PNG, or WebP photos, up to 2 MB each. The first photo becomes your card cover.")}</p>
                <div className={styles.photos}>{photos.map((photo, index) => <div key={photo.url}><img src={photo.url} alt={`${tr("Foto produk", "Product photo")} ${index + 1}`} /><button type="button" aria-label={`${tr("Hapus foto", "Remove photo")} ${index + 1}`} onClick={() => { URL.revokeObjectURL(photo.url); setPhotos((old) => old.filter((item) => item.url !== photo.url)); }}><X size={15} /></button>{index === 0 && <span>{tr("Sampul", "Cover")}</span>}</div>)}</div>
                {photos.length < 4 && <label className={styles.upload}><ImagePlus size={23} /><span>{tr("Pilih foto produk", "Choose product photos")}</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} aria-label={tr("Pilih foto produk", "Choose product photos")} /></label>}{fieldError("images")}
              </section>
              <section className={styles.formSection}><h2>{tr("Persetujuan & pengiriman", "Consent & submission")}</h2>
                <label className={styles.checkbox}><input type="checkbox" checked={product.show_price} onChange={(e) => update("show_price", e.target.checked)} /><span>{tr("Harga referensi boleh ditampilkan pada katalog.", "The reference price may be displayed in the catalog.")}</span></label>
                <label className={styles.checkbox}><input type="checkbox" checked={product.show_producer} onChange={(e) => update("show_producer", e.target.checked)} /><span>{tr("Nama usaha dan asal daerah boleh ditampilkan pada katalog.", "The business name and location may be displayed in the catalog.")}</span></label>
                <label className={styles.checkbox}><input name="consent" type="checkbox" required /><span>{tr("Saya menyatakan data dan foto ini benar serta berhak mengirimkannya untuk ditinjau tim MNN.", "I confirm these details and photos are accurate and I have the right to submit them for MNN's review.")} *</span></label>{fieldError("consent")}
                <label className={styles.honeypot} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
                {error && <div ref={errorRef} tabIndex={-1} className="form-error" role="alert">{error}</div>}
                <button type="submit" disabled={pending} className={`button button-primary ${styles.submit}`}>{pending ? <LoaderCircle size={18} className="spin" /> : <Send size={17} />}{pending ? tr("Mengirim pengajuan…", "Sending…") : tr("Kirim untuk direview", "Submit for review")}</button>
                <p className={styles.note}>{tr("Pengajuan tidak otomatis diterbitkan. Publikasi dilakukan admin setelah review dan penyuntingan.", "Submissions are not published automatically. An admin reviews and edits every approved product before publishing.")}</p>
              </section>
            </fieldset>
          </form>
          <aside className={styles.preview}><div className={styles.previewHeading}><span>{tr("Pratinjau kartu katalog", "Catalog card preview")}</span><span className={styles.live}>{tr("Mengikuti isian Anda", "Updates as you type")}</span></div><ProductCard preview product={{ ...product, title: product.title || tr("Nama produk Anda", "Your product name"), brand: product.brand || tr("Nama usaha Anda", "Your business name"), images: photos.map((photo) => photo.url) }} /><p>{tr("Pratinjau ini membantu Anda melihat hasil isian. Tim MNN dapat menyunting informasi sebelum tayang.", "This preview reflects your inputs. MNN may edit product details before publishing.")}</p><Link href="/partnership">{tr("Tentang kemitraan MNN", "About partnering with MNN")}<ArrowUpRight size={15} /></Link></aside>
        </div>
      )}
    </main>
  );
}
