import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import { loadAnalysis } from "@/lib/supabase/repository";
import { initialPlan } from "@/lib/workflow/grounded";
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
      .from("next_year_plans")
      .select("data")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new HttpError(503, "Plan is unavailable.");
    return NextResponse.json(
      { plan: data?.data ?? null },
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
      throw new HttpError(409, "Generate an interpretation before planning.");
    const body = await request.json().catch(() => ({}));
    const plan = body.plan ? z.any().parse(body.plan) : initialPlan(snapshot);
    const admin = adminClient();
    const { error } = await admin
      .from("next_year_plans")
      .upsert(
        {
          id: plan.id,
          analysis_id: id,
          user_id: userId,
          data: plan,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "analysis_id,user_id" },
      );
    if (error) throw new HttpError(503, "Plan could not be saved.");
    return NextResponse.json({ plan }, { headers: privateHeaders });
  } catch (e) {
    return errorResponse(e);
  }
}
