import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import { loadAnalysis } from "@/lib/supabase/repository";
import { ProviderError } from "@/lib/ai/provider";
import { answerYearQuestion } from "@/lib/analysis/answer-question";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { client, userId } = await authorize(request);
    const { id } = await params;
    const { data, error } = await client
      .from("analyst_messages")
      .select("id,role,content,evidence_ids,evidence_level,created_at")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new HttpError(503, "Conversation history is unavailable.");
    return NextResponse.json(
      {
        messages: (data ?? []).toReversed().map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          evidenceIds: message.evidence_ids ?? [],
          evidenceLevel: message.evidence_level,
          createdAt: message.created_at,
        })),
      },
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
    let answer;
    try {
      const { data: history, error: historyError } = await client
        .from("analyst_messages")
        .select("role,content")
        .eq("analysis_id", id)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (historyError)
        throw new ProviderError(
          "unavailable",
          "Conversation history is unavailable. Please retry.",
        );
      answer = await answerYearQuestion(
        snapshot,
        parsed.data.question,
        (history ?? []).toReversed(),
      );
    } catch (error) {
      if (error instanceof ProviderError)
        throw new HttpError(503, error.message);
      throw error;
    }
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
