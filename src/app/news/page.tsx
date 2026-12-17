import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { NewsView } from "@/components/news-view";
import { getNews } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Berita & Wawasan / News & Insights",
  description: "Aktivitas perusahaan, cerita mitra UMKM Nusantara, serta wawasan pasar dan distribusi dari PT Mitra Niaga Nusantara.",
};

export default async function NewsPage() {
  const articles = await getNews();
  return (
    <>
      <Header />
      <NewsView articles={articles} />
      <Footer />
    </>
  );
}
