import type { Metadata } from "next";
import { AnalysisDashboard } from "@/components/analysis/dashboard";
import { getDemoAnalysis } from "@/lib/demo/analysis";
export const metadata: Metadata = { title: "Synthetic year overview" };
export default async function DemoPage() {
  return <AnalysisDashboard snapshot={await getDemoAnalysis()} />;
}
