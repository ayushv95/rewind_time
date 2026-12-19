import { z } from "zod";
import { categories } from "@/types/ingestion";

export const insightSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .max(100)
      .regex(/^[a-zA-Z0-9_-]+$/),
    title: z.string().min(1).max(180),
    explanation: z.string().min(1).max(1800),
    category: z.enum(categories),
    kind: z.enum([
      "pattern",
      "turning_point",
      "milestone",
      "difficulty",
      "unknown",
    ]),
    periodStart: z.iso.date(),
    periodEnd: z.iso.date(),
    evidenceLevel: z.enum(["SUPPORTED", "POSSIBLE", "INSUFFICIENT"]),
    evidenceIds: z.array(z.string().max(200)).max(40),
    limitations: z.string().min(1).max(1000),
    numericClaims: z
      .array(
        z
          .object({ aggregateId: z.string(), value: z.number().finite() })
          .strict(),
      )
      .max(20),
    isPrivate: z.boolean(),
  })
  .strict();
export const interpretationSchema = z
  .object({
    insights: z.array(insightSchema).max(24),
    contextNote: z.string().max(1200),
  })
  .strict();
export const chatAnswerSchema = z
  .object({
    content: z.string().trim().min(1).max(1800),
    evidenceIds: insightSchema.shape.evidenceIds,
    evidenceLevel: insightSchema.shape.evidenceLevel,
    numericClaims: insightSchema.shape.numericClaims,
  })
  .strict();
export const responseJsonSchema = z.toJSONSchema(interpretationSchema);
