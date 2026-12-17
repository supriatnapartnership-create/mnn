import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { MNN_WHATSAPP, normalizePhone } from "@/lib/product";
import { createSubmission, consumeSubmissionLimit } from "@/lib/submission-repository";
import { removeSubmissionImages, storeSubmissionImage } from "@/lib/submission-storage";
import { maxSubmissionBody, maxSubmissionPhotoBytes, submissionSchema, type ProductSubmission } from "@/lib/submission";
import { readUploadForm } from "@/lib/upload";

export const runtime = "nodejs";
const json = (body: unknown, status: number) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  try {
    const parsedOrigin = new URL(origin || "");
    if (parsedOrigin.host !== request.headers.get("host") || !["http:", "https:"].includes(parsedOrigin.protocol) || (process.env.NODE_ENV === "production" && parsedOrigin.protocol !== "https:")) return json({ error: "Permintaan tidak diizinkan." }, 403);
  } catch { return json({ error: "Permintaan tidak diizinkan." }, 403); }
  const id = randomUUID();
  const stored: string[] = [];
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!await consumeSubmissionLimit(`ip:${ip}`, 8)) return json({ error: "Batas pengajuan sementara tercapai. Silakan coba lagi dalam satu jam." }, 429);
    const form = await readUploadForm(request, maxSubmissionBody);
    if (form.get("website")) return json({ error: "Pengajuan tidak valid." }, 400);
    const files = form.getAll("photos");
    if (!files.length || files.length > 4 || files.some((file) => !(file instanceof File) || !file.size || file.size > maxSubmissionPhotoBytes)) return json({ error: "Tambahkan 1–4 foto JPG, PNG, atau WebP, maksimal 2 MB per foto.", fields: { images: ["Periksa jumlah dan ukuran foto."] } }, 422);
    const names = files.map(() => `${randomUUID()}.webp`);
    const data = submissionSchema.safeParse({
      ...Object.fromEntries(form),
      buyer_needs: form.getAll("buyer_needs"),
      images: names.map((name) => `/api/submission-media/${id}/${name}`),
      show_price: form.get("show_price") === "true",
      show_producer: form.get("show_producer") === "true",
      consent: form.get("consent") === "true",
      whatsapp: MNN_WHATSAPP,
      status: "draft",
    });
    if (!data.success) {
      const fields: Record<string, string[]> = {};
      for (const issue of data.error.issues) (fields[String(issue.path[0] || "form")] ||= []).push(issue.message);
      return json({ error: "Periksa kembali data yang ditandai.", fields }, 422);
    }
    const phone = normalizePhone(data.data.contact_phone);
    if (!await consumeSubmissionLimit(`phone:${phone}`, 3)) return json({ error: "Nomor ini telah mengirim tiga pengajuan dalam satu jam. Silakan coba lagi nanti." }, 429);
    const outputs: Buffer[] = [];
    for (const file of files as File[]) {
      try {
        const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 20000000, failOn: "warning" });
        const meta = await image.metadata();
        if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format) || (meta.pages || 1) > 1) return json({ error: "Gunakan foto JPG, PNG, atau WebP statis yang valid." }, 422);
        outputs.push(await image.rotate().resize(1400, 1400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer());
      } catch { return json({ error: "Foto belum dapat dibaca. Gunakan JPG, PNG, atau WebP statis yang valid." }, 422); }
    }
    const { contact_name, contact_email, contact_phone: _contactPhone, consent: _consent, ...product } = data.data;
    void _contactPhone; void _consent;
    for (let index = 0; index < names.length; index++) {
      await storeSubmissionImage(id, names[index], outputs[index]);
      stored.push(names[index]);
    }
    const submission: ProductSubmission = { id, contact_name, contact_email, contact_phone: phone, product_data: product, status: "pending", review_note: "", product_id: null, created_at: new Date().toISOString(), reviewed_at: null };
    await createSubmission(submission);
    return json({ id, reference: `MNN-${id.slice(0, 8).toUpperCase()}` }, 201);
  } catch (error) {
    if (stored.length) await removeSubmissionImages(id, stored).catch(() => {});
    if (error instanceof RangeError) return json({ error: "Total unggahan terlalu besar. Maksimal empat foto, masing-masing 2 MB." }, 413);
    return json({ error: "Pengajuan belum dapat dikirim. Data isian tetap ada; periksa foto atau coba lagi nanti." }, 503);
  }
}
