import { z } from "zod";
import { MNN_WHATSAPP, normalizePhone, productSchema, type Product, type ProductInput } from "./product";

export const submissionStatuses = ["pending", "approved", "rejected"] as const;
export type SubmissionStatus = typeof submissionStatuses[number];
export const submissionStatusLabels: Record<SubmissionStatus, string> = { pending: "Menunggu review", approved: "Disetujui", rejected: "Ditolak" };
export const submissionBucket = "mnn-submissions";
export const maxSubmissionPhotos = 4;
export const maxSubmissionPhotoBytes = 2 * 1024 * 1024;
export const maxSubmissionBody = Math.ceil(8.25 * 1024 * 1024);

export const submissionSchema = productSchema.and(z.object({
  contact_name: z.string().trim().min(2, "Isi nama penanggung jawab.").max(100),
  contact_email: z.union([z.email().max(254), z.literal("")]).default(""),
  contact_phone: z.string().trim().max(30).refine((value) => Boolean(normalizePhone(value)), "Isi nomor WhatsApp Indonesia yang valid."),
  consent: z.literal(true, { error: "Setujui pengiriman data produk untuk ditinjau MNN." }),
})).superRefine((value, ctx) => {
  if (value.description.length < 10) ctx.addIssue({ code: "custom", path: ["description"], message: "Deskripsi produk minimal 10 karakter." });
  if (value.images.length < 1) ctx.addIssue({ code: "custom", path: ["images"], message: "Tambahkan minimal satu foto produk." });
  if (value.status !== "draft") ctx.addIssue({ code: "custom", path: ["status"], message: "Pengajuan harus melalui review admin." });
});

export type ProductSubmission = {
  id: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  product_data: ProductInput;
  status: SubmissionStatus;
  review_note: string;
  product_id: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const uuid = "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}";
const privateImagePattern = new RegExp(`^/api/submission-media/(${uuid})/(${uuid}\\.webp)$`);

export function submissionImageName(url: string, submissionId: string) {
  const match = privateImagePattern.exec(url);
  return match?.[1] === submissionId ? match[2] : null;
}

export function submissionDraft(submission: ProductSubmission, images: string[]): Product {
  const data = productSchema.parse({ ...submission.product_data, status: "draft", images, whatsapp: MNN_WHATSAPP });
  const base = data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90) || "produk";
  return { ...data, id: submission.id, slug: `${base}-${submission.id.slice(0, 8)}`, created_at: submission.created_at };
}
