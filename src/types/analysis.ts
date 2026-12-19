import type { Category, ParsedFile } from "./ingestion";

export type EvidenceLevel = "SUPPORTED" | "POSSIBLE" | "INSUFFICIENT";
export interface Aggregate {
  id: string;
  label: string;
  value: number;
  unit: string;
  calculation: string;
  recordIds: string[];
  month: number | null;
  category: Category | null;
}
export interface Coverage {
  month: number;
  count: number;
  aggregateId: string;
}
export interface AnalysisData {
  aggregates: Aggregate[];
  months: Coverage[];
  includedIds: string[];
  undatedIds: string[];
  outsideYearIds: string[];
  duplicateIds: string[];
}
export interface Insight {
  id: string;
  title: string;
  explanation: string;
  category: Category;
  kind: "pattern" | "turning_point" | "milestone" | "difficulty" | "unknown";
  periodStart: string;
  periodEnd: string;
  evidenceLevel: EvidenceLevel;
  evidenceIds: string[];
  limitations: string;
  numericClaims: { aggregateId: string; value: number }[];
  isPrivate: boolean;
}
export interface Interpretation {
  insights: Insight[];
  contextNote: string;
}
export interface AnalysisSnapshot {
  id: string;
  title: string;
  year: number;
  files: ParsedFile[];
  data: AnalysisData;
  interpretation: Interpretation | null;
  status: "ready" | "analyzing" | "complete" | "unavailable";
  error: string | null;
  createdAt: string;
  updatedAt: string;
  mode: "demo" | "private";
  attempts: number;
  model: string | null;
}
