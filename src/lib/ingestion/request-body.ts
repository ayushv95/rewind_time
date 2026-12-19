import { IngestionError } from "./errors";

// Bound bytes while reading, including when Content-Length is missing or dishonest.
export async function readBoundedBody(request: Request, maxBytes: number, timeoutMs: number): Promise<Uint8Array> {
  const declared = request.headers.get("content-length");
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > maxBytes)) throw new IngestionError("Upload request is too large.", 413);
  if (!request.body) throw new IngestionError("Choose files before submitting.", 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0, timedOut = false;
  const timer = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => {}); }, timeoutMs);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (timedOut) throw new IngestionError("Upload timed out. Try smaller files.", 408);
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); throw new IngestionError("Upload request is too large.", 413); }
      chunks.push(value);
    }
    return new Uint8Array(Buffer.concat(chunks, size));
  } finally { clearTimeout(timer); reader.releaseLock(); }
}
