import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import { loadAnalysis } from "@/lib/supabase/repository";
import { answerGrounded } from "@/lib/workflow/grounded";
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
      .from("analyst_messages")
      .select("*")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .order("created_at")
      .limit(50);
    if (error) throw new HttpError(503, "Conversation history is unavailable.");
    return NextResponse.json(
      { messages: data ?? [] },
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
      .object({ question: z.string().trim().min(2).max(1000) })
      .safeParse(await request.json());
    if (!parsed.success)
      throw new HttpError(
        400,
        "Ask a question between 2 and 1,000 characters.",
      );
    const snapshot = await loadAnalysis(client, userId, id);
    if (!snapshot.interpretation)
      throw new HttpError(
        409,
        "Generate an interpretation before asking questions.",
      );
    const admin = adminClient();
    const user = {
      id: crypto.randomUUID(),
      role: "user",
      content: parsed.data.question,
      evidence_ids: [],
      evidence_level: "INSUFFICIENT",
    };
    const answer = answerGrounded(snapshot, parsed.data.question);
    const { error } = await admin.from("analyst_messages").insert([
      { ...user, analysis_id: id, user_id: userId },
      {
        id: answer.id,
        analysis_id: id,
        user_id: userId,
        role: answer.role,
        content: answer.content,
        evidence_ids: answer.evidenceIds,
        evidence_level: answer.evidenceLevel,
      },
    ]);
    if (error) throw new HttpError(503, "Your question could not be saved.");
    return NextResponse.json({ user, answer }, { headers: privateHeaders });
  } catch (e) {
    return errorResponse(e);
  }
}
