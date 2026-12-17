"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Check, LoaderCircle, X } from "lucide-react";
import { reviewSubmissionAction } from "@/app/admin/review-actions";
import { submissionStatusLabels, type ProductSubmission } from "@/lib/submission";
import { rupiah } from "@/lib/product";
import { ProductCard } from "./product-card";
import styles from "./submission-review.module.css";

export function SubmissionReview({ submission }: { submission: ProductSubmission }) {
  const [state, action, pending] = useActionState(reviewSubmissionAction, {});
  const product = submission.product_data;
  return <>
    <Link className="back-link" href="/admin/review-produk">Kembali ke review produk</Link>
    <div className="admin-page-heading"><div><p>Pengajuan UMKM · MNN-{submission.id.slice(0,8).toUpperCase()}</p><h1>{product.title}</h1><span>Dikirim {new Date(submission.created_at).toLocaleString("id-ID")} · {submissionStatusLabels[submission.status]}</span></div></div>
    <div className={styles.layout}>
      <div>
        <section className={styles.panel}><h2>Detail produk yang diajukan</h2><dl className={styles.details}>
          {[["Nama usaha", product.brand], ["Kategori", product.category], ["Daerah", product.location], ["Harga referensi", product.price ? rupiah(product.price) : "Sesuai penawaran"], ["Minimum order", product.moq], ["Kemasan", product.packaging], ["Ukuran", product.dimensions], ["Kebutuhan pembeli", product.buyer_needs.join(", ")], ["Izin tampilkan harga", product.show_price ? "Ya" : "Tidak"], ["Izin tampilkan produsen", product.show_producer ? "Ya" : "Tidak"]].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || "Belum diisi"}</dd></div>)}
        </dl><h3>Deskripsi</h3><p className={styles.description}>{product.description}</p></section>
        <section className={styles.panel}><h2>Kontak pengaju</h2><dl className={styles.details}><div><dt>Penanggung jawab</dt><dd>{submission.contact_name}</dd></div><div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${submission.contact_phone}`} target="_blank" rel="noopener noreferrer">+{submission.contact_phone}</a></dd></div><div><dt>Email</dt><dd>{submission.contact_email ? <a href={`mailto:${submission.contact_email}`}>{submission.contact_email}</a> : "Tidak diisi"}</dd></div></dl><p className={styles.hint}>Kontak pengajuan hanya untuk admin. Transaksi katalog tetap melalui tim komersial MNN.</p></section>
        <section className={styles.panel}><h2>Foto produk</h2><div className={styles.photos}>{product.images.map((image,index) => <a key={image} href={image} target="_blank" rel="noopener noreferrer"><img src={image} alt={`${product.title}, foto ${index+1}`} /></a>)}</div></section>
      </div>
      <aside className={styles.side}>
        <section className={styles.panel}><h2>Pratinjau kartu</h2><ProductCard preview product={{ ...product, id: submission.id, slug: "review", created_at: submission.created_at }} /></section>
        <section className={styles.panel}><h2>Keputusan review</h2>
          {submission.status === "pending" ? <form action={action} className={styles.reviewForm}>
            <input type="hidden" name="id" value={submission.id} />
            <label className="field">Catatan review<textarea name="review_note" maxLength={600} rows={4} placeholder="Wajib minimal 10 karakter jika ditolak." disabled={pending} /></label>
            <p className={styles.hint}>Persetujuan membuat draft di Daftar Produk. Admin dapat menyunting dan menerbitkannya setelah itu.</p>
            {state.error && <p className="form-error" role="alert">{state.error}</p>}
            <button name="decision" value="approved" className="button button-primary" disabled={pending}>{pending ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />}Setujui & buat draft</button>
            <button name="decision" value="rejected" className="button button-outline" disabled={pending}><X size={17} />Tolak pengajuan</button>
          </form> : <><strong>{submissionStatusLabels[submission.status]}</strong><p className={styles.description}>{submission.review_note || "Pengajuan telah disetujui sebagai draft."}</p>{submission.product_id && <Link className="button button-primary" href={`/admin/produk/${submission.product_id}`}>Edit produk draft</Link>}</>}
        </section>
      </aside>
    </div>
  </>;
}
