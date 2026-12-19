import "server-only";
import { createClient } from "@supabase/supabase-js";
import { HttpError } from "@/lib/server/http";

export function publicConfiguration() {
  const url = process.env.SUPABASE_URL ?? "";
  const candidate = process.env.SUPABASE_ANON_KEY ?? "";
  // Only public credentials may cross the server/client configuration boundary.
  let key = candidate.startsWith("sb_publishable_") ? candidate : "";
  if (!key && candidate.split(".").length === 3) {
    try {
      const payload = JSON.parse(
        Buffer.from(candidate.split(".")[1], "base64url").toString("utf8"),
      );
      if (payload.role === "anon") key = candidate;
    } catch {
      /* Invalid configuration stays unavailable and is never returned. */
    }
  }
  return { url, key, configured: Boolean(url && key) };
}
export async function authorize(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (\S+)$/)?.[1];
  if (!token)
    throw new HttpError(
      401,
      "Sign in to save or open a private analysis. The demo remains available without an account.",
    );
  const config = publicConfiguration();
  if (!config.configured)
    throw new HttpError(
      503,
      "Private storage is not configured. You can still review uploads and use the synthetic demo.",
    );
  const client = createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user)
    throw new HttpError(401, "Your session has expired. Sign in again.");
  return { client, userId: data.user.id };
}
export function adminClient() {
  const config = publicConfiguration();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config.url || !key)
    throw new HttpError(
      503,
      "Private storage writes are not configured. Your local preview is unchanged.",
    );
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
