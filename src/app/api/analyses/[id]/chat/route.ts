import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import { loadAnalysis } from "@/lib/supabase/repository";
import { answerGrounded } from "@/lib/workflow/grounded";
import { GeminiProvider } from "@/lib/ai/gemini";
import { ProviderError } from "@/lib/ai/provider";
import { buildQuestionContext } from "@/lib/analysis/question-context";
import { validateInterpretation } from "@/lib/analysis/evidence";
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
      {
        messages: (data ?? []).map((message) => ({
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
      const context = buildQuestionContext(
        snapshot,
        parsed.data.question,
        (history ?? [])
          .filter((message) => message.role === "user")
          .slice(0, 2)
          .reverse()
          .map((message) => message.content),
      );
      const modelAnswer = await new GeminiProvider({
        apiKey: process.env.GEMINI_API_KEY ?? "",
        model: process.env.GEMINI_MODEL ?? "",
      }).answerQuestion({
        question: parsed.data.question,
        context: context.data,
        history: (history ?? [])
          .reverse()
          .map((message) => ({
            role: message.role,
            content: message.content.slice(0, 5000),
          })),
      });
      if (!modelAnswer || typeof modelAnswer !== "object")
        throw new Error("invalid");
      const candidate = modelAnswer as {
        content?: unknown;
        evidenceIds?: unknown;
        evidenceLevel?: unknown;
        numericClaims?: unknown;
      };
      if (
        !Array.isArray(candidate.evidenceIds) ||
        candidate.evidenceIds.some(
          (ref) => typeof ref !== "string" || !context.allowedIds.has(ref),
        )
      )
        throw new Error("Invalid citation");
      const evidenceIds = candidate.evidenceIds as string[];
      const level =
        candidate.evidenceLevel === "SUPPORTED" ||
        candidate.evidenceLevel === "POSSIBLE" ||
        candidate.evidenceLevel === "INSUFFICIENT"
          ? candidate.evidenceLevel
          : "INSUFFICIENT";
      if (typeof candidate.content !== "string" || !candidate.content.trim())
        throw new Error("invalid");
      validateInterpretation(
        {
          insights: [
            {
              id: "chat",
              title: "Answer",
              explanation: candidate.content,
              category: "Other",
              kind: level === "INSUFFICIENT" ? "unknown" : "pattern",
              periodStart: `${snapshot.year}-01-01`,
              periodEnd: `${snapshot.year}-12-31`,
              evidenceIds,
              evidenceLevel: level,
              numericClaims: candidate.numericClaims,
              limitations: "Limited to supplied records.",
              isPrivate: true,
            },
          ],
          contextNote: "",
        },
        snapshot,
        context.allowedIds,
      );
      answer = {
        id: crypto.randomUUID(),
        role: "assistant" as const,
        content: candidate.content.slice(0, 5000),
        evidenceIds,
        evidenceLevel: level,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof ProviderError)
        throw new HttpError(503, error.message);
      answer = answerGrounded(snapshot, parsed.data.question);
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
