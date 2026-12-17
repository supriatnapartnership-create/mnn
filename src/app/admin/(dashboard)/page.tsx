import { FilePenLine, Newspaper, Package, Store } from "lucide-react";
import { getNews, getProducts } from "@/lib/repository";

export default async function OverviewPage() {
  const [products, articles] = await Promise.all([getProducts(true), getNews(true)]);
  const counts = [
    { label: "Total produk", value: products.length, icon: Package, tone: "navy" },
    { label: "Produk tayang", value: products.filter((p) => p.status === "published").length, icon: Store, tone: "green" },
    { label: "Draft produk", value: products.filter((p) => p.status === "draft").length, icon: FilePenLine, tone: "gold" },
    { label: "Berita & wawasan", value: articles.length, icon: Newspaper, tone: "gray" },
  ];

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p>Ruang pengelola MNN</p>
          <h1>Overview katalog &amp; konten.</h1>
          <span>Ringkasan produk mitra UMKM dan publikasi Berita &amp; Wawasan PT Mitra Niaga Nusantara.</span>
        </div>
      </div>

      <div className="admin-stats">
        {counts.map(({ label, value, icon: Icon, tone }) => (
          <div className="stat-item" key={label}>
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
            <span className={`stat-icon tone-${tone}`}>
              <Icon size={22} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
