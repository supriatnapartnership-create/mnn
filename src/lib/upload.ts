export const maxUploadBody = Math.ceil(2.25 * 1024 * 1024);

export async function readUploadForm(request: Request, bodyLimit = maxUploadBody) {
  if (Number(request.headers.get("content-length")) > bodyLimit) throw new RangeError("Upload too large");
  if (!request.body) throw new Error("Missing upload body");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bodyLimit) {
        await reader.cancel();
        throw new RangeError("Upload too large");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return new Response(new Uint8Array(Buffer.concat(chunks)), {
    headers: { "Content-Type": request.headers.get("content-type") || "" },
  }).formData();
}
