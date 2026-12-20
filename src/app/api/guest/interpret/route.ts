import { NextResponse } from "next/server";
import { GeminiProvider } from "@/lib/ai/gemini";
import { interpretAnalysis } from "@/lib/analysis/interpret";
import { ProviderError } from "@/lib/ai/provider";
import { readBoundedBody } from "@/lib/ingestion/request-body";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";
import { getGeminiConfig } from "@/lib/ai/config";
import { parseGuestSnapshot, createGuestTicket } from "@/lib/analysis/guest";
import { cookies } from "next/headers";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if ((await cookies()).get("rewind_guest_analysis")?.value === "1")
      throw new HttpError(
        429,
        "Your free guest analysis has already been used. Sign in to analyze another year.",
      );
    const config = getGeminiConfig();
    let snapshot;
    try {
      snapshot = parseGuestSnapshot(
        JSON.parse(
          new TextDecoder().decode(
            await readBoundedBody(request, 1_000_000, 5000),
          ),
        ),
      );
    } catch {
      throw new HttpError(
        400,
        "The review is invalid or too large. Upload your sources again (up to 5,000 records and 1 MB of processed text).",
      );
    }
    const interpretation = await interpretAnalysis(
      snapshot,
      new GeminiProvider(config),
    );
    const response = NextResponse.json(
      {
        ...snapshot,
        interpretation,
        status: "complete",
        model: config.model,
      },
      { headers: privateHeaders },
    );
    response.cookies.set(
      "rewind_guest_chat",
      createGuestTicket(
        snapshot,
        process.env.GUEST_SESSION_SECRET || config.apiKey,
      ),
      {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: 86400,
        path: "/api/guest",
      },
    );
    response.cookies.set("rewind_guest_analysis", "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 31536000,
      path: "/",
    });
    return response;
  } catch (error) {
    if (error instanceof ProviderError)
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: privateHeaders },
      );
    return errorResponse(error);
  }
}
