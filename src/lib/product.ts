import { z } from "zod";
import type { Lang } from "./i18n";

export const productBucket = "mnn-products";
export const MNN_WHATSAPP = "6285111363051";

export const categories = ["F&B", "Fashion", "Kerajinan"] as const;
export const buyerNeeds = ["Corporate Gift", "HORECA", "Retail", "Distributor", "Institusi"] as const;
export const statuses = ["draft", "published", "archived"] as const;
export const statusNames: Record<typeof statuses[number], string> = {
  published: "Tayang",
  draft: "Draft",
  archived: "Arsip",
};
export const MAX_TITLE_LENGTH = 80;
export const MAX_DESCRIPTION_LENGTH = 1500;

export type Product = {
  id: string;
  slug: string;
  title: string;
  title_en: string;
  brand: string;
  category: typeof categories[number];
  buyer_needs: string[];
  price: number;
  show_price: boolean;
  show_producer: boolean;
  description: string;
  description_en: string;
  packaging: string;
  dimensions: string;
  moq: string;
  whatsapp: string;
  location: string;
  images: string[];
  status: typeof statuses[number];
  created_at: string;
};

export const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export function normalizePhone(value: string) {
  if (!/^[+\d\s()-]*$/.test(value)) return "";
  const digits = value.replace(/\D/g, "");
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return /^628\d{7,11}$/.test(phone) ? phone : "";
}

export function whatsappGeneralUrl(message: string) {
  return `https://wa.me/${MNN_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

export function whatsappUrl(
  product: Pick<Product, "title" | "title_en" | "slug" | "whatsapp" | "moq">,
  origin: string,
  lang: Lang = "id",
) {
  const phone = normalizePhone(product.whatsapp) || MNN_WHATSAPP;
  const link = new URL(`/products/${encodeURIComponent(product.slug)}`, origin).href;
  const name = lang === "en" ? product.title_en || product.title : product.title;
  const moqNote = product.moq ? ` (MOQ: ${product.moq})` : "";
  const text =
    lang === "en"
      ? `Hello PT Mitra Niaga Nusantara, I would like to request a quotation / inquire about "${name}"${moqNote}: ${link}`
      : `Halo PT Mitra Niaga Nusantara, saya ingin mengajukan permintaan penawaran (Request Quotation) / inquiry untuk produk "${name}"${moqNote}: ${link}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export const productSchema = z
  .object({
    title: z.string().trim().min(3, "Nama produk minimal 3 karakter.").max(MAX_TITLE_LENGTH, "Nama produk maksimal 80 karakter."),
    title_en: z.string().trim().max(MAX_TITLE_LENGTH, "Nama produk (EN) maksimal 80 karakter.").default(""),
    brand: z.string().trim().min(2, "Isi nama produsen / mitra UMKM.").max(100),
    category: z.enum(categories),
    buyer_needs: z.array(z.string().max(40)).max(8).default([]),
    price: z.coerce.number().int().min(0).max(999999999).default(0),
    show_price: z.coerce.boolean().default(true),
    show_producer: z.coerce.boolean().default(false),
    description: z.string().trim().max(MAX_DESCRIPTION_LENGTH, "Deskripsi maksimal 1.500 karakter."),
    description_en: z.string().trim().max(MAX_DESCRIPTION_LENGTH, "Deskripsi (EN) maksimal 1.500 karakter.").default(""),
    packaging: z.string().trim().max(160).default(""),
    dimensions: z.string().trim().max(160).default(""),
    moq: z.string().trim().max(120).default(""),
    whatsapp: z.string().trim().max(30).default(""),
    location: z.string().trim().max(120).default(""),
    images: z.array(z.string().max(600)).max(4, "Maksimal 4 foto untuk satu produk."),
    status: z.enum(statuses),
  })
  .superRefine((data, ctx) => {
    if (data.whatsapp && !normalizePhone(data.whatsapp)) {
      ctx.addIssue({
        code: "custom",
        path: ["whatsapp"],
        message: "Gunakan nomor WA Indonesia yang valid, misalnya 085111363051.",
      });
    }
    if (data.status === "published") {
      if (!data.images.length) {
        ctx.addIssue({ code: "custom", path: ["images"], message: "Tambahkan minimal satu foto sebelum tayang." });
      }
      if (data.description.length < 10) {
        ctx.addIssue({ code: "custom", path: ["description"], message: "Isi deskripsi minimal 10 karakter sebelum tayang." });
      }
    }
  });

export type ProductInput = z.infer<typeof productSchema>;

export function safeImagePath(value: string, supabaseUrl?: string) {
  if (/^\/products\/[a-z0-9-]+\.webp$/.test(value)) return true;
  if (/^\/api\/media\/[a-f0-9-]{36}\.webp$/.test(value)) return true;
  if (!supabaseUrl) return false;
  try {
    const url = new URL(value);
    const prefix = `/storage/v1/object/public/${productBucket}/`;
    return (
      url.protocol === "https:" &&
      url.origin === new URL(supabaseUrl).origin &&
      url.pathname.startsWith(prefix) &&
      /^[a-z0-9-]+\.webp$/.test(url.pathname.slice(prefix.length)) &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function filterProducts(
  products: Product[],
  query: { q?: string; category?: string; need?: string; brand?: string; price?: string; sort?: string },
) {
  const search = (query.q || "").trim().slice(0, 100).toLocaleLowerCase("id-ID");
  return products
    .filter((p) => {
      const searchable = [
        p.title,
        p.title_en,
        p.packaging,
        p.moq,
        ...(p.buyer_needs || []),
        p.show_producer ? p.brand : "",
        p.show_producer ? p.location : "",
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID");
      return (
        (!search || searchable.includes(search)) &&
        (!query.category || query.category === "Semua" || p.category === query.category) &&
        (!query.need || (p.buyer_needs || []).includes(query.need)) &&
        (!query.brand || (p.show_producer && p.brand === query.brand)) &&
        (!query.price ||
          (query.price === "under"
            ? p.price < 200000
            : query.price === "middle"
              ? p.price >= 200000 && p.price <= 500000
              : query.price === "over"
                ? p.price > 500000
                : true))
      );
    })
    .sort((a, b) =>
      query.sort === "price-asc"
        ? (a.show_price ? a.price : Number.MAX_SAFE_INTEGER) - (b.show_price ? b.price : Number.MAX_SAFE_INTEGER)
        : query.sort === "price-desc"
          ? (b.show_price ? b.price : -1) - (a.show_price ? a.price : -1)
          : b.created_at.localeCompare(a.created_at),
    );
}
