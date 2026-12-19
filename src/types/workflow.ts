import type { EvidenceLevel, Insight } from "./analysis";

export interface AnalystMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  evidenceIds: string[];
  evidenceLevel: EvidenceLevel;
  createdAt: string;
}
export interface UserCorrection {
  id: string;
  insightId: string;
  content: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}
export interface PlanGoal {
  id: string;
  title: string;
  outcome: string;
  insightIds: string[];
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  status: "suggested" | "accepted";
}
export interface NextYearPlan {
  id: string;
  analysisId: string;
  lessons: string[];
  continue: string[];
  reduce: string[];
  goals: PlanGoal[];
  updatedAt: string;
}
export interface StoryChapter {
  id: string;
  type: string;
  heading: string;
  narrative: string;
  factIds: string[];
}
export interface StorySnapshot {
  id: string;
  analysisId: string;
  title: string;
  subtitle: string;
  chapters: StoryChapter[];
  visibility: Record<string, boolean>;
  token: string | null;
  revoked: boolean;
  updatedAt: string;
}

export function insightEvidence(insight: Insight) {
  return insight.evidenceIds;
}
