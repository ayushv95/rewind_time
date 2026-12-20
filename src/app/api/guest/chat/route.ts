import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { getGeminiConfig } from "@/lib/ai/config";
import { ProviderError } from "@/lib/ai/provider";
import { answerYearQuestion } from "@/lib/analysis/answer-question";
import { parseGuestSnapshot, verifyGuestTicket } from "@/lib/analysis/guest";
import { readBoundedBody } from "@/lib/ingestion/request-body";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";

export const runtime = "nodejs";
export const maxDuration = 60;
const requestSchema = z.object({
  snapshot: z.unknown(),
  question: z.string().trim().min(2).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1800),
      }),
    )
    .max(10),
});
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const config = getGeminiConfig();
    let input, snapshot;
    try {
      input = requestSchema.parse(
        JSON.parse(
          new TextDecoder().decode(
            await readBoundedBody(request, 1_050_000, 5000),
          ),
        ),
      );
      snapshot = parseGuestSnapshot(input.snapshot);
    } catch {
      throw new HttpError(
        400,
        "Send a valid question and review within the upload limits.",
      );
    }
    const ticket = (await cookies()).get("rewind_guest_chat")?.value ?? "";
    if (
      !verifyGuestTicket(
        ticket,
        snapshot,
        process.env.GUEST_SESSION_SECRET || config.apiKey,
      )
    )
      throw new HttpError(
        403,
        "This review's chat session is missing or expired. Sign in to continue with a saved review.",
      );
    const answer = await answerYearQuestion(
      snapshot,
      input.question,
      input.history,
    );
    return NextResponse.json({ answer }, { headers: privateHeaders });
  } catch (error) {
    return errorResponse(
      error instanceof ProviderError
        ? new HttpError(503, error.message)
        : error,
    );
  }
}
