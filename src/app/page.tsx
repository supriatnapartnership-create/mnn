import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { HomeView } from "@/components/home-view";
import { getNews, getProducts } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, news] = await Promise.all([getProducts(), getNews()]);
  return (
    <>
      <Header />
      <HomeView featuredProducts={products} latestNews={news.slice(0, 3)} />
      <Footer />
    </>
  );
}
