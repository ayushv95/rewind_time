import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";
import { readBoundedBody } from "@/lib/ingestion/request-body";
import { getIngestionLimits } from "@/lib/ingestion/limits";
import { ingestFiles } from "@/lib/ingestion/ingest";
import { digest } from "@/lib/ingestion/normalize";
import { buildAggregates } from "@/lib/analysis/aggregate";
import { categories } from "@/types/ingestion";

export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: Request) {
  try {
    const { client, userId } = await authorize(request);
    const { data, error } = await client
      .from("analyses")
      .select("id,title,year,status,updated_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error)
      throw new HttpError(
        503,
        "Saved analyses could not be loaded. Verify the database migration and retry.",
      );
    return NextResponse.json({ analyses: data }, { headers: privateHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { userId } = await authorize(request);
    const admin = adminClient();
    const limits = getIngestionLimits();
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.startsWith("multipart/form-data;"))
      throw new HttpError(
        415,
        "Submit the original files as a multipart upload.",
      );
    const bytes = await readBoundedBody(
      request,
      limits.maxBatchBytes + 65536,
      limits.timeoutMs,
    );
    const form = await new Response(bytes as BodyInit, {
      headers: { "Content-Type": contentType },
    }).formData();
    const id = z.uuidv4().parse(form.get("requestId"));
    const year = z.coerce
      .number()
      .int()
      .min(1900)
      .max(2100)
      .parse(form.get("year"));
    const title = z.string().trim().min(1).max(120).parse(form.get("title"));
    if (form.get("storageConsent") !== "true")
      throw new HttpError(
        400,
        "Acknowledge private storage before saving an analysis.",
      );
    const overrides = z
      .array(z.enum(categories).nullable())
      .max(limits.maxFiles)
      .parse(JSON.parse(String(form.get("categories") ?? "[]")));
    const originals = form.getAll("files");
    if (originals.some((file) => typeof file === "string"))
      throw new HttpError(400, "Original source files are required.");
    const parsed = await ingestFiles(originals as File[], id, year, limits);
    if (parsed.results.some((result) => result.status === "error"))
      throw new HttpError(
        422,
        "A selected file failed server validation. Return to the preview, reprocess, and remove unsuccessful files before saving.",
      );
    const files = parsed.results.flatMap((result) => {
      if (result.status !== "ready") return [];
      const category = overrides[result.index];
      return [
        category
          ? {
              ...result.file,
              category,
              records: result.file.records.map((record) => ({
                ...record,
                category,
              })),
            }
          : result.file,
      ];
    });
    if (!files.length)
      throw new HttpError(422, "At least one valid file is required.");
    const data = buildAggregates(files, year);
    const hash = digest(
      JSON.stringify({
        year,
        title,
        files: files.map((file) => [
          file.fingerprint,
          file.records.map((record) => record.category),
        ]),
      }),
    );
    const { error } = await admin.rpc("save_analysis", {
      p_user: userId,
      p_snapshot: { id, year, title, files, data },
      p_hash: hash,
    });
    if (error)
      throw new HttpError(
        409,
        "The analysis could not be saved. Check storage configuration or start a new save request; your preview is preserved.",
      );
    return NextResponse.json({ id }, { status: 201, headers: privateHeaders });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      return errorResponse(
        new HttpError(
          400,
          "Check the year, title, categories, and selected files.",
        ),
      );
    return errorResponse(error);
  }
}
