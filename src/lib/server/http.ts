import { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const privateHeaders = {
  "Cache-Control": "no-store, private",
  "X-Content-Type-Options": "nosniff",
};
export function errorResponse(error: unknown) {
  return NextResponse.json(
    {
      error:
        error instanceof HttpError
          ? error.message
          : "The request could not be completed. Your existing records are unchanged.",
    },
    {
      status: error instanceof HttpError ? error.status : 500,
      headers: privateHeaders,
    },
  );
}
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (request.headers.get("sec-fetch-site") === "cross-site")
    throw new HttpError(403, "Use this application to submit changes.");
  if (origin) {
    try {
      if (new URL(origin).host !== host) throw new Error();
    } catch {
      throw new HttpError(403, "Use this application to submit changes.");
    }
  }
}
