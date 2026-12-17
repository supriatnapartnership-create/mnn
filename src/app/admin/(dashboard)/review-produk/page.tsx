import Link from "next/link";
import { getSubmissions } from "@/lib/submission-repository";
import { submissionStatuses, submissionStatusLabels } from "@/lib/submission";
import styles from "@/components/submission-review.module.css";

export default async function ReviewProductsPage({ searchParams }: { searchParams: Promise<{ status?: string; notice?: string }> }) {
  const [submissions, params] = await Promise.all([getSubmissions(), searchParams]);
  const status = submissionStatuses.find((value) => value === params.status) || "pending";
  const visible = submissions.filter((item) => item.status === status);
  return <>
    <div className="admin-page-heading"><div><p>Pengajuan dari UMKM</p><h1>Review produk.</h1><span>Tinjau data dan foto. Produk yang disetujui masuk ke Daftar Produk sebagai draft.</span></div></div>
    {params.notice === "rejected" && <p className={styles.notice} role="status">Keputusan penolakan sudah disimpan beserta catatan review.</p>}
    <nav className={styles.filters} aria-label="Status review produk">{submissionStatuses.map((item) => <Link key={item} href={`/admin/review-produk?status=${item}`} aria-current={item === status ? "page" : undefined}>{submissionStatusLabels[item]}<span>{submissions.filter((entry) => entry.status === item).length}</span></Link>)}</nav>
    <div className={styles.queue}>{visible.length ? visible.map((item) => <Link className={styles.queueItem} key={item.id} href={`/admin/review-produk/${item.id}`}>
      <img src={item.product_data.images[0]} alt="" width={70} height={75} /><div><h2>{item.product_data.title}</h2><p>{item.product_data.brand} · {item.product_data.category}</p><time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString("id-ID")}</time></div><span>Lihat pengajuan</span>
    </Link>) : <p className={styles.empty}>{status === "pending" ? "Belum ada pengajuan yang menunggu review." : "Belum ada pengajuan dengan status ini."}</p>}</div>
  </>;
}
