import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { authorize, adminClient } from "@/lib/supabase/server";
import { loadAnalysis } from "@/lib/supabase/repository";
import { storyFromSnapshot } from "@/lib/workflow/grounded";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";
import { z } from "zod";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { client, userId } = await authorize(request);
    const { id } = await params;
    const { data, error } = await client
      .from("story_snapshots")
      .select("data,revoked")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new HttpError(503, "Story is unavailable.");
    return NextResponse.json(
      { story: data?.revoked ? null : (data?.data ?? null) },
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
    const snapshot = await loadAnalysis(client, userId, id);
    if (!snapshot.interpretation)
      throw new HttpError(
        409,
        "Generate an interpretation before creating a story.",
      );
    const body = await request.json().catch(() => ({}));
    const allowedInsightIds = z
      .array(z.string().max(100))
      .max(24)
      .optional()
      .parse(body.insightIds);
    if (allowedInsightIds) {
      const valid = new Set(
        snapshot.interpretation?.insights.map((item) => item.id),
      );
      if (allowedInsightIds.some((value) => !valid.has(value)))
        throw new HttpError(
          400,
          "Story selection contains an unknown insight.",
        );
    }
    const story = storyFromSnapshot(snapshot, allowedInsightIds);
    const raw = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(raw).digest("hex");
    story.token = raw;
    const { error } = await adminClient().from("story_snapshots").insert({
      id: story.id,
      analysis_id: id,
      user_id: userId,
      data: story,
      token_hash: tokenHash,
    });
    if (error) throw new HttpError(503, "Story could not be saved.");
    return NextResponse.json(
      { story, shareUrl: `/share/${raw}` },
      { headers: privateHeaders },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
