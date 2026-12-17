import { notFound } from "next/navigation";
import { getSubmissions } from "@/lib/submission-repository";
import { SubmissionReview } from "@/components/submission-review";

export default async function ReviewProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const submission = (await getSubmissions()).find((item) => item.id === id);
  if (!submission) notFound();
  return <SubmissionReview submission={submission} />;
}
