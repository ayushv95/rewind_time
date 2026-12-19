import "server-only";
import { NextResponse } from "next/server";
import { getIngestionLimits } from "@/lib/ingestion/limits";
import { IngestionError, safeError } from "@/lib/ingestion/errors";
import { ingestFiles } from "@/lib/ingestion/ingest";
import { readBoundedBody } from "@/lib/ingestion/request-body";

export const runtime = "nodejs";
export const maxDuration = 60;
const headers = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" };

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    // Next may construct request.url with its internal bind hostname. Compare
    // against the incoming Host, which is the public host used by the browser.
    const host = request.headers.get("host") ?? new URL(request.url).host;
    let sameOrigin = !origin;
    if (origin) {
      try { const url = new URL(origin); sameOrigin = ["http:", "https:"].includes(url.protocol) && url.host === host; }
      catch { sameOrigin = false; }
    }
    if (!sameOrigin || request.headers.get("sec-fetch-site") === "cross-site") throw new IngestionError("Uploads must originate from this application.", 403);
    const contentType = request.headers.get("content-type") ?? "";
    if (!/^multipart\/form-data;.*boundary=/i.test(contentType)) throw new IngestionError("Send files as a multipart upload.", 415);
    const limits = getIngestionLimits();
    const body = await readBoundedBody(request, limits.maxBatchBytes + 64 * 1024, limits.timeoutMs);
    let form: FormData;
    try { form = await new Response(body as BodyInit, { headers: { "Content-Type": contentType } }).formData(); }
    catch { throw new IngestionError("The upload was incomplete or malformed. Select your files and try again.", 400); }
    const entries = form.getAll("files");
    if (entries.some(value => typeof value === "string")) throw new IngestionError("Every uploaded item must be a file.", 400);
    if ([...form.keys()].some(key => !["files", "analysisId", "year"].includes(key)) || form.getAll("analysisId").length !== 1 || form.getAll("year").length !== 1) throw new IngestionError("Invalid upload fields.", 400);
    const result = await ingestFiles(entries as File[], String(form.get("analysisId") ?? ""), Number(form.get("year")), limits);
    return NextResponse.json(result, { headers });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: error instanceof IngestionError ? error.status : 500, headers });
  }
}
