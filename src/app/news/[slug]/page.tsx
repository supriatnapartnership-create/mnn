import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { NewsDetailView } from "@/components/news-detail-view";
import { getNews } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = (await getNews()).find((a) => a.slug === slug);
  return {
    title: article?.title || "Artikel tidak ditemukan",
    description: article?.excerpt || undefined,
  };
}

export default async function NewsArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const articles = await getNews();
  const article = articles.find((a) => a.slug === slug);
  if (!article) notFound();
  const related = articles.filter((a) => a.id !== article.id).slice(0, 3);

  return (
    <>
      <Header />
      <NewsDetailView article={article} related={related} />
      <Footer />
    </>
  );
}
