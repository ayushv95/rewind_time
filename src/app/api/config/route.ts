import { NextResponse } from "next/server";
import { publicConfiguration } from "@/lib/supabase/server";
import { privateHeaders } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json(publicConfiguration(), { headers: privateHeaders });
}
