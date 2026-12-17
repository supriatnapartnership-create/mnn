import Link from "next/link";
import { Plus } from "lucide-react";
import { getNews } from "@/lib/repository";
import { AdminNews } from "@/components/admin-news";

export default async function AdminNewsPage() {
  const articles = await getNews(true);

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p>Publikasi MNN</p>
          <h1>Berita &amp; Wawasan.</h1>
          <span>Kelola artikel aktivitas perusahaan, kisah mitra UMKM, dan wawasan bisnis.</span>
        </div>
        <Link className="button button-primary" href="/admin/news/baru">
          <Plus size={18} />
          Tulis artikel
        </Link>
      </div>

      <AdminNews articles={articles} />
    </>
  );
}
