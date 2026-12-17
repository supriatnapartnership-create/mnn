import "server-only";
import { createHash } from "node:crypto";
import { requireAdmin } from "./auth";
import { localMode } from "./config";
import { supabase } from "./supabase";
import { promoteSubmissionImages, submissionService } from "./submission-storage";
import type { ProductSubmission } from "./submission";

export async function createSubmission(submission: ProductSubmission) {
  if (localMode) return (await import("./local")).writeLocalSubmission(submission);
  const { error } = await submissionService().from("mnn_product_submissions").insert(submission);
  if (error) throw new Error("Pengajuan belum berhasil disimpan.");
}

export async function getSubmissions(): Promise<ProductSubmission[]> {
  await requireAdmin();
  if (localMode) return (await import("./local")).readLocalSubmissions();
  const { data, error } = await (await supabase()).from("mnn_product_submissions").select("*").order("created_at", { ascending: false });
  if (error) throw new Error("Pengajuan belum dapat dimuat.");
  return data as ProductSubmission[];
}

export async function consumeSubmissionLimit(identity: string, maximum: number) {
  const key = createHash("sha256").update(identity).digest("hex");
  if (localMode) return (await import("./local")).consumeLocalSubmissionLimit(key, maximum);
  const { data, error } = await submissionService().rpc("mnn_consume_submission_limit", { p_key: key, p_maximum: maximum });
  if (error) throw new Error("Layanan pendaftaran belum tersedia.");
  return data === true;
}

export async function reviewSubmission(id: string, decision: "approved" | "rejected", note: string) {
  await requireAdmin();
  const submission = (await getSubmissions()).find((item) => item.id === id);
  if (!submission) throw new Error("Pengajuan tidak ditemukan.");
  if (submission.status === "approved" && decision === "approved") return submission.product_id;
  if (submission.status !== "pending") throw new Error("Pengajuan sudah direview. Muat ulang daftar review.");
  const images = decision === "approved" ? await promoteSubmissionImages(submission) : [];
  if (localMode) return (await import("./local")).reviewLocalSubmission(id, decision, note, images);
  const { data, error } = await (await supabase()).rpc("mnn_review_submission", { p_id: id, p_decision: decision, p_note: note, p_images: images });
  if (error) throw new Error("Review belum berhasil disimpan. Silakan coba lagi.");
  return data as string | null;
}
