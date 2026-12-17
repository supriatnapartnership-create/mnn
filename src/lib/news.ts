import { z } from "zod";
import { statuses } from "./product";

export const newsCategories = ["Aktivitas", "Cerita Mitra", "Wawasan"] as const;

export type NewsArticle = {
  id: string;
  slug: string;
  title: string;
  title_en: string;
  category: typeof newsCategories[number];
  excerpt: string;
  excerpt_en: string;
  content: string;
  content_en: string;
  cover_image: string;
  status: typeof statuses[number];
  published_at: string;
  created_at: string;
};

export const newsSchema = z
  .object({
    title: z.string().trim().min(4, "Judul artikel minimal 4 karakter.").max(120, "Judul maksimal 120 karakter."),
    title_en: z.string().trim().max(120, "Judul (EN) maksimal 120 karakter.").default(""),
    category: z.enum(newsCategories),
    excerpt: z.string().trim().max(280, "Ringkasan maksimal 280 karakter.").default(""),
    excerpt_en: z.string().trim().max(280, "Ringkasan (EN) maksimal 280 karakter.").default(""),
    content: z.string().trim().max(8000, "Isi artikel maksimal 8.000 karakter.").default(""),
    content_en: z.string().trim().max(8000, "Isi artikel (EN) maksimal 8.000 karakter.").default(""),
    cover_image: z.string().trim().max(600).default(""),
    status: z.enum(statuses),
  })
  .superRefine((data, ctx) => {
    if (data.status === "published") {
      if (data.excerpt.length < 10) {
        ctx.addIssue({ code: "custom", path: ["excerpt"], message: "Isi ringkasan minimal 10 karakter sebelum tayang." });
      }
      if (data.content.length < 30) {
        ctx.addIssue({ code: "custom", path: ["content"], message: "Isi konten artikel minimal 30 karakter sebelum tayang." });
      }
    }
  });

export type NewsInput = z.infer<typeof newsSchema>;
