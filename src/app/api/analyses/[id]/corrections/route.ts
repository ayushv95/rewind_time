import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { client, userId } = await authorize(request);
    const { id } = await params;
    const { data, error } = await client
      .from("user_corrections")
      .select("*")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .order("created_at");
    if (error) throw new HttpError(503, "Corrections are unavailable.");
    return NextResponse.json(
      { corrections: data ?? [] },
      { headers: privateHeaders },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    checkOrigin(request);
    const { client, userId } = await authorize(request);
    const { id } = await params;
    const parsed = z
      .object({
        insightId: z.string().min(1).max(100),
        content: z.string().trim().min(2).max(3000),
      })
      .safeParse(await request.json());
    if (!parsed.success)
      throw new HttpError(
        400,
        "Add a correction or context between 2 and 3,000 characters.",
      );
    const { data: insight } = await client
      .from("insights")
      .select("id")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .eq("id", parsed.data.insightId)
      .maybeSingle();
    if (!insight) throw new HttpError(404, "Insight not found.");
    const correction = {
      id: crypto.randomUUID(),
      analysis_id: id,
      user_id: userId,
      insight_id: parsed.data.insightId,
      content: parsed.data.content,
      status: "pending",
    };
    const { error } = await adminClient()
      .from("user_corrections")
      .insert(correction);
    if (error) throw new HttpError(503, "Correction could not be saved.");
    return NextResponse.json({ correction }, { headers: privateHeaders });
  } catch (e) {
    return errorResponse(e);
  }
}
