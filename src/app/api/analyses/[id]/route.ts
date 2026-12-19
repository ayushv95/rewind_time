import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, adminClient } from "@/lib/supabase/server";
import { loadAnalysis } from "@/lib/supabase/repository";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";

type Props = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Props) {
  try {
    const { client, userId } = await authorize(request);
    const { id } = await params;
    if (!z.uuid().safeParse(id).success)
      throw new HttpError(404, "Analysis not found.");
    return NextResponse.json(await loadAnalysis(client, userId, id), {
      headers: privateHeaders,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function DELETE(request: Request, { params }: Props) {
  try {
    checkOrigin(request);
    const { client, userId } = await authorize(request);
    const { id } = await params;
    if (!z.uuid().safeParse(id).success)
      throw new HttpError(404, "Analysis not found.");
    await loadAnalysis(client, userId, id);
    const { error } = await adminClient()
      .from("analyses")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error)
      throw new HttpError(503, "Deletion did not complete. Retry later.");
    return new Response(null, { status: 204, headers: privateHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
