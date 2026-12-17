import { notFound } from "next/navigation";
import { getNews } from "@/lib/repository";
import { NewsEditor } from "@/components/news-editor";

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = id === "baru" ? undefined : (await getNews(true)).find((a) => a.id === id);
  if (id !== "baru" && !article) notFound();
  return <NewsEditor article={article} />;
}
