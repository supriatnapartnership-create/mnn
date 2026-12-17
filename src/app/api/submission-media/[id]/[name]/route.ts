import { isAdmin } from "@/lib/auth";
import { readSubmissionImage } from "@/lib/submission-storage";
import { submissionImageName } from "@/lib/submission";

export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  if (!await isAdmin()) return new Response(null, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const { id, name } = await params;
  if (!submissionImageName(`/api/submission-media/${id}/${name}`, id)) return new Response(null, { status: 404 });
  try {
    const image = await readSubmissionImage(id, name);
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 404 }); }
}
