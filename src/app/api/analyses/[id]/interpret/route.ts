import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import { loadAnalysis } from "@/lib/supabase/repository";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";
import { readBoundedBody } from "@/lib/ingestion/request-body";
import { GeminiProvider } from "@/lib/ai/gemini";
import { ProviderError } from "@/lib/ai/provider";
import { interpretAnalysis } from "@/lib/analysis/interpret";

export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    checkOrigin(request);
    const { client, userId } = await authorize(request);
    const { id } = await params;
    if (!z.uuid().safeParse(id).success)
      throw new HttpError(404, "Analysis not found.");
    const raw = new TextDecoder().decode(
      await readBoundedBody(request, 1024, 5000),
    );
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new HttpError(
        400,
        "Send valid JSON with your interpretation consent.",
      );
    }
    if (!z.object({ aiConsent: z.literal(true) }).safeParse(body).success)
      throw new HttpError(
        400,
        "Acknowledge the provider data-use notice before interpretation.",
      );
    const snapshot = await loadAnalysis(client, userId, id);
    if (snapshot.status === "complete")
      return NextResponse.json(snapshot, { headers: privateHeaders });
    if (!snapshot.data.includedIds.length)
      throw new HttpError(
        422,
        "There are no dated records for this year. Review sources before interpretation.",
      );
    if (
      (process.env.AI_PROVIDER ?? "gemini") !== "gemini" ||
      !process.env.GEMINI_API_KEY ||
      !process.env.GEMINI_MODEL
    )
      throw new HttpError(
        503,
        "AI is not configured. Your saved records and calculations remain available.",
      );
    const admin = adminClient(),
      job = randomUUID();
    const { data: claimed, error: claimError } = await admin.rpc(
      "claim_analysis",
      { p_user: userId, p_id: id, p_job: job },
    );
    if (claimError)
      throw new HttpError(
        503,
        "The interpretation could not start. Your saved data is unchanged.",
      );
    if (!claimed)
      throw new HttpError(
        429,
        "An interpretation is running, the retry cooldown is active, or the request limit has been reached. Wait at least a minute; each analysis allows three attempts and each account five per hour.",
      );
    let result = null,
      message: string | null = null;
    try {
      result = await interpretAnalysis(
        snapshot,
        new GeminiProvider({
          apiKey: process.env.GEMINI_API_KEY,
          model: process.env.GEMINI_MODEL,
        }),
      );
    } catch (error) {
      message =
        error instanceof ProviderError
          ? error.message
          : "Interpretation did not complete. Your saved data is preserved.";
    }
    const { error: saveError, data: saved } = await admin.rpc(
      "finish_analysis",
      {
        p_user: userId,
        p_id: id,
        p_job: job,
        p_result: result,
        p_error: message,
        p_model: process.env.GEMINI_MODEL,
      },
    );
    if (saveError || !saved)
      throw new HttpError(
        503,
        "The result could not be saved or the analysis was deleted. No unverified result is displayed.",
      );
    return NextResponse.json(await loadAnalysis(client, userId, id), {
      headers: privateHeaders,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
