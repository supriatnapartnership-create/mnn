import "server-only";
import { createClient } from "@supabase/supabase-js";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { localMode } from "./config";
import { productBucket } from "./product";
import { submissionBucket, submissionImageName, type ProductSubmission } from "./submission";

export function submissionService() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Layanan pendaftaran produk belum dikonfigurasi.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function imageLocation(id: string, name: string) {
  if (!submissionImageName(`/api/submission-media/${id}/${name}`, id)) throw new Error("Referensi foto tidak valid.");
  return { key: `${id}/${name}`, file: path.join(process.cwd(), ".local/submissions", id, name) };
}

export async function storeSubmissionImage(id: string, name: string, image: Buffer) {
  const location = imageLocation(id, name);
  if (localMode) {
    await mkdir(path.dirname(location.file), { recursive: true });
    await writeFile(location.file, image, { flag: "wx" });
  } else {
    const { error } = await submissionService().storage.from(submissionBucket).upload(location.key, image, { contentType: "image/webp", upsert: false });
    if (error) throw error;
  }
}

export async function readSubmissionImage(id: string, name: string) {
  const location = imageLocation(id, name);
  if (localMode) return readFile(path.join(process.cwd(), ".local", "submissions", id, name));
  const { data, error } = await submissionService().storage.from(submissionBucket).download(location.key);
  if (error || !data) throw new Error("Foto tidak ditemukan.");
  return Buffer.from(await data.arrayBuffer());
}

export async function removeSubmissionImages(id: string, names: string[]) {
  for (const name of names) {
    const location = imageLocation(id, name);
    if (localMode) await unlink(location.file).catch(() => {});
    else await submissionService().storage.from(submissionBucket).remove([location.key]);
  }
}

export async function promoteSubmissionImages(submission: ProductSubmission) {
  const images: string[] = [];
  for (const reference of submission.product_data.images) {
    const name = submissionImageName(reference, submission.id);
    if (!name) throw new Error("Referensi foto pengajuan tidak valid.");
    const buffer = await readSubmissionImage(submission.id, name);
    if (localMode) {
      const directory = path.join(process.cwd(), ".local/uploads");
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, name), buffer);
      images.push(`/api/media/${name}`);
    } else {
      const bucket = submissionService().storage.from(productBucket);
      const { error } = await bucket.upload(name, buffer, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
      if (error) throw error;
      images.push(bucket.getPublicUrl(name).data.publicUrl);
    }
  }
  return images;
}
