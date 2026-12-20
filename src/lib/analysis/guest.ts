import { z } from "zod";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AnalysisSnapshot } from "@/types/analysis";
import { fileSchema } from "./storage-schema";
import { buildAggregates } from "./aggregate";

const guestSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(120),
  year: z.number().int().min(1900).max(2100),
  files: z.array(fileSchema).min(1).max(10),
});

export function parseGuestSnapshot(value: unknown): AnalysisSnapshot {
  const input = guestSchema.parse(value);
  const ids = new Set<string>();
  for (const file of input.files)
    for (const record of file.records) {
      if (
        record.analysisId !== input.id ||
        record.fileId !== file.id ||
        ids.has(record.id)
      )
        throw new Error("Invalid record ownership or duplicate ID");
      if (
        record.date &&
        !z.iso.date().safeParse(record.date.slice(0, 10)).success
      )
        throw new Error("Invalid record date");
      ids.add(record.id);
    }
  if (ids.size > 5000) throw new Error("Too many records");
  const now = new Date().toISOString();
  return {
    ...input,
    data: buildAggregates(input.files, input.year),
    interpretation: null,
    status: "ready",
    error: null,
    createdAt: now,
    updatedAt: now,
    mode: "private",
    attempts: 0,
    model: null,
  };
}

// Authenticate the completed review without storing personal records in a cookie.
// The HMAC uses a domain-separated server secret and the validated input only.
function signature(
  snapshot: AnalysisSnapshot,
  expires: number,
  secret: string,
) {
  return createHmac("sha256", secret)
    .update("rewind-guest-chat-v1\n")
    .update(
      JSON.stringify({
        expires,
        id: snapshot.id,
        year: snapshot.year,
        title: snapshot.title,
        files: snapshot.files,
      }),
    )
    .digest("base64url");
}
export function createGuestTicket(
  snapshot: AnalysisSnapshot,
  secret: string,
  now = Date.now(),
) {
  const expires = now + 24 * 60 * 60 * 1000;
  return `${expires}.${signature(snapshot, expires, secret)}`;
}
export function verifyGuestTicket(
  ticket: string,
  snapshot: AnalysisSnapshot,
  secret: string,
  now = Date.now(),
) {
  const [expiry, value, extra] = ticket.split(".");
  const expires = Number(expiry);
  if (
    extra ||
    !value ||
    !Number.isSafeInteger(expires) ||
    expires <= now ||
    expires > now + 24 * 60 * 60 * 1000
  )
    return false;
  const expected = Buffer.from(signature(snapshot, expires, secret));
  const actual = Buffer.from(value);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
