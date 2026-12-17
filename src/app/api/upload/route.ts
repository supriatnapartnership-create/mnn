import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import { localMode } from "@/lib/config";
import { productBucket } from "@/lib/product";
import { supabase } from "@/lib/supabase";
import { readUploadForm } from "@/lib/upload";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!await isAdmin()) return Response.json({ error: "Silakan masuk sebagai admin." }, { status: 401 });
  let origin: URL;
  try { origin = new URL(request.headers.get("origin") || ""); }
  catch { return Response.json({ error: "Permintaan tidak diizinkan." }, { status: 403 }); }
  if (origin.host !== request.headers.get("host") || !["http:", "https:"].includes(origin.protocol) || (process.env.NODE_ENV === "production" && origin.protocol !== "https:")) return Response.json({ error: "Permintaan tidak diizinkan." }, { status: 403 });
  try {
    const form = await readUploadForm(request);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024) return Response.json({ error: "Pilih foto JPG, PNG, atau WebP berukuran maksimal 2 MB." }, { status: 400 });
    const source = Buffer.from(await file.arrayBuffer());
    const image = sharp(source, { limitInputPixels: 20000000, failOn: "warning" });
    const metadata = await image.metadata();
    if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format) || (metadata.pages || 1) > 1) return Response.json({ error: "Format foto harus JPG, PNG, atau WebP statis." }, { status: 400 });
    const output = await image.rotate().resize(1400, 1400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    const name = `${randomUUID()}.webp`;
    if (localMode) {
      const directory = path.join(process.cwd(), ".local/uploads");
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, name), output, { flag: "wx" });
      return Response.json({ url: `/api/media/${name}` });
    }
    const bucket = (await supabase()).storage.from(productBucket);
    const { error } = await bucket.upload(name, output, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
    if (error) throw error;
    return Response.json({ url: bucket.getPublicUrl(name).data.publicUrl });
  } catch (error) {
    if (error instanceof RangeError) return Response.json({ error: "Ukuran foto maksimal 2 MB." }, { status: 413 });
    return Response.json({ error: "Foto belum berhasil diunggah. Pastikan file gambar valid, lalu coba lagi." }, { status: 400 });
  }
}
