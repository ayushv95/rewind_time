import { NextResponse } from "next/server";
import { GeminiProvider } from "@/lib/ai/gemini";
import { interpretAnalysis } from "@/lib/analysis/interpret";
import { ProviderError } from "@/lib/ai/provider";
import { readBoundedBody } from "@/lib/ingestion/request-body";
import { errorResponse, HttpError, privateHeaders } from "@/lib/server/http";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    if (request.headers.get("cookie")?.includes("rewind_guest_analysis=1"))
      throw new HttpError(
        429,
        "Your free guest analysis has already been used. Sign in to analyze another year.",
      );
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL)
      throw new HttpError(
        503,
        "Gemini is not configured. Your deterministic review remains available.",
      );
    const snapshot = JSON.parse(
      new TextDecoder().decode(await readBoundedBody(request, 220_000, 5000)),
    );
    if (
      !snapshot ||
      !Array.isArray(snapshot.files) ||
      snapshot.files.length > 10 ||
      JSON.stringify(snapshot).length > 200_000
    )
      throw new HttpError(400, "This guest review is too large to analyze.");
    const interpretation = await interpretAnalysis(
      snapshot,
      new GeminiProvider({
        apiKey: process.env.GEMINI_API_KEY,
        model: process.env.GEMINI_MODEL,
      }),
    );
    const response = NextResponse.json(
      {
        ...snapshot,
        interpretation,
        status: "complete",
        model: process.env.GEMINI_MODEL,
      },
      { headers: privateHeaders },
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
