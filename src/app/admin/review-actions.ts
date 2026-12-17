"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { reviewSubmission } from "@/lib/submission-repository";
import type { FormState } from "./actions";

export async function reviewSubmissionAction(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const input = z.object({ id: z.uuid(), decision: z.enum(["approved", "rejected"]), review_note: z.string().trim().max(600).default("") }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Data review tidak valid. Muat ulang halaman dan coba lagi." };
  if (input.data.decision === "rejected" && input.data.review_note.length < 10) return { error: "Tuliskan alasan penolakan minimal 10 karakter." };
  let productId: string | null;
  try { productId = await reviewSubmission(input.data.id, input.data.decision, input.data.review_note); }
  catch (error) { return { error: error instanceof Error ? error.message : "Review belum berhasil disimpan." }; }
  revalidatePath("/admin");
  revalidatePath("/admin/review-produk");
  revalidatePath(`/admin/review-produk/${input.data.id}`);
  revalidatePath("/admin/produk");
  if (productId) redirect(`/admin/produk?notice=approved&product=${productId}`);
  redirect("/admin/review-produk?notice=rejected");
}
