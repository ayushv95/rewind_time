import { NextResponse } from "next/server";
import { authorize, adminClient } from "@/lib/supabase/server";
import {
  checkOrigin,
  errorResponse,
  HttpError,
  privateHeaders,
} from "@/lib/server/http";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    checkOrigin(request);
    const { client, userId } = await authorize(request);
    const { id } = await params;
    const { data } = await client
      .from("story_snapshots")
      .select("id")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!data) throw new HttpError(404, "Story not found.");
    const { error } = await adminClient()
      .from("story_snapshots")
      .update({ revoked: true })
      .eq("id", data.id)
      .eq("user_id", userId);
    if (error) throw new HttpError(503, "Story could not be revoked.");
    return NextResponse.json({ revoked: true }, { headers: privateHeaders });
  } catch (e) {
    return errorResponse(e);
  }
}
