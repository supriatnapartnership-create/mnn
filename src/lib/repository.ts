import "server-only";
import { localMode, supabaseConfigured } from "./config";
import { supabase } from "./supabase";
import { requireAdmin } from "./auth";
import type { Product } from "./product";
import type { NewsArticle } from "./news";

export async function getProducts(includeDrafts = false): Promise<Product[]> {
  if (includeDrafts) await requireAdmin();
  if (localMode) return (await import("./local")).readLocal(includeDrafts);
  if (!supabaseConfigured) throw new Error("Supabase belum dikonfigurasi.");
  const client = await supabase();
  let query = client.from("mnn_products").select("*").order("created_at", { ascending: false });
  if (!includeDrafts) query = query.eq("status", "published");
  const { data, error } = await query;
  if (error) throw new Error("Katalog belum dapat dimuat.");
  return data as Product[];
}

export async function saveProduct(product: Product) {
  await requireAdmin();
  if (localMode) return (await import("./local")).writeLocal(product);
  const { error } = await (await supabase()).from("mnn_products").upsert(product);
  if (error) throw new Error("Produk gagal disimpan. Silakan coba lagi.");
}

export async function getNews(includeDrafts = false): Promise<NewsArticle[]> {
  if (includeDrafts) await requireAdmin();
  if (localMode) return (await import("./local")).readLocalNews(includeDrafts);
  if (!supabaseConfigured) throw new Error("Supabase belum dikonfigurasi.");
  const client = await supabase();
  let query = client.from("mnn_news").select("*").order("published_at", { ascending: false });
  if (!includeDrafts) query = query.eq("status", "published");
  const { data, error } = await query;
  if (error) throw new Error("Berita belum dapat dimuat.");
  return data as NewsArticle[];
}

export async function saveNews(article: NewsArticle) {
  await requireAdmin();
  if (localMode) return (await import("./local")).writeLocalNews(article);
  const { error } = await (await supabase()).from("mnn_news").upsert(article);
  if (error) throw new Error("Artikel gagal disimpan. Silakan coba lagi.");
}
