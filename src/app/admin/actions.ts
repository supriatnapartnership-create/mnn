"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { endSession, isAdmin, localLogin, requireAdmin } from "@/lib/auth";
import { localMode, supabaseConfigured } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { getNews, getProducts, saveNews, saveProduct } from "@/lib/repository";
import { MNN_WHATSAPP, normalizePhone, productSchema, safeImagePath, statuses, type Product } from "@/lib/product";
import { newsSchema, type NewsArticle } from "@/lib/news";

export type FormState = { error?: string; fields?: Record<string, string[]> };
const attempts = new Map<string, { count: number; until: number }>();

export async function loginAction(_previous: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") || "").trim().toLowerCase().slice(0, 254);
  const password = String(form.get("password") || "");
  if (!z.email().safeParse(email).success || !password || password.length > 200) {
    return { error: "Periksa kembali email dan kata sandi." };
  }
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  if (attempts.size >= 1000 && !attempts.has(email)) {
    return { error: "Terlalu banyak percobaan. Coba lagi dalam satu menit." };
  }
  const attempt = attempts.get(email) || { count: 0, until: now + 60000 };
  if (attempt.count >= 5) return { error: "Terlalu banyak percobaan. Coba lagi dalam satu menit." };
  attempt.count++;
  attempts.set(email, attempt);
  if (localMode) {
    if (!(await localLogin(email, password))) return { error: "Email atau kata sandi tidak cocok." };
  } else {
    if (!supabaseConfigured) return { error: "Layanan login belum dikonfigurasi oleh pengelola." };
    const client = await supabase();
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return { error: "Email atau kata sandi tidak cocok." };
    if (!(await isAdmin())) {
      await client.auth.signOut({ scope: "local" });
      return { error: "Akun ini tidak memiliki akses admin." };
    }
  }
  attempts.delete(email);
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

export async function saveProductAction(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  let images: unknown;
  let buyerNeeds: unknown;
  try {
    images = JSON.parse(String(form.get("images") || "[]"));
    buyerNeeds = JSON.parse(String(form.get("buyer_needs") || "[]"));
  } catch {
    return { error: "Data foto atau kebutuhan pembeli tidak valid. Muat ulang halaman dan coba lagi." };
  }

  const parsed = productSchema.safeParse({
    ...Object.fromEntries(form),
    images,
    buyer_needs: buyerNeeds,
    show_price: form.get("show_price") === "true",
    show_producer: form.get("show_producer") === "true",
  });

  if (!parsed.success) {
    return { error: "Ada data yang perlu diperbaiki.", fields: z.flattenError(parsed.error).fieldErrors };
  }
  if (parsed.data.images.some((image) => !safeImagePath(image, process.env.NEXT_PUBLIC_SUPABASE_URL))) {
    return { error: "Foto harus berasal dari unggahan katalog." };
  }

  const id = String(form.get("id") || "");
  if (id && !z.uuid().safeParse(id).success) return { error: "ID produk tidak valid." };
  const existing = id ? (await getProducts(true)).find((p) => p.id === id) : undefined;
  if (id && !existing) return { error: "Produk ini sudah tidak tersedia. Kembali ke daftar produk." };

  const productId = existing?.id || randomUUID();
  const slug =
    parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 90) || "produk";

  const product: Product = {
    ...parsed.data,
    whatsapp: normalizePhone(parsed.data.whatsapp) || MNN_WHATSAPP,
    id: productId,
    slug: existing?.slug || `${slug}-${productId.slice(0, 8)}`,
    created_at: existing?.created_at || new Date().toISOString(),
  };

  try {
    await saveProduct(product);
  } catch {
    return { error: "Produk belum berhasil disimpan. Isian tetap ada, silakan coba lagi." };
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/produk");
  redirect(`/admin/produk?notice=${existing ? "updated" : "created"}`);
}

export async function changeStatusAction(form: FormData) {
  await requireAdmin();
  const id = z.uuid().parse(form.get("id"));
  const status = z.enum(statuses).parse(form.get("status"));
  const product = (await getProducts(true)).find((p) => p.id === id);
  if (!product || !productSchema.safeParse({ ...product, status }).success) {
    redirect("/admin/produk?notice=invalid");
  }
  await saveProduct({ ...product, status });
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/produk");
  redirect("/admin/produk?notice=updated");
}

export async function saveNewsAction(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = newsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { error: "Ada data artikel yang perlu diperbaiki.", fields: z.flattenError(parsed.error).fieldErrors };
  }
  if (parsed.data.cover_image && !safeImagePath(parsed.data.cover_image, process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return { error: "Foto sampul harus berasal dari unggahan katalog." };
  }

  const id = String(form.get("id") || "");
  if (id && !z.uuid().safeParse(id).success) return { error: "ID artikel tidak valid." };
  const existing = id ? (await getNews(true)).find((a) => a.id === id) : undefined;
  if (id && !existing) return { error: "Artikel ini sudah tidak tersedia." };

  const articleId = existing?.id || randomUUID();
  const slugBase =
    parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 100) || "artikel";
  const now = new Date().toISOString();

  const article: NewsArticle = {
    ...parsed.data,
    id: articleId,
    slug: existing?.slug || `${slugBase}-${articleId.slice(0, 8)}`,
    published_at: existing?.published_at || now,
    created_at: existing?.created_at || now,
  };

  try {
    await saveNews(article);
  } catch {
    return { error: "Artikel belum berhasil disimpan. Silakan coba lagi." };
  }

  revalidatePath("/");
  revalidatePath("/news");
  revalidatePath(`/news/${article.slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/news");
  redirect(`/admin/news?notice=${existing ? "updated" : "created"}`);
}

export async function changeNewsStatusAction(form: FormData) {
  await requireAdmin();
  const id = z.uuid().parse(form.get("id"));
  const status = z.enum(statuses).parse(form.get("status"));
  const article = (await getNews(true)).find((a) => a.id === id);
  if (!article || !newsSchema.safeParse({ ...article, status }).success) {
    redirect("/admin/news?notice=invalid");
  }
  await saveNews({ ...article, status });
  revalidatePath("/");
  revalidatePath("/news");
  revalidatePath(`/news/${article.slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/news");
  redirect("/admin/news?notice=updated");
}
